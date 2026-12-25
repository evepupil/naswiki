import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  DEFAULT_LOCALE,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  localizePath,
  type CatalogCoreBundle,
  type Locale,
  type SiteConfig,
} from "@homenas/catalog";

export const CORE_STATIC_ROUTES: readonly string[] = [
  "/",
  "/screener/",
  "/tco-calculator/",
  "/migration/",
  "/nas/",
  "/drives/",
  "/memory/",
  "/compare/",
  "/brands/",
  "/countries/",
  "/guides/",
  "/glossary/",
  "/data/",
  "/about/",
  "/contact/",
  "/disclosure/",
  "/disclaimer/",
  "/privacy/",
];

export const ALLOWED_AI_CRAWLERS: readonly string[] = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
];

export interface SitemapBuildOptions {
  readonly bundle: CatalogCoreBundle;
  readonly publicDir: string;
  readonly siteConfig?: Pick<SiteConfig, "siteUrl" | "locales">;
  readonly curatedVsSlugs?: readonly string[];
  readonly guideSlugs?: readonly string[];
  readonly extraPaths?: readonly string[];
  readonly lastmod?: string;
}

export interface SitemapShardInfo {
  readonly locale: Locale;
  readonly filename: string;
  readonly filePath: string;
  readonly urlCount: number;
  readonly xml: string;
}

export interface SeoBuildResult {
  readonly sitemapIndexPath: string;
  readonly shards: readonly SitemapShardInfo[];
  readonly robotsTxtPath: string;
  readonly headersPath: string;
  readonly canonicalPaths: readonly string[];
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function formatCanonicalUrl(siteUrl: string, routePath: string, locale: Locale): string {
  const origin = siteUrl.replace(/\/+$/, "");
  const localized = localizePath(routePath, locale);
  if (localized === "/") {
    return `${origin}/`;
  }
  const withTrailingSlash = localized.endsWith("/") ? localized : `${localized}/`;
  return `${origin}${withTrailingSlash}`;
}

export function collectCanonicalRoutePaths(
  bundle: Pick<CatalogCoreBundle, "brands" | "nas_models"> & {
    readonly ref_hdds?: CatalogCoreBundle["ref_hdds"];
  },
  options?: {
    readonly curatedVsSlugs?: readonly string[];
    readonly guideSlugs?: readonly string[];
    readonly extraPaths?: readonly string[];
  },
): string[] {
  const unique = new Set<string>(CORE_STATIC_ROUTES);

  for (const brand of bundle.brands) {
    unique.add(`/brands/${brand.id}/`);
    const countrySlug = brand.country_code.trim().toLowerCase();
    if (countrySlug.length > 0) {
      unique.add(`/countries/${countrySlug}/`);
    }
  }
  for (const nas of bundle.nas_models) {
    unique.add(`/nas/${nas.id}/`);
  }
  for (const hdd of bundle.ref_hdds ?? []) {
    unique.add(`/drives/${hdd.id}/`);
  }
  for (const slug of options?.curatedVsSlugs ?? []) {
    if (slug.trim().length > 0) {
      unique.add(`/vs/${slug.trim()}/`);
    }
  }
  for (const slug of options?.guideSlugs ?? []) {
    if (slug.trim().length > 0) {
      unique.add(`/guides/${slug.trim()}/`);
    }
  }
  for (const extra of options?.extraPaths ?? []) {
    if (extra.trim().length > 0) {
      const normalized = extra.startsWith("/") ? extra : `/${extra}`;
      unique.add(normalized.endsWith("/") ? normalized : `${normalized}/`);
    }
  }

  return [...unique].sort((a, b) => a.localeCompare(b));
}

export function renderLocaleSitemapShardXml(
  canonicalPaths: readonly string[],
  locale: Locale,
  siteUrl: string,
  locales: readonly Locale[],
  lastmod: string,
): string {
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];

  for (const path of canonicalPaths) {
    const loc = formatCanonicalUrl(siteUrl, path, locale);
    lines.push("  <url>");
    lines.push(`    <loc>${escapeXml(loc)}</loc>`);
    lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
    for (const altLocale of locales) {
      const altHref = formatCanonicalUrl(siteUrl, path, altLocale);
      const hreflang = LOCALE_METADATA[altLocale].hreflang;
      lines.push(`    <xhtml:link rel="alternate" hreflang="${escapeXml(hreflang)}" href="${escapeXml(altHref)}" />`);
    }
    const defaultHref = formatCanonicalUrl(siteUrl, path, DEFAULT_LOCALE);
    lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(defaultHref)}" />`);
    lines.push("  </url>");
  }

  lines.push("</urlset>", "");
  return lines.join("\n");
}

export function renderSitemapIndexXml(
  shards: readonly { readonly filename: string }[],
  siteUrl: string,
  lastmod: string,
): string {
  const origin = siteUrl.replace(/\/+$/, "");
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const shard of shards) {
    lines.push("  <sitemap>");
    lines.push(`    <loc>${escapeXml(`${origin}/${shard.filename}`)}</loc>`);
    lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
    lines.push("  </sitemap>");
  }

  lines.push("</sitemapindex>", "");
  return lines.join("\n");
}

export function renderRobotsTxt(siteUrl: string): string {
  const origin = siteUrl.replace(/\/+$/, "");
  const lines: string[] = ["# HomeNASWiki robots.txt — open to search engines and AI citation crawlers", ""];

  lines.push("User-agent: *", "Allow: /", "");

  for (const crawler of ALLOWED_AI_CRAWLERS) {
    lines.push(`User-agent: ${crawler}`, "Allow: /", "");
  }

  lines.push(`Sitemap: ${origin}/sitemap.xml`, "");
  return lines.join("\n");
}

export function renderCloudflareHeaders(): string {
  return [
    "# Cloudflare Workers Static Assets headers",
    "# Prevent search engines from indexing *.workers.dev preview deployments",
    "https://:worker.:subdomain.workers.dev/*",
    "  X-Robots-Tag: noindex, nofollow",
    "",
    "https://:version-:worker.:subdomain.workers.dev/*",
    "  X-Robots-Tag: noindex, nofollow",
    "",
    "/_next/static/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    "/catalog-images/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    "/brand-marks/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    "/data/*",
    "  Cache-Control: public, max-age=3600",
    "  Access-Control-Allow-Origin: *",
    "",
    "/*",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  X-Frame-Options: DENY",
    "",
  ].join("\n");
}

export interface ParsedSitemapUrlBlock {
  readonly loc: string;
  readonly alternates: ReadonlyMap<string, string>;
}

/**
 * Parses `<url>` blocks from one or more sitemap shard XML strings and verifies bidirectional hreflang symmetry
 * and `x-default` completeness across all URLs.
 */
export function validateSitemapHreflangSymmetry(
  shardXmls: readonly string[],
  expectedLocales: readonly Locale[] = SUPPORTED_LOCALES,
): { readonly ok: boolean; readonly errors: readonly string[]; readonly totalUrls: number } {
  const blocksByLoc = new Map<string, ParsedSitemapUrlBlock>();
  const errors: string[] = [];

  for (const xml of shardXmls) {
    const urlMatches = xml.matchAll(/<url>([\s\S]*?)<\/url>/g);
    for (const match of urlMatches) {
      const inner = match[1] ?? "";
      const locMatch = /<loc>([^<]+)<\/loc>/.exec(inner);
      const loc = locMatch?.[1]?.trim();
      if (loc === undefined || loc.length === 0) {
        errors.push("Sitemap <url> entry is missing <loc>.");
        continue;
      }

      const alternates = new Map<string, string>();
      const linkMatches = inner.matchAll(/<xhtml:link\b[^>]*>/g);
      for (const linkMatch of linkMatches) {
        const tag = linkMatch[0];
        const relMatch = /rel="([^"]+)"/.exec(tag);
        const hreflangMatch = /hreflang="([^"]+)"/.exec(tag);
        const hrefMatch = /href="([^"]+)"/.exec(tag);
        if (relMatch?.[1] === "alternate" && hreflangMatch?.[1] !== undefined && hrefMatch?.[1] !== undefined) {
          alternates.set(hreflangMatch[1], hrefMatch[1]);
        }
      }

      blocksByLoc.set(loc, { loc, alternates });
    }
  }

  for (const [loc, block] of blocksByLoc.entries()) {
    if (!block.alternates.has("x-default")) {
      errors.push(`Sitemap URL ${loc} is missing x-default hreflang alternate.`);
    }

    for (const locale of expectedLocales) {
      const hreflang = LOCALE_METADATA[locale].hreflang;
      const targetHref = block.alternates.get(hreflang);
      if (targetHref === undefined) {
        errors.push(`Sitemap URL ${loc} is missing hreflang='${hreflang}' alternate.`);
        continue;
      }
      const peer = blocksByLoc.get(targetHref);
      if (peer === undefined) {
        errors.push(`Sitemap URL ${loc} points hreflang='${hreflang}' to missing sitemap URL ${targetHref}.`);
        continue;
      }
      // Verify bidirectional return link back to `loc`
      const pointsBack = [...peer.alternates.values()].includes(loc);
      if (!pointsBack) {
        errors.push(`Broken hreflang symmetry: ${loc} links to ${targetHref}, but ${targetHref} does not link back.`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    totalUrls: blocksByLoc.size,
  };
}

/**
 * Generates six-locale sharded sitemaps (`sitemap.xml` + `sitemap-<locale>.xml`), `robots.txt`, and `_headers`.
 */
export function buildSeoFiles(options: SitemapBuildOptions): SeoBuildResult {
  const publicDir = resolve(options.publicDir);
  const siteUrl = (options.siteConfig?.siteUrl ?? "https://homenaswiki.com").replace(/\/+$/, "");
  const locales: readonly Locale[] = options.siteConfig?.locales ?? SUPPORTED_LOCALES;
  const lastmod = (options.lastmod ?? options.bundle.generated_at).slice(0, 10);

  mkdirSync(publicDir, { recursive: true });

  const canonicalPaths = collectCanonicalRoutePaths(options.bundle, {
    ...(options.curatedVsSlugs !== undefined ? { curatedVsSlugs: options.curatedVsSlugs } : {}),
    ...(options.guideSlugs !== undefined ? { guideSlugs: options.guideSlugs } : {}),
    ...(options.extraPaths !== undefined ? { extraPaths: options.extraPaths } : {}),
  });

  const shards: SitemapShardInfo[] = [];
  for (const locale of locales) {
    const filename = `sitemap-${locale}.xml`;
    const filePath = join(publicDir, filename);
    const xml = renderLocaleSitemapShardXml(canonicalPaths, locale, siteUrl, locales, lastmod);
    writeFileSync(filePath, xml, "utf8");
    shards.push({
      locale,
      filename,
      filePath,
      urlCount: canonicalPaths.length,
      xml,
    });
  }

  const sitemapIndexPath = join(publicDir, "sitemap.xml");
  writeFileSync(sitemapIndexPath, renderSitemapIndexXml(shards, siteUrl, lastmod), "utf8");

  const robotsTxtPath = join(publicDir, "robots.txt");
  writeFileSync(robotsTxtPath, renderRobotsTxt(siteUrl), "utf8");

  const headersPath = join(publicDir, "_headers");
  writeFileSync(headersPath, renderCloudflareHeaders(), "utf8");

  return {
    sitemapIndexPath,
    shards,
    robotsTxtPath,
    headersPath,
    canonicalPaths,
  };
}
