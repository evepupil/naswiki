import type { SqliteDatabase } from "../db.js";
import { SCHEMA_V1_SQL } from "./v001-initial.js";

export const SCHEMA_VERSION = 1;
/** ASCII "HNAS" (0x484E4153) */
export const APPLICATION_ID = 1_213_091_406;

export const REQUIRED_TABLES = [
  "schema_metadata",
  "brands",
  "cpu_profiles",
  "nas_models",
  "nas_m2_slots",
  "compatibility_reports",
  "ref_hdds",
  "ref_ram_modules",
  "ref_ups_tiers",
  "calc_presets",
  "policy_timeline",
  "media_assets",
  "ingestion_sources",
] as const;

/**
 * Applies versioned migrations inside a single transaction and verifies database integrity.
 */
export function migrateDatabase(db: SqliteDatabase): void {
  const versionRow = db.prepare("PRAGMA user_version").get() as { readonly user_version: number } | undefined;
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion > SCHEMA_VERSION) {
    throw new Error(
      `Database user_version (${String(currentVersion)}) is newer than supported version (${String(SCHEMA_VERSION)})`,
    );
  }

  const runMigration = db.transaction(() => {
    if (currentVersion < 1) {
      db.exec(SCHEMA_V1_SQL);
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO schema_metadata (singleton, schema_version, updated_at)
       VALUES (1, ?, ?)
       ON CONFLICT(singleton) DO UPDATE SET
         schema_version = excluded.schema_version,
         updated_at = excluded.updated_at`,
    ).run(SCHEMA_VERSION, nowIso);

    db.pragma(`application_id = ${String(APPLICATION_ID)}`);
    db.pragma(`user_version = ${String(SCHEMA_VERSION)}`);
  });

  runMigration();
  verifyDatabaseIntegrity(db);
}

/**
 * Verifies SQLite application_id, required tables, structural integrity_check, and foreign_key_check.
 */
export function verifyDatabaseIntegrity(db: SqliteDatabase): void {
  const appIdRow = db.prepare("PRAGMA application_id").get() as { readonly application_id: number } | undefined;
  if (appIdRow?.application_id !== APPLICATION_ID) {
    throw new Error("Database has an unexpected SQLite application_id");
  }

  const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all() as {
    readonly name: string;
  }[];
  const existingNames = new Set(tables.map((row) => row.name));
  for (const table of REQUIRED_TABLES) {
    if (!existingNames.has(table)) {
      throw new Error(`Database is missing required table: ${table}`);
    }
  }

  const integrityRows = db.prepare("PRAGMA integrity_check").all() as { readonly integrity_check: string }[];
  if (integrityRows.length !== 1 || integrityRows[0]?.integrity_check !== "ok") {
    throw new Error("SQLite database failed PRAGMA integrity_check");
  }

  const fkViolations = db.prepare("PRAGMA foreign_key_check").all();
  if (fkViolations.length > 0) {
    throw new Error(`SQLite database contains ${String(fkViolations.length)} foreign key violation(s)`);
  }
}
