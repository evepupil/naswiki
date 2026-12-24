import { createHash } from "node:crypto";
import type { SqliteDatabase } from "../db.js";

export type MediaEntityType = "brand" | "brand_logo" | "brand_icon" | "nas_model" | "ref_hdd" | "ref_ram" | "ref_ups";

export type MediaMimeType = "image/jpeg" | "image/png" | "image/webp" | "image/avif" | "image/svg+xml";

export interface MediaAssetInput {
  readonly entity_type: MediaEntityType;
  readonly entity_id: string;
  readonly mime_type: MediaMimeType;
  readonly width: number;
  readonly height: number;
  readonly bytes: Buffer;
  readonly source_url: string;
  readonly alt?: string | null;
  readonly page_url?: string | null;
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

export interface LinkedMediaAssetMeta {
  readonly entity_type: MediaEntityType;
  readonly entity_id: string;
  readonly sha256: string;
  readonly mime_type: MediaMimeType;
  readonly width: number;
  readonly height: number;
  readonly alt: string | null;
  readonly page_url: string | null;
  readonly source_url: string;
  readonly updated_at: string;
}

export interface LinkedMediaAsset extends LinkedMediaAssetMeta {
  readonly bytes: Buffer;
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

function hasEntityMediaLinksTable(db: SqliteDatabase): boolean {
  const row = db
    .prepare("SELECT 1 AS ok FROM sqlite_schema WHERE type = 'table' AND name = 'entity_media_links'")
    .get() as { readonly ok: number } | undefined;
  return row?.ok === 1;
}

/**
 * Inserts an original image asset deduplicated by SHA-256 content hash,
 * and upserts the `(entity_type, entity_id) -> sha256` mapping in `entity_media_links`
 * so multiple SKUs can share one BLOB while each entity can independently update its latest asset.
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

  if (hasEntityMediaLinksTable(db)) {
    db.prepare(
      `INSERT INTO entity_media_links (
        entity_type, entity_id, sha256, alt, page_url, source_url, updated_at
      ) VALUES (
        @entity_type, @entity_id, @sha256, @alt, @page_url, @source_url, @updated_at
      )
      ON CONFLICT(entity_type, entity_id) DO UPDATE SET
        sha256 = excluded.sha256,
        alt = excluded.alt,
        page_url = excluded.page_url,
        source_url = excluded.source_url,
        updated_at = excluded.updated_at`,
    ).run({
      entity_type: asset.entity_type,
      entity_id: asset.entity_id,
      sha256,
      alt: asset.alt ?? null,
      page_url: asset.page_url ?? null,
      source_url: asset.source_url,
      updated_at: nowIso,
    });
  }

  return sha256;
}

export function listMediaAssetMetadata(db: SqliteDatabase): MediaAssetMeta[] {
  return db
    .prepare(
      "SELECT sha256, entity_type, entity_id, mime_type, width, height, source_url, created_at FROM media_assets ORDER BY created_at ASC",
    )
    .all() as MediaAssetMeta[];
}

/**
 * Lists latest linked media assets (including raw BLOB bytes) from `entity_media_links` joined with `media_assets`.
 * Falls back gracefully to `media_assets` on legacy v1 read-only databases.
 */
export function listLinkedMediaAssets(db: SqliteDatabase, entityType?: MediaEntityType): LinkedMediaAsset[] {
  if (!hasEntityMediaLinksTable(db)) {
    const legacySql =
      entityType !== undefined
        ? `SELECT entity_type, entity_id, sha256, mime_type, width, height, bytes,
             NULL AS alt, NULL AS page_url, source_url, created_at AS updated_at
           FROM media_assets
           WHERE entity_type = ?
           ORDER BY entity_type ASC, entity_id ASC`
        : `SELECT entity_type, entity_id, sha256, mime_type, width, height, bytes,
             NULL AS alt, NULL AS page_url, source_url, created_at AS updated_at
           FROM media_assets
           ORDER BY entity_type ASC, entity_id ASC`;
    const rows = (
      entityType !== undefined ? db.prepare(legacySql).all(entityType) : db.prepare(legacySql).all()
    ) as LinkedMediaAsset[];
    return rows.map((row) => ({ ...row, bytes: Buffer.from(row.bytes) }));
  }

  const sql =
    entityType !== undefined
      ? `SELECT l.entity_type, l.entity_id, l.sha256, m.mime_type, m.width, m.height, m.bytes,
           l.alt, l.page_url, COALESCE(l.source_url, m.source_url) AS source_url, l.updated_at
         FROM entity_media_links l
         INNER JOIN media_assets m ON m.sha256 = l.sha256
         WHERE l.entity_type = ?
         ORDER BY l.entity_type ASC, l.entity_id ASC`
      : `SELECT l.entity_type, l.entity_id, l.sha256, m.mime_type, m.width, m.height, m.bytes,
           l.alt, l.page_url, COALESCE(l.source_url, m.source_url) AS source_url, l.updated_at
         FROM entity_media_links l
         INNER JOIN media_assets m ON m.sha256 = l.sha256
         ORDER BY l.entity_type ASC, l.entity_id ASC`;

  const rows = (
    entityType !== undefined ? db.prepare(sql).all(entityType) : db.prepare(sql).all()
  ) as LinkedMediaAsset[];
  return rows.map((row) => ({ ...row, bytes: Buffer.from(row.bytes) }));
}

/**
 * Returns the latest linked media asset (with BLOB bytes) for a specific entity, or null if absent.
 */
export function getLinkedMediaAsset(
  db: SqliteDatabase,
  entityType: MediaEntityType,
  entityId: string,
): LinkedMediaAsset | null {
  if (!hasEntityMediaLinksTable(db)) {
    const legacyRow = db
      .prepare(
        `SELECT entity_type, entity_id, sha256, mime_type, width, height, bytes,
           NULL AS alt, NULL AS page_url, source_url, created_at AS updated_at
         FROM media_assets
         WHERE entity_type = ? AND entity_id = ?
         ORDER BY created_at DESC
         LIMIT 1`,
      )
      .get(entityType, entityId) as LinkedMediaAsset | undefined;
    return legacyRow !== undefined ? { ...legacyRow, bytes: Buffer.from(legacyRow.bytes) } : null;
  }

  const row = db
    .prepare(
      `SELECT l.entity_type, l.entity_id, l.sha256, m.mime_type, m.width, m.height, m.bytes,
         l.alt, l.page_url, COALESCE(l.source_url, m.source_url) AS source_url, l.updated_at
       FROM entity_media_links l
       INNER JOIN media_assets m ON m.sha256 = l.sha256
       WHERE l.entity_type = ? AND l.entity_id = ?`,
    )
    .get(entityType, entityId) as LinkedMediaAsset | undefined;

  return row !== undefined ? { ...row, bytes: Buffer.from(row.bytes) } : null;
}

export function listLinkedMediaMetadata(db: SqliteDatabase, entityType?: MediaEntityType): LinkedMediaAssetMeta[] {
  if (!hasEntityMediaLinksTable(db)) {
    const legacySql =
      entityType !== undefined
        ? `SELECT entity_type, entity_id, sha256, mime_type, width, height,
             NULL AS alt, NULL AS page_url, source_url, created_at AS updated_at
           FROM media_assets
           WHERE entity_type = ?
           ORDER BY entity_type ASC, entity_id ASC`
        : `SELECT entity_type, entity_id, sha256, mime_type, width, height,
             NULL AS alt, NULL AS page_url, source_url, created_at AS updated_at
           FROM media_assets
           ORDER BY entity_type ASC, entity_id ASC`;
    return (
      entityType !== undefined ? db.prepare(legacySql).all(entityType) : db.prepare(legacySql).all()
    ) as LinkedMediaAssetMeta[];
  }

  const sql =
    entityType !== undefined
      ? `SELECT l.entity_type, l.entity_id, l.sha256, m.mime_type, m.width, m.height,
           l.alt, l.page_url, COALESCE(l.source_url, m.source_url) AS source_url, l.updated_at
         FROM entity_media_links l
         INNER JOIN media_assets m ON m.sha256 = l.sha256
         WHERE l.entity_type = ?
         ORDER BY l.entity_type ASC, l.entity_id ASC`
      : `SELECT l.entity_type, l.entity_id, l.sha256, m.mime_type, m.width, m.height,
           l.alt, l.page_url, COALESCE(l.source_url, m.source_url) AS source_url, l.updated_at
         FROM entity_media_links l
         INNER JOIN media_assets m ON m.sha256 = l.sha256
         ORDER BY l.entity_type ASC, l.entity_id ASC`;

  return (entityType !== undefined ? db.prepare(sql).all(entityType) : db.prepare(sql).all()) as LinkedMediaAssetMeta[];
}

/**
 * Syncs an ingested NAS model's source image URL into `nas_models.image_url`.
 * Returns true if the target NAS model row existed and was updated.
 */
export function updateNasImageUrl(db: SqliteDatabase, nasId: string, imageUrl: string | null): boolean {
  const result = db.prepare("UPDATE nas_models SET image_url = ? WHERE id = ?").run(imageUrl, nasId);
  return result.changes > 0;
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
