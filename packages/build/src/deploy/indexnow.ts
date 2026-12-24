import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { isNoindexHtml } from "../gate/html-utils.js";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const INDEXNOW_MAX_BATCH = 10_000;

export type PageHashMap = Readonly<Record<string, string>>;

export type IndexNowHttpPoster = (endpoint: string, jsonBody: string) => Promise<{ readonly status: number }>;

export interface IndexNowSubmitOptions {
  readonly siteUrl: string;
  readonly urls: readonly string[];
  readonly dryRun?: boolean;
  readonly poster?: IndexNowHttpPoster;
  readonly maxAttempts?: number;
  readonly waitFn?: (ms: number) => Promise<void>;
}

export interface IndexNowSubmitResult {
  readonly ok: boolean;
  readonly dryRun: boolean;
  readonly key: string;
  readonly keyLocation: string;
  readonly submittedCount: number;
  readonly urls: readonly string[];
  readonly message: string;
}

/**
 * Derives a deterministic 32-hex-character IndexNow verification key from the canonical site origin.
 */
export function computeIndexNowKey(siteUrl: string): string {
  const origin = siteUrl.replace(/\/+$/, "");
  return createHash("sha256").update(`homenaswiki-indexnow:${origin}`, "utf8").digest("hex").slice(0, 32);
}

/**
 * Writes `/<key>.txt` to the static public/output directory so IndexNow engines can verify ownership.
 */
export function writeIndexNowKeyFile(
  targetDir: string,
  siteUrl: string,
): { readonly key: string; readonly filePath: string } {
  const key = computeIndexNowKey(siteUrl);
  const resolvedDir = resolve(targetDir);
  mkdirSync(resolvedDir, { recursive: true });
  const filePath = join(resolvedDir, `${key}.txt`);
  writeFileSync(filePath, `${key}\n`, "utf8");
  return { key, filePath };
}

function htmlRelPathToCanonicalUrl(relPath: string, siteUrl: string): string {
  const origin = siteUrl.replace(/\/+$/, "");
  if (relPath === "index.html") {
    return `${origin}/`;
  }
  if (relPath.endsWith("/index.html")) {
    return `${origin}/${relPath.slice(0, -"index.html".length)}`;
  }
  return `${origin}/${relPath}`;
}

function walkHtmlFiles(
  rootDir: string,
  currentDir = rootDir,
): { readonly relPath: string; readonly absPath: string }[] {
  const out: { readonly relPath: string; readonly absPath: string }[] = [];
  for (const entry of readdirSync(currentDir).sort((a, b) => a.localeCompare(b))) {
    const absPath = join(currentDir, entry);
    const stats = statSync(absPath);
    if (stats.isDirectory()) {
      out.push(...walkHtmlFiles(rootDir, absPath));
    } else if (stats.isFile() && entry.endsWith(".html")) {
      out.push({ relPath: relative(rootDir, absPath).replace(/\\/g, "/"), absPath });
    }
  }
  return out;
}

/**
 * Hashes all indexable HTML pages inside a static output directory for incremental IndexNow diffing.
 */
export function hashOutputHtmlPages(outDir: string, siteUrl: string): Record<string, string> {
  const resolvedDir = resolve(outDir);
  if (!existsSync(resolvedDir)) {
    return {};
  }
  const hashes: Record<string, string> = {};
  for (const file of walkHtmlFiles(resolvedDir)) {
    if (file.relPath === "404.html" || file.relPath.startsWith("404/") || file.relPath.startsWith("_not-found")) {
      continue;
    }
    const html = readFileSync(file.absPath, "utf8");
    if (isNoindexHtml(html)) {
      continue;
    }
    const url = htmlRelPathToCanonicalUrl(file.relPath, siteUrl);
    hashes[url] = createHash("sha256").update(html, "utf8").digest("hex");
  }
  return hashes;
}

/**
 * Computes added, modified, and removed URLs between two page-hash snapshots.
 */
export function diffChangedIndexNowUrls(previous: PageHashMap, current: PageHashMap): string[] {
  const changed: string[] = [];
  for (const [url, hash] of Object.entries(current)) {
    if (previous[url] !== hash) {
      changed.push(url);
    }
  }
  for (const url of Object.keys(previous)) {
    if (!(url in current)) {
      changed.push(url);
    }
  }
  return changed.sort((a, b) => a.localeCompare(b));
}

export function loadIndexNowState(stateFilePath: string): Record<string, string> {
  if (!existsSync(stateFilePath)) {
    return {};
  }
  const raw = JSON.parse(readFileSync(stateFilePath, "utf8")) as unknown;
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val === "string") {
      clean[key] = val;
    }
  }
  return clean;
}

export function saveIndexNowState(stateFilePath: string, hashes: PageHashMap): void {
  const resolved = resolve(stateFilePath);
  mkdirSync(dirname(resolved), { recursive: true });
  writeFileSync(resolved, `${JSON.stringify(hashes, null, 2)}\n`, "utf8");
}

async function defaultPoster(endpoint: string, jsonBody: string): Promise<{ readonly status: number }> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: jsonBody,
  });
  return { status: response.status };
}

/**
 * Submits changed URLs in batches (up to 10,000 per request) to IndexNow with `--dry-run` support.
 */
export async function submitIndexNowBatch(options: IndexNowSubmitOptions): Promise<IndexNowSubmitResult> {
  const origin = options.siteUrl.replace(/\/+$/, "");
  const key = computeIndexNowKey(origin);
  const keyLocation = `${origin}/${key}.txt`;
  const dryRun = options.dryRun === true;
  const uniqueUrls = [...new Set(options.urls)].sort((a, b) => a.localeCompare(b));

  if (uniqueUrls.length === 0) {
    return {
      ok: true,
      dryRun,
      key,
      keyLocation,
      submittedCount: 0,
      urls: [],
      message: "No changed URLs to submit to IndexNow.",
    };
  }

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      key,
      keyLocation,
      submittedCount: uniqueUrls.length,
      urls: uniqueUrls,
      message: `[dry-run] Would submit ${String(uniqueUrls.length)} changed URL(s) to ${INDEXNOW_ENDPOINT} with keyLocation ${keyLocation}.`,
    };
  }

  const host = new URL(origin).host;
  const poster = options.poster ?? defaultPoster;
  const maxAttempts = options.maxAttempts ?? 3;
  const waitFn = options.waitFn ?? ((ms: number) => new Promise<void>((resolveWait) => setTimeout(resolveWait, ms)));

  let submittedCount = 0;
  for (let start = 0; start < uniqueUrls.length; start += INDEXNOW_MAX_BATCH) {
    const batch = uniqueUrls.slice(start, start + INDEXNOW_MAX_BATCH);
    const body = JSON.stringify({ host, key, keyLocation, urlList: batch });
    let status = 0;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        status = (await poster(INDEXNOW_ENDPOINT, body)).status;
      } catch (error) {
        return {
          ok: false,
          dryRun: false,
          key,
          keyLocation,
          submittedCount,
          urls: uniqueUrls,
          message: `IndexNow HTTP error: ${error instanceof Error ? error.message : String(error)}`,
        };
      }

      if (status !== 403 || attempt === maxAttempts) {
        break;
      }
      await waitFn(5_000 * attempt);
    }

    if (status !== 200 && status !== 202) {
      return {
        ok: false,
        dryRun: false,
        key,
        keyLocation,
        submittedCount,
        urls: uniqueUrls,
        message: `IndexNow rejected batch with HTTP ${String(status)}.`,
      };
    }

    submittedCount += batch.length;
  }

  return {
    ok: true,
    dryRun: false,
    key,
    keyLocation,
    submittedCount,
    urls: uniqueUrls,
    message: `Submitted ${String(submittedCount)} changed URL(s) to IndexNow.`,
  };
}
