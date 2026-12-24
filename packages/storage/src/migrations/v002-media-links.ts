export const SCHEMA_V2_SQL = `
  -- Rebuild media_assets to expand entity_type (brand_logo, brand_icon) and mime_type (image/svg+xml)
  CREATE TABLE media_assets_v2 (
    sha256 TEXT PRIMARY KEY CHECK (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
    entity_type TEXT NOT NULL CHECK (
      entity_type IN ('brand', 'brand_logo', 'brand_icon', 'nas_model', 'ref_hdd', 'ref_ram', 'ref_ups')
    ),
    entity_id TEXT NOT NULL CHECK (length(trim(entity_id)) > 0),
    mime_type TEXT NOT NULL CHECK (
      mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml')
    ),
    width INTEGER NOT NULL CHECK (width > 0),
    height INTEGER NOT NULL CHECK (height > 0),
    bytes BLOB NOT NULL,
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
    created_at TEXT NOT NULL
  );

  INSERT INTO media_assets_v2 (
    sha256, entity_type, entity_id, mime_type, width, height, bytes, source_url, created_at
  )
  SELECT sha256, entity_type, entity_id, mime_type, width, height, bytes, source_url, created_at
  FROM media_assets;

  DROP TABLE media_assets;
  ALTER TABLE media_assets_v2 RENAME TO media_assets;
  CREATE INDEX IF NOT EXISTS idx_media_assets_entity ON media_assets(entity_type, entity_id);

  -- Many-to-one mapping table so multiple SKUs (e.g., same HDD series or shared chassis)
  -- can share one SHA-256 deduplicated BLOB while retaining independent per-entity metadata.
  CREATE TABLE IF NOT EXISTS entity_media_links (
    entity_type TEXT NOT NULL CHECK (
      entity_type IN ('brand', 'brand_logo', 'brand_icon', 'nas_model', 'ref_hdd', 'ref_ram', 'ref_ups')
    ),
    entity_id TEXT NOT NULL CHECK (length(trim(entity_id)) > 0),
    sha256 TEXT NOT NULL REFERENCES media_assets(sha256) ON DELETE CASCADE,
    alt TEXT,
    page_url TEXT CHECK (page_url IS NULL OR page_url LIKE 'https://%'),
    source_url TEXT CHECK (source_url IS NULL OR source_url LIKE 'https://%'),
    updated_at TEXT NOT NULL,
    PRIMARY KEY (entity_type, entity_id)
  );

  CREATE INDEX IF NOT EXISTS idx_entity_media_links_sha256 ON entity_media_links(sha256);

  -- Backfill any existing v1 media_assets rows into entity_media_links
  INSERT OR IGNORE INTO entity_media_links (
    entity_type, entity_id, sha256, alt, page_url, source_url, updated_at
  )
  SELECT entity_type, entity_id, sha256, NULL, NULL, source_url, created_at
  FROM media_assets
  ORDER BY created_at DESC;
`;
