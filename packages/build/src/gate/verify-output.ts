import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { posix, relative, resolve } from "node:path";
import { DEFAULT_LOCALE, NON_DEFAULT_LOCALES, SUPPORTED_LOCALES, type Locale } from "@homenas/catalog";
import type { OutputGateIssue } from "./gate-types.js";
import { extractHreflangLinks, extractReferencedUrls, isNoindexHtml, type HtmlHreflangEntry } from "./html-utils.js";
import { verifyMediaCoverage } from "./verify-media-coverage.js";

export type { OutputGateIssue } from "./gate-types.js";

export const CLOUDFLARE_WORKERS_MAX_FILES = 20_000;
export const CLOUDFLARE_WORKERS_MAX_FILE_BYTES = 25 * 1024 * 1024;
export const CATALOG_CORE_MAX_BYTES = 500 * 1024;

const PRIVATE_FILE_PATTERNS: readonly RegExp[] = [
  /\.(sqlite3?|db)(-wal|-shm|-journal)?$/i,
  /(^|\/)\.env(\.|$)/i,
  /(^|\/)(inbox|backups?)\//i,
  /\.log$/i,
];

const TEXT_LEAK_SCAN_EXTENSIONS = /\.(?:html|json|txt|xml|js|mjs|css)$/i;
const LOCAL_ABSOLUTE_PATH_PATTERNS: readonly { readonly rule: string; readonly regex: RegExp }[] = [
  {
    rule: "local-path-leak-win",
    regex: /(?:[A-Za-z]:\\(?:Users|code|Work|Projects)\\|[A-Za-z]:\\\\(?:Users|code|Work|Projects)\\\\)/i,
  },
  {
    rule: "local-path-leak-unix",
    regex:
      /(?<![A-Za-z0-9.-])(?:\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/(?:code|projects|workspace|Documents|Desktop|\.))/i,
  },
  { rule: "local-path-leak-workspace", regex: /workspace-data[\\/]/i },
];

function expectedLocaleForRelPath(relPath: string): Locale {
  const normalized = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
  for (const locale of NON_DEFAULT_LOCALES) {
    if (
      normalized === `${locale}.html` ||
      normalized === `${locale}/index.html` ||
      normalized.startsWith(`${locale}/`)
    ) {
      return locale;
    }
  }
  return DEFAULT_LOCALE;
}

function extractHtmlLang(html: string): string | null {
  const tagMatch = /<html\b[^>]*>/i.exec(html.slice(0, 1024));
  if (tagMatch === null) {
    return null;
  }
  const langMatch = /\blang\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(tagMatch[0]);
  return (langMatch?.[1] ?? langMatch?.[2] ?? langMatch?.[3] ?? null)?.trim().toLowerCase() ?? null;
}

function collectSitemapLocs(outDir: string, files: readonly ScannedFile[]): Set<string> | null {
  const sitemapFiles = files.filter((f) => /^sitemap(?:-[a-z-]+)?\.xml$/i.test(f.relPath));
  if (sitemapFiles.length === 0) {
    return null;
  }
  const locs = new Set<string>();
  for (const f of sitemapFiles) {
    if (f.relPath.toLowerCase() === "sitemap.xml") {
      continue;
    }
    const xml = readFileSync(f.absPath, "utf8");
    for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const raw = match[1]?.trim();
      if (raw !== undefined && raw.length > 0) {
        locs.add(raw.endsWith("/") ? raw : `${raw}/`);
      }
    }
  }
  return locs.size > 0 ? locs : null;
}

export interface VerifyOutputOptions {
  readonly outDir: string;
  readonly siteUrl?: string;
  readonly catalogCorePath?: string;
  readonly mediaManifestPath?: string;
  readonly mediaPublicDir?: string;
  readonly enforceMedia?: boolean;
  readonly maxFiles?: number;
  readonly maxFileBytes?: number;
  readonly maxCatalogCoreBytes?: number;
  readonly expectedLocales?: readonly Locale[];
}

export interface VerifyOutputResult {
  readonly ok: boolean;
  readonly outDir: string;
  readonly totalFiles: number;
  readonly totalHtmlPages: number;
  readonly catalogCoreBytes: number | null;
  readonly errors: readonly OutputGateIssue[];
  readonly warnings: readonly OutputGateIssue[];
}

interface ScannedFile {
  readonly relPath: string;
  readonly absPath: string;
  readonly bytes: number;
}

function walkOutputFiles(rootDir: string, currentDir = rootDir): ScannedFile[] {
  const results: ScannedFile[] = [];
  const entries = readdirSync(currentDir).sort((a, b) => a.localeCompare(b));
  for (const entry of entries) {
    const absPath = resolve(currentDir, entry);
    const stats = statSync(absPath);
    if (stats.isDirectory()) {
      results.push(...walkOutputFiles(rootDir, absPath));
    } else if (stats.isFile()) {
      const relPath = relative(rootDir, absPath).replace(/\\/g, "/");
      results.push({ relPath, absPath, bytes: stats.size });
    }
  }
  return results;
}

function isNotFoundPath(relPath: string): boolean {
  return relPath === "404.html" || relPath.startsWith("404/") || relPath.startsWith("_not-found");
}

function htmlRelPathToUrlPath(relPath: string): string {
  if (relPath === "index.html") {
    return "/";
  }
  if (relPath.endsWith("/index.html")) {
    return `/${relPath.slice(0, -"index.html".length)}`;
  }
  return `/${relPath}`;
}

function safeDecodeUri(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function resolveInternalUrlPath(rawUrl: string, currentPageUrlPath: string, siteOrigin: string | null): string | null {
  const trimmed = rawUrl.trim();
  if (
    trimmed.length === 0 ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("javascript:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("//")
  ) {
    return null;
  }

  let candidate = trimmed;
  if (/^https?:\/\//i.test(candidate)) {
    if (siteOrigin === null) {
      return null;
    }
    const cleanOrigin = siteOrigin.replace(/\/+$/, "");
    if (candidate === cleanOrigin) {
      candidate = "/";
    } else if (candidate.startsWith(`${cleanOrigin}/`)) {
      candidate = candidate.slice(cleanOrigin.length);
    } else {
      return null;
    }
  }

  const withoutQueryHash = candidate.replace(/[?#].*$/, "");
  if (withoutQueryHash.length === 0) {
    return null;
  }
  if (withoutQueryHash.startsWith("/cdn-cgi/")) {
    return null;
  }

  if (withoutQueryHash.startsWith("/")) {
    return posix.normalize(withoutQueryHash);
  }

  // Relative URL resolved against the directory of the current HTML page
  const baseDir = currentPageUrlPath.endsWith("/") ? currentPageUrlPath : posix.dirname(currentPageUrlPath);
  return posix.normalize(posix.join(baseDir, withoutQueryHash));
}

function internalPathResolvesToOutputFile(urlPath: string, fileSet: ReadonlySet<string>): boolean {
  const decoded = safeDecodeUri(urlPath).replace(/^\/+/, "");
  if (decoded === "") {
    return fileSet.has("index.html");
  }
  if (decoded.endsWith("/")) {
    return fileSet.has(`${decoded}index.html`);
  }
  return fileSet.has(decoded) || fileSet.has(`${decoded}/index.html`) || fileSet.has(`${decoded}.html`);
}

/**
 * Verifies `_headers` content guarantees `X-Robots-Tag: noindex, nofollow` on `*.workers.dev` hosts.
 */
export function verifyWorkersDevNoindexHeader(headersContent: string): {
  readonly ok: boolean;
  readonly reason?: string;
} {
  const lines = headersContent.split(/\r?\n/);
  let inWorkersDevBlock = false;
  let foundWorkersDevRule = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.length === 0 || trimmed.startsWith("#")) {
      continue;
    }
    const isIndentedHeader = /^\s+/.test(rawLine);
    if (!isIndentedHeader) {
      inWorkersDevBlock = trimmed.toLowerCase().includes("workers.dev");
      if (inWorkersDevBlock) {
        foundWorkersDevRule = true;
      }
      continue;
    }

    if (inWorkersDevBlock) {
      const match = /^x-robots-tag\s*:\s*(.+)$/i.exec(trimmed);
      if (match?.[1] !== undefined) {
        const value = match[1].toLowerCase();
        if (value.includes("noindex") && value.includes("nofollow")) {
          return { ok: true };
        }
        return {
          ok: false,
          reason: `workers.dev X-Robots-Tag must include both 'noindex' and 'nofollow' (found: '${match[1]}').`,
        };
      }
    }
  }

  if (!foundWorkersDevRule) {
    return { ok: false, reason: "_headers is missing a '*.workers.dev' host rule." };
  }
  return { ok: false, reason: "_headers workers.dev rule is missing 'X-Robots-Tag: noindex, nofollow'." };
}

export interface HtmlPageHreflangInput {
  readonly relPath: string;
  readonly urlPath: string;
  readonly alternates: readonly HtmlHreflangEntry[];
}

/**
 * Validates hreflang `x-default` presence and bidirectional symmetry across HTML pages.
 */
export function verifyHtmlHreflangClosure(
  pages: readonly HtmlPageHreflangInput[],
  siteUrl: string,
  expectedLocales: readonly Locale[] = SUPPORTED_LOCALES,
): OutputGateIssue[] {
  const issues: OutputGateIssue[] = [];
  const origin = siteUrl.replace(/\/+$/, "");

  const byFullUrl = new Map<string, HtmlPageHreflangInput>();
  for (const page of pages) {
    const normalizedPath = page.urlPath === "/" ? "/" : page.urlPath.endsWith("/") ? page.urlPath : `${page.urlPath}/`;
    byFullUrl.set(`${origin}${normalizedPath}`, page);
  }

  for (const page of pages) {
    if (page.alternates.length === 0) {
      issues.push({
        severity: "error",
        path: page.relPath,
        rule: "hreflang-missing",
        message: "Indexable HTML page is missing <link rel='alternate' hreflang='...'> tags.",
      });
      continue;
    }

    const altMap = new Map<string, string>();
    for (const alt of page.alternates) {
      altMap.set(alt.hreflang.toLowerCase(), alt.href);
    }

    if (!altMap.has("x-default")) {
      issues.push({
        severity: "error",
        path: page.relPath,
        rule: "hreflang-x-default",
        message: "Indexable HTML page is missing hreflang='x-default'.",
      });
    }

    const pageCanonical = `${origin}${page.urlPath === "/" ? "/" : page.urlPath.endsWith("/") ? page.urlPath : `${page.urlPath}/`}`;

    for (const locale of expectedLocales) {
      const targetHref = altMap.get(locale);
      if (targetHref === undefined) {
        issues.push({
          severity: "error",
          path: page.relPath,
          rule: "hreflang-locale-missing",
          message: `Missing hreflang='${locale}' alternate link.`,
        });
        continue;
      }

      const normalizedTarget = targetHref.endsWith("/") ? targetHref : `${targetHref}/`;
      const peer = byFullUrl.get(normalizedTarget);
      if (peer === undefined) {
        issues.push({
          severity: "error",
          path: page.relPath,
          rule: "hreflang-target-missing",
          message: `Hreflang '${locale}' points to missing/non-indexable target: ${normalizedTarget}`,
        });
      } else {
        const peerHrefs = peer.alternates.map((a) => (a.href.endsWith("/") ? a.href : `${a.href}/`));
        if (!peerHrefs.includes(pageCanonical)) {
          issues.push({
            severity: "error",
            path: page.relPath,
            rule: "hreflang-asymmetric",
            message: `Hreflang symmetry broken: ${pageCanonical} points to ${normalizedTarget}, which does not link back.`,
          });
        }
      }
    }
  }

  return issues;
}

/**
 * Full static export output gate (`apps/site/out`):
 * 1. File count < 20,000 & per-file size <= 25 MiB & no local private files
 * 2. `catalog-core.json` byte size < 500 KB
 * 3. Zero broken internal links (root-relative and relative href/src)
 * 4. Hreflang closure & `x-default` presence on key indexable pages
 * 5. `_headers` contains `*.workers.dev` `X-Robots-Tag: noindex, nofollow`
 */
export function verifySiteOutput(options: VerifyOutputOptions): VerifyOutputResult {
  const outDir = resolve(options.outDir);
  const siteUrl = (options.siteUrl ?? "https://homenaswiki.com").replace(/\/+$/, "");
  const maxFiles = options.maxFiles ?? CLOUDFLARE_WORKERS_MAX_FILES;
  const maxFileBytes = options.maxFileBytes ?? CLOUDFLARE_WORKERS_MAX_FILE_BYTES;
  const maxCatalogCoreBytes = options.maxCatalogCoreBytes ?? CATALOG_CORE_MAX_BYTES;
  const expectedLocales = options.expectedLocales ?? SUPPORTED_LOCALES;

  const issues: OutputGateIssue[] = [];

  if (!existsSync(outDir)) {
    return {
      ok: false,
      outDir,
      totalFiles: 0,
      totalHtmlPages: 0,
      catalogCoreBytes: null,
      errors: [
        {
          severity: "error",
          path: outDir,
          rule: "out-dir-missing",
          message: `Static output directory does not exist: ${outDir}`,
        },
      ],
      warnings: [],
    };
  }

  const files = walkOutputFiles(outDir);
  const fileSet = new Set(files.map((f) => f.relPath));

  if (files.length >= maxFiles) {
    issues.push({
      severity: "error",
      path: "",
      rule: "workers-file-limit",
      message: `Output contains ${String(files.length)} files, exceeding Cloudflare Workers limit (< ${String(maxFiles)}).`,
    });
  }

  for (const file of files) {
    if (file.bytes > maxFileBytes) {
      issues.push({
        severity: "error",
        path: file.relPath,
        rule: "workers-file-size",
        message: `File size ${String(file.bytes)} bytes exceeds Cloudflare Workers 25 MiB limit.`,
      });
    }
    if (PRIVATE_FILE_PATTERNS.some((pattern) => pattern.test(file.relPath))) {
      issues.push({
        severity: "error",
        path: file.relPath,
        rule: "private-file-leak",
        message: "Local private file must never be published in static output.",
      });
    }
    if (TEXT_LEAK_SCAN_EXTENSIONS.test(file.relPath) && file.bytes <= 4 * 1024 * 1024) {
      const content = readFileSync(file.absPath, "utf8");
      for (const leak of LOCAL_ABSOLUTE_PATH_PATTERNS) {
        const hit = leak.regex.exec(content);
        if (hit !== null) {
          issues.push({
            severity: "error",
            path: file.relPath,
            rule: leak.rule,
            message: `Local machine absolute path leaked in static output: '${hit[0]}'.`,
          });
          break;
        }
      }
    }
  }

  // Check catalog-core.json size redline
  let catalogCoreBytes: number | null = null;
  if (options.catalogCorePath !== undefined) {
    const resolvedCore = resolve(options.catalogCorePath);
    if (existsSync(resolvedCore) && statSync(resolvedCore).isFile()) {
      catalogCoreBytes = statSync(resolvedCore).size;
      if (catalogCoreBytes >= maxCatalogCoreBytes) {
        issues.push({
          severity: "error",
          path: resolvedCore,
          rule: "catalog-core-size",
          message: `catalog-core.json is ${String(catalogCoreBytes)} bytes (${(catalogCoreBytes / 1024).toFixed(1)} KB), exceeding < 500 KB limit.`,
        });
      }
    } else {
      issues.push({
        severity: "warning",
        path: resolvedCore,
        rule: "catalog-core-missing",
        message: `catalog-core.json not found at ${resolvedCore}; skipped size check.`,
      });
    }
  }

  // Check _headers preview-domain noindex rule
  const headersFile = files.find((f) => f.relPath === "_headers");
  if (headersFile === undefined) {
    issues.push({
      severity: "error",
      path: "_headers",
      rule: "headers-missing",
      message: "Required Cloudflare Workers _headers file is missing from static output.",
    });
  } else {
    const headersContent = readFileSync(headersFile.absPath, "utf8");
    const headerCheck = verifyWorkersDevNoindexHeader(headersContent);
    if (!headerCheck.ok) {
      issues.push({
        severity: "error",
        path: "_headers",
        rule: "headers-workers-dev-noindex",
        message: headerCheck.reason ?? "_headers failed workers.dev noindex verification.",
      });
    }
  }

  // Scan all HTML files for broken internal links and hreflang closure
  const htmlFiles = files.filter((f) => f.relPath.endsWith(".html"));
  const brokenLinkCounts = new Map<string, { firstPage: string; count: number }>();
  const indexableHreflangPages: HtmlPageHreflangInput[] = [];

  for (const htmlFile of htmlFiles) {
    const html = readFileSync(htmlFile.absPath, "utf8");
    const urlPath = htmlRelPathToUrlPath(htmlFile.relPath);
    const seenBrokenOnPage = new Set<string>();

    for (const ref of extractReferencedUrls(html)) {
      const resolvedInternal = resolveInternalUrlPath(ref.url, urlPath, siteUrl);
      if (resolvedInternal === null || seenBrokenOnPage.has(resolvedInternal)) {
        continue;
      }
      if (!internalPathResolvesToOutputFile(resolvedInternal, fileSet)) {
        seenBrokenOnPage.add(resolvedInternal);
        const existing = brokenLinkCounts.get(resolvedInternal);
        if (existing !== undefined) {
          existing.count += 1;
        } else {
          brokenLinkCounts.set(resolvedInternal, { firstPage: htmlFile.relPath, count: 1 });
        }
      }
    }

    if (!isNotFoundPath(htmlFile.relPath) && !isNoindexHtml(html)) {
      const expectedLang = expectedLocaleForRelPath(htmlFile.relPath);
      const actualLang = extractHtmlLang(html);
      if (actualLang !== null && actualLang !== expectedLang && !actualLang.startsWith(`${expectedLang}-`)) {
        issues.push({
          severity: "error",
          path: htmlFile.relPath,
          rule: "html-lang-mismatch",
          message: `Expected <html lang="${expectedLang}"> for '${htmlFile.relPath}', found lang="${actualLang}".`,
        });
      }
      indexableHreflangPages.push({
        relPath: htmlFile.relPath,
        urlPath,
        alternates: extractHreflangLinks(html),
      });
    }
  }

  for (const [brokenPath, info] of brokenLinkCounts.entries()) {
    issues.push({
      severity: "error",
      path: info.firstPage,
      rule: "broken-internal-link",
      message: `Broken internal link '${brokenPath}'${info.count > 1 ? ` (referenced on ${String(info.count)} pages)` : ""}.`,
    });
  }

  // Verify hreflang closure & x-default on indexable HTML pages
  issues.push(...verifyHtmlHreflangClosure(indexableHreflangPages, siteUrl, expectedLocales));

  // Verify sitemap shards cover every indexable HTML page (when sitemap shards are present)
  const sitemapLocs = collectSitemapLocs(outDir, files);
  if (sitemapLocs !== null && indexableHreflangPages.length > 0) {
    const cleanOrigin = siteUrl.replace(/\/+$/, "");
    for (const page of indexableHreflangPages) {
      const normalizedPath =
        page.urlPath === "/" ? "/" : page.urlPath.endsWith("/") ? page.urlPath : `${page.urlPath}/`;
      const fullUrl = `${cleanOrigin}${normalizedPath}`;
      if (!sitemapLocs.has(fullUrl)) {
        issues.push({
          severity: "error",
          path: page.relPath,
          rule: "sitemap-page-missing",
          message: `Indexable HTML page is missing from locale sitemaps: ${fullUrl}`,
        });
      }
    }
  }

  // Optional real-image media coverage hard gate
  if (options.enforceMedia === true) {
    const mediaResult = verifyMediaCoverage({
      publicDir: options.mediaPublicDir ?? outDir,
      ...(options.mediaManifestPath !== undefined ? { manifestPath: options.mediaManifestPath } : {}),
      ...(options.catalogCorePath !== undefined ? { catalogCorePath: options.catalogCorePath } : {}),
    });
    issues.push(...mediaResult.errors, ...mediaResult.warnings);
  }

  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");

  return {
    ok: errors.length === 0,
    outDir,
    totalFiles: files.length,
    totalHtmlPages: htmlFiles.length,
    catalogCoreBytes,
    errors,
    warnings,
  };
}
