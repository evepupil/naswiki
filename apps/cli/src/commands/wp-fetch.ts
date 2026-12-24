import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export const TRUENAS_WP_PRODUCTS_URL = "https://www.truenas.com/wp-json/wp/v2/product?per_page=100";
const DEFAULT_USER_AGENT = "HomeNASWiki-ResearchBot/1.0 (+https://homenaswiki.com/about)";

export interface TrueNasParsedProduct {
  readonly wpId: number;
  readonly slug: string;
  readonly title: string;
  readonly url: string;
  readonly modifiedGmt: string | null;
  readonly excerptText: string;
  readonly isMiniSeries: boolean;
  readonly mentionsEcc: boolean;
  readonly inferredBays: number | null;
}

export interface WpFetchCommandOptions {
  readonly repoRoot: string;
  readonly endpointUrl?: string;
  readonly outPath?: string;
  readonly cacheDir?: string;
  readonly delayMs?: number;
  readonly dryRun?: boolean;
}

function stripWpHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#8211;/g, "-")
    .replace(/&#8217;/g, "'")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function readRenderedField(obj: Record<string, unknown>, field: string): string {
  const val = obj[field];
  if (typeof val === "string") {
    return stripWpHtml(val);
  }
  if (typeof val === "object" && val !== null) {
    const rendered = (val as Record<string, unknown>)["rendered"];
    if (typeof rendered === "string") {
      return stripWpHtml(rendered);
    }
  }
  return "";
}

/**
 * Pure parser for TrueNAS WordPress REST API `/wp-json/wp/v2/product` responses.
 */
export function parseTrueNasWpProducts(rawJson: unknown): TrueNasParsedProduct[] {
  if (!Array.isArray(rawJson)) {
    return [];
  }

  const results: TrueNasParsedProduct[] = [];
  for (const item of rawJson) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const post = item as Record<string, unknown>;
    const wpId = typeof post["id"] === "number" ? post["id"] : -1;
    const slug = typeof post["slug"] === "string" ? post["slug"].trim() : "";
    const url = typeof post["link"] === "string" ? post["link"].trim() : "";
    const title = readRenderedField(post, "title");
    const excerptText = readRenderedField(post, "excerpt");
    const contentText = readRenderedField(post, "content");

    if (slug.length === 0 || title.length === 0) {
      continue;
    }

    const combined = `${title} ${excerptText} ${contentText}`;
    const bayMatch = /\b(\d{1,2})\s*-?\s*bay\b/i.exec(combined);
    const inferredBays = bayMatch?.[1] !== undefined ? Number.parseInt(bayMatch[1], 10) : null;
    const modifiedGmt = typeof post["modified_gmt"] === "string" ? post["modified_gmt"] : null;

    results.push({
      wpId,
      slug,
      title,
      url,
      modifiedGmt,
      excerptText,
      isMiniSeries: /\bmini\b/i.test(`${slug} ${title}`),
      mentionsEcc: /\becc\b/i.test(combined),
      inferredBays,
    });
  }

  return results.sort((a, b) => a.slug.localeCompare(b.slug));
}

async function politeFetchWpJson(url: string, cacheDir: string, delayMs: number): Promise<unknown> {
  mkdirSync(cacheDir, { recursive: true });
  const cacheKey = createHash("sha256").update(url, "utf8").digest("hex").slice(0, 16);
  const cacheFile = join(cacheDir, `wp-${cacheKey}.json`);

  if (existsSync(cacheFile)) {
    return JSON.parse(readFileSync(cacheFile, "utf8")) as unknown;
  }

  if (delayMs > 0) {
    await new Promise<void>((resolveWait) => setTimeout(resolveWait, delayMs));
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "user-agent": DEFAULT_USER_AGENT,
      accept: "application/json",
    },
  });

  if (response.status === 403 || response.status === 429) {
    throw new Error(`Polite fetch halted on HTTP ${String(response.status)} for ${url}.`);
  }
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)} while fetching ${url}`);
  }

  const text = await response.text();
  writeFileSync(cacheFile, text, "utf8");
  return JSON.parse(text) as unknown;
}

export async function runWpFetchCommand(options: WpFetchCommandOptions): Promise<number> {
  const repoRoot = resolve(options.repoRoot);
  const cacheDir = resolve(options.cacheDir ?? join(repoRoot, "workspace-data", "fetch-cache"));
  const endpointUrl = options.endpointUrl ?? TRUENAS_WP_PRODUCTS_URL;
  const delayMs = options.delayMs ?? 1200;

  if (options.dryRun === true) {
    console.log(`[wiki wp-fetch] [dry-run] Would politely GET ${endpointUrl}`);
    return 0;
  }

  const raw = await politeFetchWpJson(endpointUrl, cacheDir, delayMs);
  const products = parseTrueNasWpProducts(raw);
  const miniCount = products.filter((p) => p.isMiniSeries).length;
  console.log(
    `[wiki wp-fetch] Parsed ${String(products.length)} TrueNAS WP product(s) (${String(miniCount)} Mini series).`,
  );

  if (options.outPath !== undefined) {
    const dest = resolve(options.outPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(
      dest,
      `${JSON.stringify({ fetched_at: new Date().toISOString(), source_url: endpointUrl, count: products.length, products }, null, 2)}\n`,
      "utf8",
    );
    console.log(`[wiki wp-fetch] Snapshot written to ${dest}`);
  }

  return 0;
}
