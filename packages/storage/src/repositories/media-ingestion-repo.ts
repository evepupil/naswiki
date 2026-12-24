import { createHash } from "node:crypto";
import type { SqliteDatabase } from "../db.js";

export type MediaEntityType = "brand" | "nas_model" | "ref_hdd" | "ref_ram" | "ref_ups";
export type MediaMimeType = "image/jpeg" | "image/png" | "image/webp" | "image/avif";

export interface MediaAssetInput {
  readonly entity_type: MediaEntityType;
  readonly entity_id: string;
  readonly mime_type: MediaMimeType;
  readonly width: number;
  readonly height: number;
  readonly bytes: Buffer;
  readonly source_url: string;
}

export interface MediaAssetMeta {
  readonly sha256: string;
  readonly entity_type: MediaEntityType;
  readonly entity_id: string;
  readonly mime_type: MediaMimeType;
  readonly width: number;
  readonly height: number;
  readonly source_url: string;
  readonly created_at: string;
}

export interface IngestionSourceRecord {
  readonly batch_id: string;
  readonly source_track: string;
  readonly file_path: string;
  readonly file_sha256: string;
  readonly record_counts: Readonly<Record<string, number>>;
  readonly ingested_at?: string;
}

export function computeSha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

/**
 * Inserts an original image asset deduplicated by SHA-256 content hash.
 */
export function upsertMediaAsset(db: SqliteDatabase, asset: MediaAssetInput): string {
  const sha256 = computeSha256Hex(asset.bytes);
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO media_assets (
      sha256, entity_type, entity_id, mime_type, width, height, bytes, source_url, created_at
    ) VALUES (
      @sha256, @entity_type, @entity_id, @mime_type, @width, @height, @bytes, @source_url, @created_at
    )
    ON CONFLICT(sha256) DO NOTHING`,
  ).run({
    sha256,
    entity_type: asset.entity_type,
    entity_id: asset.entity_id,
    mime_type: asset.mime_type,
    width: asset.width,
    height: asset.height,
    bytes: asset.bytes,
    source_url: asset.source_url,
    created_at: nowIso,
  });
  return sha256;
}

export function listMediaAssetMetadata(db: SqliteDatabase): MediaAssetMeta[] {
  return db
    .prepare(
      "SELECT sha256, entity_type, entity_id, mime_type, width, height, source_url, created_at FROM media_assets ORDER BY created_at ASC",
    )
    .all() as MediaAssetMeta[];
}

export function recordIngestionSource(db: SqliteDatabase, record: IngestionSourceRecord): void {
  db.prepare(
    `INSERT INTO ingestion_sources (
      batch_id, source_track, file_path, file_sha256, record_counts_json, ingested_at
    ) VALUES (
      @batch_id, @source_track, @file_path, @file_sha256, @record_counts_json, @ingested_at
    )`,
  ).run({
    batch_id: record.batch_id,
    source_track: record.source_track,
    file_path: record.file_path,
    file_sha256: record.file_sha256,
    record_counts_json: JSON.stringify(record.record_counts),
    ingested_at: record.ingested_at ?? new Date().toISOString(),
  });
}

export function countIngestionSources(db: SqliteDatabase): number {
  const row = db.prepare("SELECT COUNT(*) AS count FROM ingestion_sources").get() as { readonly count: number };
  return row.count;
}
