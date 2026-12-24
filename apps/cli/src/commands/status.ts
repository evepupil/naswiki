import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { CatalogRepository, openCatalogDatabase, verifyDatabaseIntegrity } from "@homenas/storage";

export interface StatusCommandOptions {
  readonly dbPath: string;
}

export function runStatusCommand(options: StatusCommandOptions): number {
  const dbPath = resolve(options.dbPath);
  if (!existsSync(dbPath)) {
    console.error(`[wiki status] Database not found at ${dbPath}. Run 'pnpm wiki ingest' first.`);
    return 1;
  }

  const db = openCatalogDatabase(dbPath, { readonly: true, fileMustExist: true });
  try {
    verifyDatabaseIntegrity(db);
    const repo = new CatalogRepository(db);
    const stats = repo.getStats();
    const c = stats.counts;

    console.log(`[wiki status] Database: ${dbPath}`);
    console.log("  Entity Coverage:");
    console.log(`    brands                : ${String(c.brands)}`);
    console.log(`    cpu_profiles          : ${String(c.cpu_profiles)}`);
    console.log(`    nas_models            : ${String(c.nas_models)}`);
    console.log(`    nas_m2_slots          : ${String(c.nas_m2_slots)}`);
    console.log(`    compatibility_reports : ${String(c.compatibility_reports)}`);
    console.log(
      `    ref_hdds              : ${String(c.ref_hdds)} (CMR: ${String(c.ref_hdds_cmr)}, SMR: ${String(c.ref_hdds_smr)})`,
    );
    console.log(`    ref_ram_modules       : ${String(c.ref_ram_modules)}`);
    console.log(`    ref_ups_tiers         : ${String(c.ref_ups_tiers)}`);
    console.log(`    calc_presets          : ${String(c.calc_presets)}`);
    console.log(`    policy_timeline       : ${String(c.policy_timeline)}`);
    console.log(`    media_assets          : ${String(c.media_assets)}`);
    console.log(`    ingestion_sources     : ${String(c.ingestion_sources)}`);

    console.log("  NAS Confidence Distribution:");
    for (const [tier, count] of Object.entries(stats.nasConfidenceDistribution)) {
      console.log(`    ${tier.padEnd(20)} : ${String(count)}`);
    }

    console.log("  RAM Confidence Distribution:");
    for (const [tier, count] of Object.entries(stats.ramConfidenceDistribution)) {
      console.log(`    ${tier.padEnd(20)} : ${String(count)}`);
    }

    console.log("  NAS Models by Brand:");
    for (const [brandId, count] of Object.entries(stats.nasByBrand)) {
      if (count > 0) {
        console.log(`    ${brandId.padEnd(20)} : ${String(count)}`);
      }
    }
    return 0;
  } finally {
    db.close();
  }
}
