import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { inspectMediaBuffer } from "@homenas/build";
import {
  computeSha256Hex,
  migrateDatabase,
  openCatalogDatabase,
  recordIngestionSource,
  updateNasImageUrl,
  upsertMediaAsset,
  type MediaEntityType,
} from "@homenas/storage";

export interface MediaIngestCommandOptions {
  readonly repoRoot: string;
  readonly dbPath?: string;
  readonly manifestsDir?: string;
}

export interface MediaIngestFailure {
  readonly manifestFile: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly reason: string;
}

export interface MediaIngestSummary {
  readonly manifestsScanned: readonly string[];
  readonly ingestedCounts: Readonly<Record<string, number>>;
  readonly totalIngested: number;
  readonly uniqueSha256Count: number;
  readonly nasImageUrlsUpdated: number;
  readonly skippedOrFailed: readonly MediaIngestFailure[];
}

interface RawMediaManifestItem {
  readonly entityType?: unknown;
  readonly entityId?: unknown;
  readonly localPath?: unknown;
  readonly sourceUrl?: unknown;
  readonly pageUrl?: unknown;
  readonly alt?: unknown;
  readonly mimeType?: unknown;
}

interface RawBrandMarkEntry {
  readonly localPath?: unknown;
  readonly sourceUrl?: unknown;
  readonly pageUrl?: unknown;
  readonly alt?: unknown;
  readonly mimeType?: unknown;
}

interface RawBrandMarksManifestRow {
  readonly brandId?: unknown;
  readonly logo?: RawBrandMarkEntry | null;
  readonly icon?: RawBrandMarkEntry | null;
}

const VALID_ENTITY_TYPES = new Set<MediaEntityType>([
  "brand",
  "brand_logo",
  "brand_icon",
  "nas_model",
  "ref_hdd",
  "ref_ram",
  "ref_ups",
]);

function isValidEntityType(value: unknown): value is MediaEntityType {
  return typeof value === "string" && VALID_ENTITY_TYPES.has(value as MediaEntityType);
}

function asHttpsUrlOrNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.startsWith("https://") ? trimmed : null;
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

interface NormalizedCandidate {
  readonly manifestFile: string;
  readonly entityType: MediaEntityType;
  readonly entityId: string;
  readonly localPath: string;
  readonly sourceUrl: string;
  readonly pageUrl: string | null;
  readonly alt: string | null;
  readonly hintMimeType?: string;
}

function collectCandidatesFromManifest(
  manifestFile: string,
  parsed: unknown,
  failures: MediaIngestFailure[],
): NormalizedCandidate[] {
  const candidates: NormalizedCandidate[] = [];
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    failures.push({
      manifestFile,
      entityType: "manifest",
      entityId: manifestFile,
      reason: "Manifest root is not a JSON object",
    });
    return candidates;
  }

  const obj = parsed as Record<string, unknown>;

  // Format 1: items[] (nas-*.json, hdds.json)
  if (Array.isArray(obj["items"])) {
    for (const rawItem of obj["items"] as RawMediaManifestItem[]) {
      const entityId = asNonEmptyString(rawItem.entityId) ?? "<unknown>";
      if (!isValidEntityType(rawItem.entityType)) {
        failures.push({
          manifestFile,
          entityType: String(rawItem.entityType),
          entityId,
          reason: `Unsupported entityType '${String(rawItem.entityType)}'`,
        });
        continue;
      }
      const localPath = asNonEmptyString(rawItem.localPath);
      if (localPath === null) {
        failures.push({
          manifestFile,
          entityType: rawItem.entityType,
          entityId,
          reason: "Missing localPath",
        });
        continue;
      }
      const sourceUrl = asHttpsUrlOrNull(rawItem.sourceUrl);
      if (sourceUrl === null) {
        failures.push({
          manifestFile,
          entityType: rawItem.entityType,
          entityId,
          reason: `sourceUrl must be an https:// URL (got '${String(rawItem.sourceUrl)}')`,
        });
        continue;
      }
      const hintMimeType = asNonEmptyString(rawItem.mimeType) ?? undefined;
      candidates.push({
        manifestFile,
        entityType: rawItem.entityType,
        entityId,
        localPath,
        sourceUrl,
        pageUrl: asHttpsUrlOrNull(rawItem.pageUrl),
        alt: asNonEmptyString(rawItem.alt),
        ...(hintMimeType !== undefined ? { hintMimeType } : {}),
      });
    }
  }

  // Format 2: brands[] (brand-marks.json)
  if (Array.isArray(obj["brands"])) {
    for (const row of obj["brands"] as RawBrandMarksManifestRow[]) {
      const brandId = asNonEmptyString(row.brandId);
      if (brandId === null) {
        failures.push({
          manifestFile,
          entityType: "brand",
          entityId: "<unknown>",
          reason: "Brand marks row missing brandId",
        });
        continue;
      }

      const roles: readonly {
        readonly role: "logo" | "icon";
        readonly entityType: "brand_logo" | "brand_icon";
        readonly entry: RawBrandMarkEntry | null | undefined;
      }[] = [
        { role: "logo", entityType: "brand_logo", entry: row.logo },
        { role: "icon", entityType: "brand_icon", entry: row.icon },
      ];

      for (const { role, entityType, entry } of roles) {
        if (entry === null || entry === undefined) {
          continue;
        }
        const localPath = asNonEmptyString(entry.localPath);
        if (localPath === null) {
          failures.push({
            manifestFile,
            entityType,
            entityId: brandId,
            reason: `Missing localPath for brand ${role}`,
          });
          continue;
        }
        const sourceUrl = asHttpsUrlOrNull(entry.sourceUrl);
        if (sourceUrl === null) {
          failures.push({
            manifestFile,
            entityType,
            entityId: brandId,
            reason: `sourceUrl for brand ${role} must be an https:// URL (got '${String(entry.sourceUrl)}')`,
          });
          continue;
        }
        const hintMimeType = asNonEmptyString(entry.mimeType) ?? undefined;
        candidates.push({
          manifestFile,
          entityType,
          entityId: brandId,
          localPath,
          sourceUrl,
          pageUrl: asHttpsUrlOrNull(entry.pageUrl),
          alt: asNonEmptyString(entry.alt) ?? `${brandId} ${role}`,
          ...(hintMimeType !== undefined ? { hintMimeType } : {}),
        });
      }
    }
  }

  return candidates;
}

interface VerifiedMediaWrite {
  readonly manifestFile: string;
  readonly entityType: MediaEntityType;
  readonly entityId: string;
  readonly mimeType: Awaited<ReturnType<typeof inspectMediaBuffer>>["mimeType"];
  readonly width: number;
  readonly height: number;
  readonly bytes: Buffer;
  readonly sourceUrl: string;
  readonly pageUrl: string | null;
  readonly alt: string | null;
}

/**
 * Scans `workspace-data/media/manifests/*.json`, validates every original image via Sharp,
 * writes deduplicated BLOBs into SQLite (`media_assets` + `entity_media_links`),
 * and syncs `nas_models.image_url` with each ingested NAS model's `sourceUrl`.
 */
export async function ingestMediaManifests(options: MediaIngestCommandOptions): Promise<MediaIngestSummary> {
  const repoRoot = resolve(options.repoRoot);
  const dbPath = resolve(options.dbPath ?? join(repoRoot, "workspace-data", "homenas.db"));
  const manifestsDir = resolve(options.manifestsDir ?? join(repoRoot, "workspace-data", "media", "manifests"));

  if (!existsSync(dbPath)) {
    throw new Error(`SQLite database not found at ${dbPath}. Run 'pnpm wiki ingest' first.`);
  }
  if (!existsSync(manifestsDir)) {
    throw new Error(`Media manifests directory not found at ${manifestsDir}.`);
  }

  const manifestFiles = readdirSync(manifestsDir)
    .filter((name) => name.toLowerCase().endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));

  const failures: MediaIngestFailure[] = [];
  const candidates: NormalizedCandidate[] = [];
  const manifestHashes = new Map<string, string>();

  for (const fileName of manifestFiles) {
    const absPath = join(manifestsDir, fileName);
    if (!statSync(absPath).isFile()) {
      continue;
    }
    const rawText = readFileSync(absPath, "utf8");
    manifestHashes.set(fileName, computeSha256Hex(rawText));
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText.replace(/^\uFEFF/, "")) as unknown;
    } catch (error) {
      failures.push({
        manifestFile: fileName,
        entityType: "manifest",
        entityId: fileName,
        reason: `Invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
      });
      continue;
    }
    candidates.push(...collectCandidatesFromManifest(fileName, parsed, failures));
  }

  // Validate all referenced image files asynchronously with Sharp before starting the SQLite write transaction
  const verifiedWrites: VerifiedMediaWrite[] = [];
  for (const candidate of candidates) {
    const resolvedFile = isAbsolute(candidate.localPath) ? candidate.localPath : resolve(repoRoot, candidate.localPath);

    if (!existsSync(resolvedFile) || !statSync(resolvedFile).isFile()) {
      failures.push({
        manifestFile: candidate.manifestFile,
        entityType: candidate.entityType,
        entityId: candidate.entityId,
        reason: `Local image file not found: ${resolvedFile}`,
      });
      continue;
    }

    const rawBytes = readFileSync(resolvedFile);
    try {
      const inspected = await inspectMediaBuffer(rawBytes, candidate.hintMimeType);
      verifiedWrites.push({
        manifestFile: candidate.manifestFile,
        entityType: candidate.entityType,
        entityId: candidate.entityId,
        mimeType: inspected.mimeType,
        width: inspected.width,
        height: inspected.height,
        bytes: inspected.bytes,
        sourceUrl: candidate.sourceUrl,
        pageUrl: candidate.pageUrl,
        alt: candidate.alt,
      });
    } catch (error) {
      failures.push({
        manifestFile: candidate.manifestFile,
        entityType: candidate.entityType,
        entityId: candidate.entityId,
        reason: `Sharp decode failed for ${candidate.localPath}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  const ingestedCounts: Record<string, number> = {
    nas_model: 0,
    ref_hdd: 0,
    brand_logo: 0,
    brand_icon: 0,
  };
  const perManifestCounts = new Map<string, Record<string, number>>();
  const uniqueHashes = new Set<string>();
  let nasImageUrlsUpdated = 0;

  const db = openCatalogDatabase(dbPath);
  try {
    migrateDatabase(db);

    const writeAll = db.transaction(() => {
      for (const write of verifiedWrites) {
        const sha256 = upsertMediaAsset(db, {
          entity_type: write.entityType,
          entity_id: write.entityId,
          mime_type: write.mimeType,
          width: write.width,
          height: write.height,
          bytes: write.bytes,
          source_url: write.sourceUrl,
          page_url: write.pageUrl,
          alt: write.alt,
        });
        uniqueHashes.add(sha256);
        ingestedCounts[write.entityType] = (ingestedCounts[write.entityType] ?? 0) + 1;

        const manifestBucket = perManifestCounts.get(write.manifestFile) ?? {};
        manifestBucket[write.entityType] = (manifestBucket[write.entityType] ?? 0) + 1;
        perManifestCounts.set(write.manifestFile, manifestBucket);

        if (write.entityType === "nas_model") {
          if (updateNasImageUrl(db, write.entityId, write.sourceUrl)) {
            nasImageUrlsUpdated += 1;
          }
        }
      }

      const batchId = `media-ingest-${new Date().toISOString().replace(/[:.]/g, "-")}`;
      for (const fileName of manifestFiles) {
        const fileSha = manifestHashes.get(fileName);
        if (fileSha === undefined) {
          continue;
        }
        recordIngestionSource(db, {
          batch_id: batchId,
          source_track: "media-manifest",
          file_path: join(manifestsDir, fileName),
          file_sha256: fileSha,
          record_counts: perManifestCounts.get(fileName) ?? {},
        });
      }
    });

    writeAll();
  } finally {
    db.close();
  }

  return {
    manifestsScanned: manifestFiles,
    ingestedCounts,
    totalIngested: verifiedWrites.length,
    uniqueSha256Count: uniqueHashes.size,
    nasImageUrlsUpdated,
    skippedOrFailed: failures,
  };
}

export async function runMediaIngestCommand(options: MediaIngestCommandOptions): Promise<number> {
  try {
    const summary = await ingestMediaManifests(options);

    console.log(
      `[wiki media-ingest] OK — scanned ${String(summary.manifestsScanned.length)} manifest(s), ingested ${String(summary.totalIngested)} asset link(s) (${String(summary.uniqueSha256Count)} unique SHA-256 blobs).`,
    );
    console.log(
      `  counts         : nas_model=${String(summary.ingestedCounts["nas_model"] ?? 0)}, ref_hdd=${String(summary.ingestedCounts["ref_hdd"] ?? 0)}, brand_logo=${String(summary.ingestedCounts["brand_logo"] ?? 0)}, brand_icon=${String(summary.ingestedCounts["brand_icon"] ?? 0)}`,
    );
    console.log(`  nas.image_url  : updated ${String(summary.nasImageUrlsUpdated)} row(s) in nas_models`);

    if (summary.skippedOrFailed.length > 0) {
      console.warn(`[wiki media-ingest] WARN — ${String(summary.skippedOrFailed.length)} item(s) skipped/failed:`);
      for (const fail of summary.skippedOrFailed.slice(0, 20)) {
        console.warn(`  - [${fail.manifestFile}] ${fail.entityType}:${fail.entityId}: ${fail.reason}`);
      }
      if (summary.skippedOrFailed.length > 20) {
        console.warn(`  ... and ${String(summary.skippedOrFailed.length - 20)} more.`);
      }
    }

    return 0;
  } catch (error) {
    console.error(`[wiki media-ingest] FAILED: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}
