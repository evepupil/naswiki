import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export const SHOPIFY_ENDPOINTS = {
  terramaster: "https://shop.terra-master.com/products.json?limit=250",
  aoostar: "https://aoostar.com/products.json?limit=250",
} as const;

export type ShopifyBrandKey = keyof typeof SHOPIFY_ENDPOINTS;

const DEFAULT_USER_AGENT = "HomeNASWiki-ResearchBot/1.0 (+https://homenaswiki.com/about)";

export interface ShopifyParsedVariant {
  readonly id: number | string;
  readonly title: string;
  readonly sku: string | null;
  readonly priceUsd: number | null;
  readonly available: boolean;
}

export interface ShopifyParsedNasProduct {
  readonly brandId: ShopifyBrandKey;
  readonly handle: string;
  readonly title: string;
  readonly vendor: string;
  readonly productType: string;
  readonly tags: readonly string[];
  readonly productUrl: string;
  readonly minPriceUsd: number | null;
  readonly maxPriceUsd: number | null;
  readonly inferredBays: number | null;
  readonly imageUrl: string | null;
  readonly variants: readonly ShopifyParsedVariant[];
}

export interface ShopifyParseOptions {
  readonly brandId: ShopifyBrandKey;
  readonly nasOnly?: boolean;
}

export interface ShopifyFetchCommandOptions {
  readonly repoRoot: string;
  readonly brand?: ShopifyBrandKey | "all";
  readonly nasOnly?: boolean;
  readonly outPath?: string;
  readonly cacheDir?: string;
  readonly delayMs?: number;
  readonly dryRun?: boolean;
}

const EXCLUDE_NON_NAS_TITLE_RE =
  /\b(cable|adapter|screw|tray|bracket|caddy|power supply|psu|fan|heatsink|bag|case|dock|egpu|gpu dock|usb hub|das|raid enclosure)\b/i;

const INCLUDE_NAS_HINT_RE =
  /\b(nas|wtr\s*pro|wtr\s*max|r1\b|r7\b|f[2468]-\d{3}|f8\s*ssd|t[69]-\d{3}|t12-\d{3}|u[48]-\d{3})\b/i;

function parsePriceNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (typeof value === "string") {
    const num = Number.parseFloat(value);
    if (Number.isFinite(num) && num > 0) {
      return num;
    }
  }
  return null;
}

function normalizeTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((t): t is string => typeof t === "string" && t.trim().length > 0).map((t) => t.trim());
  }
  if (typeof raw === "string") {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }
  return [];
}

function inferBayCount(title: string, bodyText: string): number | null {
  const combined = `${title} ${bodyText}`;
  const explicit = /\b(\d{1,2})\s*-?\s*bay\b/i.exec(combined);
  if (explicit?.[1] !== undefined) {
    return Number.parseInt(explicit[1], 10);
  }
  const tmModel = /\b[FTU](\d{1,2})-(?:\d{3}|SSD)/i.exec(title);
  if (tmModel?.[1] !== undefined) {
    return Number.parseInt(tmModel[1], 10);
  }
  return null;
}

function isLikelyNasProduct(title: string, productType: string, tags: readonly string[], bodyHtml: string): boolean {
  if (EXCLUDE_NON_NAS_TITLE_RE.test(title) && !/\bnas\b/i.test(title)) {
    return false;
  }
  const haystack = `${title} ${productType} ${tags.join(" ")}`;
  if (INCLUDE_NAS_HINT_RE.test(haystack)) {
    return true;
  }
  return /\bnetwork attached storage\b/i.test(bodyHtml);
}

function storeOriginForBrand(brandId: ShopifyBrandKey): string {
  return new URL(SHOPIFY_ENDPOINTS[brandId]).origin;
}

/**
 * Pure parser for Shopify `/products.json?limit=250` payloads (TerraMaster & Aoostar).
 */
export function parseShopifyProductsJson(rawJson: unknown, options: ShopifyParseOptions): ShopifyParsedNasProduct[] {
  if (typeof rawJson !== "object" || rawJson === null) {
    return [];
  }
  const productsRaw = (rawJson as Record<string, unknown>)["products"];
  if (!Array.isArray(productsRaw)) {
    return [];
  }

  const nasOnly = options.nasOnly !== false;
  const origin = storeOriginForBrand(options.brandId);
  const parsed: ShopifyParsedNasProduct[] = [];

  for (const item of productsRaw) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const prod = item as Record<string, unknown>;
    const handle = typeof prod["handle"] === "string" ? prod["handle"].trim() : "";
    const title = typeof prod["title"] === "string" ? prod["title"].trim() : "";
    if (handle.length === 0 || title.length === 0) {
      continue;
    }

    const vendor = typeof prod["vendor"] === "string" ? prod["vendor"].trim() : options.brandId;
    const productType = typeof prod["product_type"] === "string" ? prod["product_type"].trim() : "";
    const tags = normalizeTags(prod["tags"]);
    const bodyHtml = typeof prod["body_html"] === "string" ? prod["body_html"] : "";

    if (nasOnly && !isLikelyNasProduct(title, productType, tags, bodyHtml)) {
      continue;
    }

    const rawVariants = Array.isArray(prod["variants"]) ? prod["variants"] : [];
    const variants: ShopifyParsedVariant[] = [];
    for (const v of rawVariants) {
      if (typeof v !== "object" || v === null) {
        continue;
      }
      const variant = v as Record<string, unknown>;
      const id =
        typeof variant["id"] === "number" || typeof variant["id"] === "string" ? variant["id"] : variants.length;
      const vTitle = typeof variant["title"] === "string" ? variant["title"].trim() : "Default";
      const sku = typeof variant["sku"] === "string" && variant["sku"].trim().length > 0 ? variant["sku"].trim() : null;
      const priceUsd = parsePriceNumber(variant["price"]);
      const available = variant["available"] === true;
      variants.push({ id, title: vTitle, sku, priceUsd, available });
    }

    const prices = variants.map((v) => v.priceUsd).filter((p): p is number => p !== null);
    const minPriceUsd = prices.length > 0 ? Math.min(...prices) : null;
    const maxPriceUsd = prices.length > 0 ? Math.max(...prices) : null;

    let imageUrl: string | null = null;
    if (Array.isArray(prod["images"]) && prod["images"].length > 0) {
      const firstImg = prod["images"][0] as Record<string, unknown> | undefined;
      if (firstImg !== undefined && typeof firstImg["src"] === "string" && firstImg["src"].trim().length > 0) {
        imageUrl = firstImg["src"].trim();
      }
    }

    parsed.push({
      brandId: options.brandId,
      handle,
      title,
      vendor,
      productType,
      tags,
      productUrl: `${origin}/products/${handle}`,
      minPriceUsd,
      maxPriceUsd,
      inferredBays: inferBayCount(title, bodyHtml),
      imageUrl,
      variants,
    });
  }

  return parsed.sort((a, b) => a.handle.localeCompare(b.handle));
}

async function politeFetchJson(url: string, cacheDir: string, delayMs: number): Promise<unknown> {
  mkdirSync(cacheDir, { recursive: true });
  const cacheKey = createHash("sha256").update(url, "utf8").digest("hex").slice(0, 16);
  const cacheFile = join(cacheDir, `shopify-${cacheKey}.json`);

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

export async function runShopifyFetchCommand(options: ShopifyFetchCommandOptions): Promise<number> {
  const repoRoot = resolve(options.repoRoot);
  const cacheDir = resolve(options.cacheDir ?? join(repoRoot, "workspace-data", "fetch-cache"));
  const delayMs = options.delayMs ?? 1200;
  const brandChoice = options.brand ?? "all";
  const brands: readonly ShopifyBrandKey[] = brandChoice === "all" ? ["terramaster", "aoostar"] : [brandChoice];

  if (options.dryRun === true) {
    for (const brandId of brands) {
      console.log(`[wiki shopify-fetch] [dry-run] Would politely GET ${SHOPIFY_ENDPOINTS[brandId]}`);
    }
    return 0;
  }

  const allProducts: ShopifyParsedNasProduct[] = [];
  for (const brandId of brands) {
    const url = SHOPIFY_ENDPOINTS[brandId];
    const raw = await politeFetchJson(url, cacheDir, delayMs);
    const items = parseShopifyProductsJson(raw, {
      brandId,
      ...(options.nasOnly !== undefined ? { nasOnly: options.nasOnly } : {}),
    });
    allProducts.push(...items);
    console.log(`[wiki shopify-fetch] ${brandId}: parsed ${String(items.length)} NAS product(s).`);
  }

  if (options.outPath !== undefined) {
    const dest = resolve(options.outPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(
      dest,
      `${JSON.stringify({ fetched_at: new Date().toISOString(), count: allProducts.length, products: allProducts }, null, 2)}\n`,
      "utf8",
    );
    console.log(`[wiki shopify-fetch] Snapshot written to ${dest}`);
  }

  return 0;
}
