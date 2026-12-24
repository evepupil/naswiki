import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export const HTML_FETCH_SOURCES = {
  synology: {
    name: "Synology CN",
    sitemapUrl: "https://www.synology.cn/sitemap.xml",
    urlPattern: /\/zh-cn\/products\/(?:DS|RS|FS|SA|HD|DX)/i,
  },
  ugnas: {
    name: "UGREEN CN (ugnas.com)",
    sitemapUrl: "https://www.ugnas.com/sitemap.xml",
    urlPattern: /\/(?:product|dxp|dh)/i,
  },
  buffalo: {
    name: "Buffalo Americas",
    sitemapUrl: "https://www.buffaloamericas.com/sitemap.xml",
    urlPattern: /\/products\/(?:linkstation|terastation)/i,
  },
  asustor: {
    name: "ASUSTOR",
    sitemapUrl: "https://www.asustor.com/sitemap.xml",
    urlPattern: /\/product\/(?:spec|index|p_id)/i,
  },
  unas: {
    name: "Ubiquiti UNAS",
    sitemapUrl: "https://store.ui.com/sitemap.xml",
    urlPattern: /\/products\/unas/i,
  },
} as const;

export type HtmlFetchSource = keyof typeof HTML_FETCH_SOURCES;

const DEFAULT_USER_AGENT = "HomeNASWiki-ResearchBot/1.0 (+https://homenaswiki.com/about)";

export interface ParsedHtmlSpecPage {
  readonly source: HtmlFetchSource;
  readonly url: string;
  readonly title: string | null;
  readonly jsonLd: readonly Record<string, unknown>[];
  readonly specs: Readonly<Record<string, string>>;
  readonly productNameFromJsonLd: string | null;
  readonly priceFromJsonLd: number | null;
  readonly currencyFromJsonLd: string | null;
}

export interface HtmlFetchCommandOptions {
  readonly repoRoot: string;
  readonly source: HtmlFetchSource;
  readonly url?: string;
  readonly sitemap?: boolean;
  readonly outPath?: string;
  readonly cacheDir?: string;
  readonly delayMs?: number;
  readonly dryRun?: boolean;
}

function cleanText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, " / ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts and parses all valid `<script type="application/ld+json">` objects from an HTML document.
 */
export function extractJsonLdObjects(html: string): Record<string, unknown>[] {
  const objects: Record<string, unknown>[] = [];
  const re = /<script\b[^>]*type\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json')[^>]*>([\s\S]*?)<\/script>/gi;

  for (const match of html.matchAll(re)) {
    const raw = (match[1] ?? "").trim();
    if (raw.length === 0) {
      continue;
    }
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === "object" && item !== null && !Array.isArray(item)) {
            objects.push(item as Record<string, unknown>);
          }
        }
      } else if (typeof parsed === "object" && parsed !== null) {
        objects.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Ignore malformed third-party JSON-LD blocks gracefully
    }
  }
  return objects;
}

/**
 * Extracts key-value hardware specification pairs from HTML `<table>` rows (`<tr><th>/<td>`) and `<dl><dt><dd>`.
 */
export function extractHtmlSpecTables(html: string): Record<string, string> {
  const specs: Record<string, string> = {};

  for (const trMatch of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const rowHtml = trMatch[1] ?? "";
    const cells = [...rowHtml.matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
    if (cells.length < 2) {
      continue;
    }
    const key = cleanText(cells[0]?.[2] ?? "");
    const value = cells
      .slice(1)
      .map((cell) => cleanText(cell[2] ?? ""))
      .filter((v) => v.length > 0)
      .join(" | ");
    if (key.length > 0 && value.length > 0 && !(key in specs)) {
      specs[key] = value;
    }
  }

  for (const dlPair of html.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/gi)) {
    const key = cleanText(dlPair[1] ?? "");
    const value = cleanText(dlPair[2] ?? "");
    if (key.length > 0 && value.length > 0 && !(key in specs)) {
      specs[key] = value;
    }
  }

  return specs;
}

/**
 * Extracts `<loc>` URLs from an XML sitemap and optionally filters them with a source URL pattern.
 */
export function extractSitemapUrls(xml: string, filterPattern?: RegExp): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
    const url = (match[1] ?? "").trim().replace(/&amp;/g, "&");
    if (url.length === 0 || seen.has(url)) {
      continue;
    }
    if (filterPattern !== undefined && !filterPattern.test(url)) {
      continue;
    }
    seen.add(url);
    urls.push(url);
  }
  return urls.sort((a, b) => a.localeCompare(b));
}

function findProductOfferFields(jsonLd: readonly Record<string, unknown>[]): {
  readonly name: string | null;
  readonly price: number | null;
  readonly currency: string | null;
} {
  for (const block of jsonLd) {
    const typeVal = block["@type"];
    const isProduct = typeVal === "Product" || (Array.isArray(typeVal) && typeVal.some((t) => t === "Product"));
    if (!isProduct) {
      continue;
    }
    const name = typeof block["name"] === "string" && block["name"].trim().length > 0 ? block["name"].trim() : null;
    const offersRaw = block["offers"];
    const offer = Array.isArray(offersRaw)
      ? (offersRaw[0] as Record<string, unknown> | undefined)
      : typeof offersRaw === "object" && offersRaw !== null
        ? (offersRaw as Record<string, unknown>)
        : undefined;

    let price: number | null = null;
    let currency: string | null = null;
    if (offer !== undefined) {
      const rawPrice = offer["price"];
      if (typeof rawPrice === "number" && Number.isFinite(rawPrice)) {
        price = rawPrice;
      } else if (typeof rawPrice === "string") {
        const parsed = Number.parseFloat(rawPrice);
        if (Number.isFinite(parsed)) {
          price = parsed;
        }
      }
      if (typeof offer["priceCurrency"] === "string" && offer["priceCurrency"].trim().length > 0) {
        currency = offer["priceCurrency"].trim();
      }
    }
    return { name, price, currency };
  }
  return { name: null, price: null, currency: null };
}

/**
 * Pure parser combining HTML `<title>`, JSON-LD structured product blocks, and specification tables
 * for Synology CN, UGNAS, Buffalo, ASUSTOR, and Ubiquiti UNAS pages.
 */
export function parsePoliteHtmlSpecPage(
  html: string,
  options: { readonly source: HtmlFetchSource; readonly url: string },
): ParsedHtmlSpecPage {
  const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = titleMatch?.[1] !== undefined ? cleanText(titleMatch[1]) : null;
  const jsonLd = extractJsonLdObjects(html);
  const specs = extractHtmlSpecTables(html);
  const offerFields = findProductOfferFields(jsonLd);

  return {
    source: options.source,
    url: options.url,
    title,
    jsonLd,
    specs,
    productNameFromJsonLd: offerFields.name,
    priceFromJsonLd: offerFields.price,
    currencyFromJsonLd: offerFields.currency,
  };
}

async function politeFetchHtmlOrXml(url: string, cacheDir: string, delayMs: number): Promise<string> {
  mkdirSync(cacheDir, { recursive: true });
  const cacheKey = createHash("sha256").update(url, "utf8").digest("hex").slice(0, 16);
  const cacheFile = join(cacheDir, `html-${cacheKey}.cache`);

  if (existsSync(cacheFile)) {
    return readFileSync(cacheFile, "utf8");
  }

  if (delayMs > 0) {
    await new Promise<void>((resolveWait) => setTimeout(resolveWait, delayMs));
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "user-agent": DEFAULT_USER_AGENT,
      accept: "text/html, application/xml;q=0.9, text/xml;q=0.8",
    },
  });

  if (response.status === 403 || response.status === 429) {
    throw new Error(`Polite fetch halted on HTTP ${String(response.status)} for ${url} (rate-limit/WAF respected).`);
  }
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)} while fetching ${url}`);
  }

  const text = await response.text();
  writeFileSync(cacheFile, text, "utf8");
  return text;
}

export async function runHtmlFetchCommand(options: HtmlFetchCommandOptions): Promise<number> {
  const repoRoot = resolve(options.repoRoot);
  const cacheDir = resolve(options.cacheDir ?? join(repoRoot, "workspace-data", "fetch-cache"));
  const delayMs = options.delayMs ?? 1500;
  const sourceMeta = HTML_FETCH_SOURCES[options.source];
  const targetUrl = options.url ?? sourceMeta.sitemapUrl;
  const isSitemapMode = options.sitemap === true || options.url === undefined;

  if (options.dryRun === true) {
    console.log(
      `[wiki html-fetch] [dry-run] Source=${sourceMeta.name} mode=${isSitemapMode ? "sitemap" : "spec-page"} url=${targetUrl}`,
    );
    return 0;
  }

  const body = await politeFetchHtmlOrXml(targetUrl, cacheDir, delayMs);
  let payload: unknown;

  if (isSitemapMode) {
    const urls = extractSitemapUrls(body, sourceMeta.urlPattern);
    payload = {
      fetched_at: new Date().toISOString(),
      source: options.source,
      sitemap_url: targetUrl,
      matched_count: urls.length,
      urls,
    };
    console.log(`[wiki html-fetch] ${sourceMeta.name}: discovered ${String(urls.length)} candidate product URL(s).`);
  } else {
    const parsed = parsePoliteHtmlSpecPage(body, { source: options.source, url: targetUrl });
    payload = { fetched_at: new Date().toISOString(), page: parsed };
    console.log(
      `[wiki html-fetch] ${sourceMeta.name}: parsed ${String(Object.keys(parsed.specs).length)} spec row(s) and ${String(parsed.jsonLd.length)} JSON-LD block(s).`,
    );
  }

  if (options.outPath !== undefined) {
    const dest = resolve(options.outPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
    console.log(`[wiki html-fetch] Snapshot written to ${dest}`);
  }

  return 0;
}
