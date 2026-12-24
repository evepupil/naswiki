import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { backupCatalogDatabase, createTimestampedBackupPath, openCatalogDatabase } from "@homenas/storage";

export interface BackupCommandOptions {
  readonly dbPath: string;
  readonly backupDir: string;
  readonly outPath?: string;
}

export async function runBackupCommand(options: BackupCommandOptions): Promise<number> {
  const dbPath = resolve(options.dbPath);
  if (!existsSync(dbPath)) {
    console.error(`[wiki backup] Database not found at ${dbPath}. Run 'pnpm wiki ingest' first.`);
    return 1;
  }

  const destPath =
    options.outPath !== undefined ? resolve(options.outPath) : createTimestampedBackupPath(resolve(options.backupDir));

  const db = openCatalogDatabase(dbPath, { readonly: true, fileMustExist: true });
  try {
    const finalPath = await backupCatalogDatabase(db, destPath, dbPath);
    console.log(`[wiki backup] OK — Verified SQLite snapshot written to ${finalPath}`);
    return 0;
  } finally {
    db.close();
  }
}
