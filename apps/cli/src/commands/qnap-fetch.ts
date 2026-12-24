import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export const QNAP_COMPAT_INDEX_URL = "https://www.qnap.com/api/v1/compatibility/index.json";
export const QNAP_SPECS_URL_TEMPLATE = "https://www.qnap.com/en/product/{slug}/specs/hardware";
const DEFAULT_USER_AGENT = "HomeNASWiki-ResearchBot/1.0 (+https://homenaswiki.com/about)";

export interface QnapCompatModelSummary {
  readonly id: string;
  readonly modelName: string;
  readonly slug: string;
  readonly bayCount: number | null;
  readonly series: string | null;
  readonly category: string | null;
  readonly specsUrl: string;
}

export interface QnapParsedHardwareSpec {
  readonly slug: string;
  readonly rows: Readonly<Record<string, string>>;
  readonly cpu: string | null;
  readonly systemMemory: string | null;
  readonly maxMemory: string | null;
  readonly memorySlots: string | null;
  readonly driveBays: string | null;
  readonly m2Slots: string | null;
  readonly lanPorts: string | null;
  readonly pcieSlots: string | null;
  readonly powerConsumption: string | null;
  readonly soundLevel: string | null;
  readonly dimensions: string | null;
  readonly weight: string | null;
}

export interface QnapFetchCommandOptions {
  readonly repoRoot: string;
  readonly modelSlug?: string;
  readonly outPath?: string;
  readonly cacheDir?: string;
  readonly delayMs?: number;
  readonly dryRun?: boolean;
}

function slugifyModel(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function stripHtmlTags(html: string): string {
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

function asNonEmptyString(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function parseBayCount(value: unknown, modelName: string): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === "string") {
    const num = Number.parseInt(value, 10);
    if (Number.isInteger(num) && num >= 0) {
      return num;
    }
  }
  const match = /\b(?:TS|TVS|TBS|HS|TL|TR)-h?(\d)/i.exec(modelName);
  if (match?.[1] !== undefined) {
    const parsed = Number.parseInt(match[1], 10);
    if (Number.isInteger(parsed)) {
      return parsed;
    }
  }
  return null;
}

function collectCandidateRecords(rawJson: unknown): Record<string, unknown>[] {
  if (Array.isArray(rawJson)) {
    return rawJson.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null);
  }
  if (typeof rawJson !== "object" || rawJson === null) {
    return [];
  }

  const root = rawJson as Record<string, unknown>;
  for (const key of ["models", "data", "items", "products", "result"]) {
    const nested = root[key];
    if (Array.isArray(nested)) {
      return nested.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null);
    }
    if (typeof nested === "object" && nested !== null) {
      const inner = collectCandidateRecords(nested);
      if (inner.length > 0) {
        return inner;
      }
    }
  }

  // Handle keyed-map shape: { "ts-464": { name: "TS-464", ... } }
  const mapped: Record<string, unknown>[] = [];
  for (const [key, val] of Object.entries(root)) {
    if (typeof val === "object" && val !== null && !Array.isArray(val)) {
      mapped.push({ slug: key, ...(val as Record<string, unknown>) });
    }
  }
  return mapped;
}

/**
 * Pure parser for QNAP `/api/v1/compatibility/index.json` responses.
 */
export function parseQnapCompatibilityIndex(rawJson: unknown): QnapCompatModelSummary[] {
  const records = collectCandidateRecords(rawJson);
  const results: QnapCompatModelSummary[] = [];
  const seenSlugs = new Set<string>();

  for (const rec of records) {
    const modelName = asNonEmptyString(
      rec["model_name"] ?? rec["model"] ?? rec["name"] ?? rec["title"] ?? rec["product_name"],
    );
    if (modelName === null) {
      continue;
    }

    const rawSlug = asNonEmptyString(rec["slug"] ?? rec["url_slug"] ?? rec["code"]) ?? slugifyModel(modelName);
    const slug = slugifyModel(rawSlug);
    if (slug.length === 0 || seenSlugs.has(slug)) {
      continue;
    }

    const category = asNonEmptyString(rec["category"] ?? rec["type"] ?? rec["product_type"]);
    // Exclude switches, routers, or expansion cards when category explicitly marks non-NAS hardware
    if (category !== null && /\b(switch|router|qhora|qsw|card|adapter)\b/i.test(category)) {
      continue;
    }

    seenSlugs.add(slug);
    const id = asNonEmptyString(rec["id"] ?? rec["model_id"]) ?? slug;
    const bayCount = parseBayCount(rec["bays"] ?? rec["bay_count"] ?? rec["drive_bays"], modelName);
    const series = asNonEmptyString(rec["series"] ?? rec["family"]);

    results.push({
      id,
      modelName,
      slug,
      bayCount,
      series,
      category,
      specsUrl: QNAP_SPECS_URL_TEMPLATE.replace("{slug}", slug),
    });
  }

  return results.sort((a, b) => a.slug.localeCompare(b.slug));
}

function lookupSpecRow(rows: Readonly<Record<string, string>>, patterns: readonly RegExp[]): string | null {
  for (const [label, value] of Object.entries(rows)) {
    if (patterns.some((re) => re.test(label))) {
      return value;
    }
  }
  return null;
}

/**
 * Pure parser for QNAP `/en/product/<slug>/specs/hardware` HTML `<tr>` tables.
 */
export function parseQnapHardwareSpecHtml(html: string, modelSlug: string): QnapParsedHardwareSpec {
  const rows: Record<string, string> = {};
  const trMatches = html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi);

  for (const match of trMatches) {
    const inner = match[1] ?? "";
    const cellMatches = [...inner.matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
    if (cellMatches.length < 2) {
      continue;
    }
    const label = stripHtmlTags(cellMatches[0]?.[2] ?? "");
    const value = cellMatches
      .slice(1)
      .map((cell) => stripHtmlTags(cell[2] ?? ""))
      .filter((text) => text.length > 0)
      .join(" | ");

    if (label.length > 0 && value.length > 0) {
      rows[label] = value;
    }
  }

  return {
    slug: slugifyModel(modelSlug),
    rows,
    cpu: lookupSpecRow(rows, [/^cpu$/i, /processor/i]),
    systemMemory: lookupSpecRow(rows, [/system memory/i, /^memory$/i]),
    maxMemory: lookupSpecRow(rows, [/maximum memory/i, /max\.?\s*memory/i]),
    memorySlots: lookupSpecRow(rows, [/memory slot/i]),
    driveBays: lookupSpecRow(rows, [/drive bay/i]),
    m2Slots: lookupSpecRow(rows, [/m\.2\s*slot/i, /m\.2\s*ssd/i]),
    lanPorts: lookupSpecRow(rows, [/gigabit ethernet/i, /2\.5 gigabit/i, /10 gigabit/i, /ethernet port/i]),
    pcieSlots: lookupSpecRow(rows, [/pcie slot/i]),
    powerConsumption: lookupSpecRow(rows, [/power consumption/i]),
    soundLevel: lookupSpecRow(rows, [/sound level/i, /noise/i]),
    dimensions: lookupSpecRow(rows, [/dimensions/i]),
    weight: lookupSpecRow(rows, [/weight/i]),
  };
}

async function politeFetchText(url: string, cacheDir: string, delayMs: number): Promise<string> {
  mkdirSync(cacheDir, { recursive: true });
  const cacheKey = createHash("sha256").update(url, "utf8").digest("hex").slice(0, 16);
  const cacheFile = join(cacheDir, `qnap-${cacheKey}.cache`);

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
      accept: "application/json, text/html;q=0.9",
    },
  });

  if (response.status === 403 || response.status === 429) {
    throw new Error(`Polite fetch halted on HTTP ${String(response.status)} for ${url} (never bypass rate limits).`);
  }
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)} while fetching ${url}`);
  }

  const text = await response.text();
  writeFileSync(cacheFile, text, "utf8");
  return text;
}

export async function runQnapFetchCommand(options: QnapFetchCommandOptions): Promise<number> {
  const repoRoot = resolve(options.repoRoot);
  const cacheDir = resolve(options.cacheDir ?? join(repoRoot, "workspace-data", "fetch-cache"));
  const delayMs = options.delayMs ?? 1200;

  if (options.dryRun === true) {
    const targetUrl =
      options.modelSlug !== undefined
        ? QNAP_SPECS_URL_TEMPLATE.replace("{slug}", slugifyModel(options.modelSlug))
        : QNAP_COMPAT_INDEX_URL;
    console.log(
      `[wiki qnap-fetch] [dry-run] Would politely GET ${targetUrl} (cache: ${cacheDir}, delay: ${String(delayMs)}ms)`,
    );
    return 0;
  }

  let outputData: unknown;
  if (options.modelSlug !== undefined) {
    const slug = slugifyModel(options.modelSlug);
    const url = QNAP_SPECS_URL_TEMPLATE.replace("{slug}", slug);
    const html = await politeFetchText(url, cacheDir, delayMs);
    const spec = parseQnapHardwareSpecHtml(html, slug);
    outputData = { fetched_at: new Date().toISOString(), source_url: url, spec };
    console.log(`[wiki qnap-fetch] Parsed ${String(Object.keys(spec.rows).length)} spec row(s) for '${slug}'.`);
  } else {
    const text = await politeFetchText(QNAP_COMPAT_INDEX_URL, cacheDir, delayMs);
    const parsedJson = JSON.parse(text) as unknown;
    const models = parseQnapCompatibilityIndex(parsedJson);
    outputData = {
      fetched_at: new Date().toISOString(),
      source_url: QNAP_COMPAT_INDEX_URL,
      count: models.length,
      models,
    };
    console.log(`[wiki qnap-fetch] Parsed ${String(models.length)} QNAP model(s) from compatibility index.`);
  }

  if (options.outPath !== undefined) {
    const dest = resolve(options.outPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, `${JSON.stringify(outputData, null, 2)}\n`, "utf8");
    console.log(`[wiki qnap-fetch] Snapshot written to ${dest}`);
  }

  return 0;
}
