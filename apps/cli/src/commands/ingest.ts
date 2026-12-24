import { resolve } from "node:path";
import { CatalogRepository, migrateDatabase, openCatalogDatabase, verifyDatabaseIntegrity } from "@homenas/storage";
import { loadAndValidateInbox } from "../inbox-loader.js";

export interface IngestCommandOptions {
  readonly repoRoot: string;
  readonly dbPath: string;
  readonly inboxDir?: string;
}

export function runIngestCommand(options: IngestCommandOptions): number {
  const loaded = loadAndValidateInbox({
    repoRoot: options.repoRoot,
    ...(options.inboxDir !== undefined ? { inboxDir: options.inboxDir } : {}),
  });

  if (!loaded.ok) {
    console.error(`[wiki ingest] Aborted: pre-check failed with ${String(loaded.errors.length)} error(s):`);
    for (const err of loaded.errors) {
      console.error(`  - ${err}`);
    }
    return 1;
  }

  const dbPath = resolve(options.dbPath);
  const db = openCatalogDatabase(dbPath);
  try {
    migrateDatabase(db);
    const repo = new CatalogRepository(db);
    repo.ingestAtomic(loaded.payload, loaded.sources);
    verifyDatabaseIntegrity(db);
    const stats = repo.getStats();
    console.log(`[wiki ingest] OK — Ingested ${String(loaded.filesScanned.length)} file(s) atomically into ${dbPath}`);
    console.log(
      `  totals: brands=${String(stats.counts.brands)}, cpus=${String(stats.counts.cpu_profiles)}, nas=${String(stats.counts.nas_models)}, m2_slots=${String(stats.counts.nas_m2_slots)}, compat=${String(stats.counts.compatibility_reports)}, hdds=${String(stats.counts.ref_hdds)} (CMR=${String(stats.counts.ref_hdds_cmr)}/SMR=${String(stats.counts.ref_hdds_smr)}), ram=${String(stats.counts.ref_ram_modules)}, ups=${String(stats.counts.ref_ups_tiers)}, presets=${String(stats.counts.calc_presets)}, policy=${String(stats.counts.policy_timeline)}`,
    );
    return 0;
  } finally {
    db.close();
  }
}
