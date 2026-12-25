import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { relative, resolve } from "node:path";
import { NON_DEFAULT_LOCALES } from "@homenas/catalog";
import { extractReferencedUrls, extractScriptTags, extractTags } from "./html-utils.js";

export const CLEAN_TOOL_ROUTE_SEGMENTS = ["screener", "tco-calculator", "migration"] as const;

export interface CleanToolViolation {
  readonly filePath: string;
  readonly rule: string;
  readonly match: string;
  readonly message: string;
}

export interface VerifyCleanToolsOptions {
  readonly outDir: string;
  readonly requireToolPagesPresent?: boolean;
}

export interface VerifyCleanToolsResult {
  readonly ok: boolean;
  readonly outDir: string;
  readonly scannedPages: readonly string[];
  readonly scannedJsChunks: readonly string[];
  readonly violations: readonly CleanToolViolation[];
}

interface PollutionPattern {
  readonly rule: string;
  readonly regex: RegExp;
  readonly message: string;
}

const AFFILIATE_AND_AD_PATTERNS: readonly PollutionPattern[] = [
  {
    rule: "affiliate-domain-awin",
    regex: /awin1\.com/i,
    message: "Affiliate domain 'awin1.com' is forbidden on clean community tool pages.",
  },
  {
    rule: "affiliate-domain-goaffpro",
    regex: /goaffpro/i,
    message: "Affiliate tracker 'goaffpro' is forbidden on clean community tool pages.",
  },
  {
    rule: "affiliate-domain-cj-anrdoezrs",
    regex: /anrdoezrs\.net/i,
    message: "CJ Affiliate domain 'anrdoezrs.net' is forbidden on clean community tool pages.",
  },
  {
    rule: "affiliate-domain-cj-dpbolvw",
    regex: /dpbolvw\.net/i,
    message: "CJ Affiliate domain 'dpbolvw.net' is forbidden on clean community tool pages.",
  },
  {
    rule: "affiliate-domain-cj-kqzyfj",
    regex: /(?:kqzyfj|jdoqocy|tkqlhce)\.com/i,
    message: "CJ Affiliate redirect domain is forbidden on clean community tool pages.",
  },
  {
    rule: "affiliate-param-tag",
    regex: /[?&]tag=[^&\s"']+/i,
    message: "Affiliate query parameter 'tag=' is forbidden on clean community tool pages.",
  },
  {
    rule: "affiliate-domain-rakuten",
    regex: /rakuten/i,
    message: "Rakuten reference/link is forbidden on clean community tool pages.",
  },
  {
    rule: "ad-network-googlesyndication",
    regex: /googlesyndication/i,
    message: "Google ad script 'googlesyndication' is forbidden on clean community tool pages.",
  },
  {
    rule: "ad-network-adsbygoogle",
    regex: /adsbygoogle/i,
    message: "Google AdSense marker 'adsbygoogle' is forbidden on clean community tool pages.",
  },
  {
    rule: "ad-network-doubleclick",
    regex: /doubleclick\.net/i,
    message: "Ad network 'doubleclick.net' is forbidden on clean community tool pages.",
  },
];

const JS_CHUNK_COMMERCIAL_PATTERNS: readonly PollutionPattern[] = [
  {
    rule: "affiliate-url-leak",
    regex:
      /https?:\/\/[^"'\s]*(?:awin1\.com|goaffpro|anrdoezrs\.net|dpbolvw\.net|(?:kqzyfj|jdoqocy|tkqlhce)\.com|rakuten)/i,
    message: "Affiliate network URL must not be bundled into clean tool page JS chunks.",
  },
  {
    rule: "affiliate-param-tag",
    regex: /[?&]tag=[^&\s"']+/i,
    message: "Affiliate query parameter 'tag=' is forbidden on clean community tool pages.",
  },
  {
    rule: "ad-network-leak",
    regex: /(?:googlesyndication|adsbygoogle|doubleclick\.net)/i,
    message: "Ad network code must not be bundled into clean tool page JS chunks.",
  },
  {
    rule: "commercial-component-leak",
    regex: /\b(?:DualTierBuyCard|DriveBuyCard|VsPurchasePanel)\b/,
    message: "Commercial buy component must not be bundled into clean tool page JS chunks.",
  },
  {
    rule: "commercial-retailer-id-leak",
    regex:
      /\b(?:ugreen-direct-awin|terramaster-direct-goaffpro|zimaspace-direct-awin|wd-official-cj|alternate-de|adorama-us)\b/i,
    message: "Commercial retailer config ID must not be bundled into clean tool page JS chunks.",
  },
  {
    rule: "commercial-retailer-domain-leak",
    regex:
      /(?:amazon\.(?:com|de|co\.uk|co\.jp)|adorama\.com|alternate\.de|shop\.terra-master\.com\/search|shop\.zimaspace\.com\/search)/i,
    message: "Commercial retailer domain must not be bundled into clean tool page JS chunks.",
  },
  {
    rule: "commercial-rel-sponsored-leak",
    regex: /sponsored\s+nofollow/i,
    message: "Affiliate rel='sponsored nofollow' marker must not be bundled into clean tool page JS chunks.",
  },
];

function extractReferencedLocalJsPaths(html: string): string[] {
  const paths = new Set<string>();
  for (const script of extractScriptTags(html)) {
    if (script.src !== undefined && script.src.startsWith("/") && /\.m?js(?:[?#]|$)/i.test(script.src)) {
      paths.add(script.src.replace(/[?#].*$/, ""));
    }
  }
  for (const attrs of extractTags(html, "link")) {
    const href = attrs.get("href");
    const asAttr = attrs.get("as")?.toLowerCase();
    if (href !== undefined && href.startsWith("/") && (asAttr === "script" || /\.m?js(?:[?#]|$)/i.test(href))) {
      paths.add(href.replace(/[?#].*$/, ""));
    }
  }
  return [...paths].sort((a, b) => a.localeCompare(b));
}

/**
 * Pure scanner inspecting a client JS chunk loaded by a clean tool page for any leaked
 * commercial buy components, retailer domains/IDs, affiliate markers, or ad networks.
 */
export function scanToolJsChunkForCommercialPollution(jsSource: string, filePath: string): CleanToolViolation[] {
  const violations: CleanToolViolation[] = [];
  const dedupe = new Set<string>();

  for (const pattern of JS_CHUNK_COMMERCIAL_PATTERNS) {
    const hit = pattern.regex.exec(jsSource);
    if (hit !== null) {
      const key = `${pattern.rule}::${hit[0].toLowerCase()}`;
      if (!dedupe.has(key)) {
        dedupe.add(key);
        violations.push({
          filePath,
          rule: pattern.rule,
          match: hit[0],
          message: pattern.message,
        });
      }
    }
  }

  return violations;
}

function isCleanToolHtmlPath(relPath: string): boolean {
  const normalized = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized.endsWith(".html")) {
    return false;
  }

  for (const route of CLEAN_TOOL_ROUTE_SEGMENTS) {
    if (normalized === `${route}.html` || normalized === `${route}/index.html` || normalized.startsWith(`${route}/`)) {
      return true;
    }
    for (const locale of NON_DEFAULT_LOCALES) {
      const prefix = `${locale}/${route}`;
      if (
        normalized === `${prefix}.html` ||
        normalized === `${prefix}/index.html` ||
        normalized.startsWith(`${prefix}/`)
      ) {
        return true;
      }
    }
  }
  return false;
}

function collectHtmlFiles(
  rootDir: string,
  currentDir = rootDir,
): { readonly relPath: string; readonly absPath: string }[] {
  const results: { readonly relPath: string; readonly absPath: string }[] = [];
  const entries = readdirSync(currentDir).sort((a, b) => a.localeCompare(b));
  for (const entry of entries) {
    const absPath = resolve(currentDir, entry);
    const stats = statSync(absPath);
    if (stats.isDirectory()) {
      results.push(...collectHtmlFiles(rootDir, absPath));
    } else if (stats.isFile() && entry.endsWith(".html")) {
      const relPath = relative(rootDir, absPath).replace(/\\/g, "/");
      results.push({ relPath, absPath });
    }
  }
  return results;
}

/**
 * Pure scanner inspecting a single rendered tool page HTML string for any affiliate links,
 * `rel="sponsored"` markers, tracking parameters, or ad scripts.
 */
export function scanToolHtmlForCommercialPollution(html: string, filePath: string): CleanToolViolation[] {
  const violations: CleanToolViolation[] = [];
  const dedupe = new Set<string>();

  const record = (rule: string, match: string, message: string): void => {
    const key = `${rule}::${match.toLowerCase()}`;
    if (dedupe.has(key)) {
      return;
    }
    dedupe.add(key);
    violations.push({ filePath, rule, match, message });
  };

  // 1. Detect rel="sponsored" on any anchor or link tag
  for (const tagName of ["a", "link", "area"]) {
    for (const attrs of extractTags(html, tagName)) {
      const rel = attrs.get("rel");
      if (rel === undefined) {
        continue;
      }
      const tokens = rel
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length > 0);
      if (tokens.includes("sponsored")) {
        record("rel-sponsored", `rel="${rel}"`, `Detected rel="sponsored" on <${tagName}> inside clean tool page.`);
      }
    }
  }

  // 2. Check all href/src URLs against affiliate domains, tracking parameters, and ad networks
  for (const ref of extractReferencedUrls(html)) {
    for (const pattern of AFFILIATE_AND_AD_PATTERNS) {
      const hit = pattern.regex.exec(ref.url);
      if (hit !== null) {
        record(pattern.rule, ref.url, pattern.message);
      }
    }
  }

  // 3. Check script tags (both external src and inline code) for ad/affiliate markers
  for (const script of extractScriptTags(html)) {
    const targets: string[] = [];
    if (script.src !== undefined) {
      targets.push(script.src);
    }
    if (script.inlineContent.trim().length > 0) {
      targets.push(script.inlineContent);
    }
    for (const target of targets) {
      for (const pattern of AFFILIATE_AND_AD_PATTERNS) {
        const hit = pattern.regex.exec(target);
        if (hit !== null) {
          record(pattern.rule, hit[0], pattern.message);
        }
      }
    }
  }

  // 4. Raw fallback scan for HTML attributes / data-attributes containing sponsored or ad markers
  const rawSponsored = /\brel\s*=\s*(?:"[^"]*\bsponsored\b[^"]*"|'[^']*\bsponsored\b[^']*')/i.exec(html);
  if (rawSponsored !== null) {
    record("rel-sponsored", rawSponsored[0], 'Detected rel="sponsored" markup inside clean tool page.');
  }

  for (const pattern of AFFILIATE_AND_AD_PATTERNS) {
    const hit = pattern.regex.exec(html);
    if (hit !== null) {
      record(pattern.rule, hit[0], pattern.message);
    }
  }

  return violations;
}

/**
 * Community anti-ban hard gate:
 * Scans every 6-locale rendered HTML page under `/screener/`, `/tco-calculator/`, and `/migration/`
 * inside `apps/site/out` and blocks builds immediately on any `rel="sponsored"`, affiliate domain/param,
 * or ad script match.
 */
export function verifyCleanTools(options: VerifyCleanToolsOptions): VerifyCleanToolsResult {
  const outDir = resolve(options.outDir);
  if (!existsSync(outDir)) {
    return {
      ok: false,
      outDir,
      scannedPages: [],
      scannedJsChunks: [],
      violations: [
        {
          filePath: outDir,
          rule: "out-dir-missing",
          match: outDir,
          message: `Static output directory does not exist: ${outDir}`,
        },
      ],
    };
  }

  const allHtml = collectHtmlFiles(outDir);
  const toolHtmlFiles = allHtml.filter((file) => isCleanToolHtmlPath(file.relPath));

  const violations: CleanToolViolation[] = [];
  if (options.requireToolPagesPresent === true && toolHtmlFiles.length === 0) {
    violations.push({
      filePath: outDir,
      rule: "clean-tools-missing",
      match: CLEAN_TOOL_ROUTE_SEGMENTS.join(", "),
      message: "Expected at least one rendered tool page (/screener/, /tco-calculator/, /migration/) in static output.",
    });
  }

  const referencedChunks = new Set<string>();
  for (const file of toolHtmlFiles) {
    const html = readFileSync(file.absPath, "utf8");
    violations.push(...scanToolHtmlForCommercialPollution(html, file.relPath));
    for (const jsRel of extractReferencedLocalJsPaths(html)) {
      referencedChunks.add(jsRel.replace(/^\/+/, ""));
    }
  }

  const scannedJsChunks = [...referencedChunks].sort((a, b) => a.localeCompare(b));
  for (const chunkRel of scannedJsChunks) {
    const chunkAbs = resolve(outDir, chunkRel);
    if (!existsSync(chunkAbs) || !statSync(chunkAbs).isFile()) {
      continue;
    }
    const jsSource = readFileSync(chunkAbs, "utf8");
    violations.push(...scanToolJsChunkForCommercialPollution(jsSource, chunkRel));
  }

  return {
    ok: violations.length === 0,
    outDir,
    scannedPages: toolHtmlFiles.map((f) => f.relPath),
    scannedJsChunks,
    violations,
  };
}
