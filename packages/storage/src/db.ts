import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import Database from "better-sqlite3";
import type DatabaseConstructor from "better-sqlite3";

export type SqliteDatabase = DatabaseConstructor.Database;

export interface OpenDatabaseOptions {
  readonly readonly?: boolean;
  readonly fileMustExist?: boolean;
}

/**
 * Configures WAL journal mode (for writable file databases) and strict foreign_keys enforcement.
 */
export function applyDatabasePragmas(
  db: SqliteDatabase,
  options?: { readonly readonly?: boolean; readonly isMemory?: boolean },
): void {
  const readonlyMode = options?.readonly === true;
  const isMemory = options?.isMemory === true;

  if (!readonlyMode && !isMemory) {
    db.pragma("journal_mode = WAL");
  }
  db.pragma("foreign_keys = ON");
  if (readonlyMode) {
    db.pragma("query_only = ON");
  }

  const fkRow = db.prepare("PRAGMA foreign_keys").get() as { readonly foreign_keys: number } | undefined;
  if (fkRow?.foreign_keys !== 1) {
    throw new Error("Failed to enable SQLite PRAGMA foreign_keys = ON");
  }
}

/**
 * Opens a local SQLite database file (or ":memory:" for tests) with WAL and foreign keys enabled.
 */
export function openCatalogDatabase(dbPath: string, options?: OpenDatabaseOptions): SqliteDatabase {
  const isMemory = dbPath === ":memory:";
  const readonlyMode = options?.readonly === true;

  const targetPath = isMemory ? ":memory:" : resolve(dbPath);
  if (!isMemory && !readonlyMode) {
    mkdirSync(dirname(targetPath), { recursive: true });
  }

  const db = new Database(targetPath, {
    readonly: readonlyMode,
    fileMustExist: options?.fileMustExist ?? readonlyMode,
  });

  applyDatabasePragmas(db, { readonly: readonlyMode, isMemory });
  return db;
}
