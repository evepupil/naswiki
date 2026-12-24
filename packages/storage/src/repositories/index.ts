import {
  CatalogCoreBundleSchema,
  type Brand,
  type CalcPreset,
  type CatalogCoreBundle,
  type CompatibilityReport,
  type ConfidenceTier,
  type CpuProfile,
  type NasM2Slot,
  type NasModel,
  type PolicyTimelineEvent,
  type RefHdd,
  type RefRamModule,
  type RefUpsTier,
} from "@homenas/catalog";
import type { SqliteDatabase } from "../db.js";
import { listBrands, upsertBrands } from "./brand-repo.js";
import { listCpuProfiles, upsertCpuProfiles } from "./cpu-repo.js";
import {
  countIngestionSources,
  getLinkedMediaAsset,
  listLinkedMediaAssets,
  listLinkedMediaMetadata,
  listMediaAssetMetadata,
  recordIngestionSource,
  updateNasImageUrl,
  upsertMediaAsset,
  type IngestionSourceRecord,
  type LinkedMediaAsset,
  type LinkedMediaAssetMeta,
  type MediaAssetInput,
  type MediaAssetMeta,
  type MediaEntityType,
} from "./media-ingestion-repo.js";
import {
  listCompatibilityReports,
  listNasM2Slots,
  listNasModels,
  upsertCompatibilityReports,
  upsertNasM2Slots,
  upsertNasModels,
} from "./nas-repo.js";
import {
  listRefHdds,
  listRefRamModules,
  listRefUpsTiers,
  upsertRefHdds,
  upsertRefRamModules,
  upsertRefUpsTiers,
} from "./parts-repo.js";
import {
  listCalcPresets,
  listPolicyTimelineEvents,
  upsertCalcPresets,
  upsertPolicyTimelineEvents,
} from "./policy-preset-repo.js";

export interface CatalogIngestPayload {
  readonly brands?: readonly Brand[];
  readonly cpu_profiles?: readonly CpuProfile[];
  readonly nas_models?: readonly NasModel[];
  readonly nas_m2_slots?: readonly NasM2Slot[];
  readonly compatibility_reports?: readonly CompatibilityReport[];
  readonly ref_hdds?: readonly RefHdd[];
  readonly ref_ram_modules?: readonly RefRamModule[];
  readonly ref_ups_tiers?: readonly RefUpsTier[];
  readonly calc_presets?: readonly CalcPreset[];
  readonly policy_timeline?: readonly PolicyTimelineEvent[];
}

export interface CatalogStats {
  readonly counts: {
    readonly brands: number;
    readonly cpu_profiles: number;
    readonly nas_models: number;
    readonly nas_m2_slots: number;
    readonly compatibility_reports: number;
    readonly ref_hdds: number;
    readonly ref_hdds_cmr: number;
    readonly ref_hdds_smr: number;
    readonly ref_ram_modules: number;
    readonly ref_ups_tiers: number;
    readonly calc_presets: number;
    readonly policy_timeline: number;
    readonly media_assets: number;
    readonly ingestion_sources: number;
  };
  readonly nasConfidenceDistribution: Readonly<Record<ConfidenceTier, number>>;
  readonly ramConfidenceDistribution: Readonly<Record<ConfidenceTier, number>>;
  readonly nasByBrand: Readonly<Record<string, number>>;
}

function queryTableCount(db: SqliteDatabase, table: string): number {
  const row = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { readonly count: number };
  return row.count;
}

function queryConfidenceDistribution(
  db: SqliteDatabase,
  column: "confidence" | "ram_confidence",
): Record<ConfidenceTier, number> {
  const dist: Record<ConfidenceTier, number> = {
    official: 0,
    teardown_verified: 0,
    community_consensus: 0,
    unverified: 0,
  };
  const rows = db.prepare(`SELECT ${column} AS tier, COUNT(*) AS count FROM nas_models GROUP BY ${column}`).all() as {
    readonly tier: ConfidenceTier;
    readonly count: number;
  }[];
  for (const row of rows) {
    dist[row.tier] = row.count;
  }
  return dist;
}

/**
 * Facade over the 10 normalized catalog tables plus media_assets and ingestion_sources.
 */
export class CatalogRepository {
  readonly #db: SqliteDatabase;

  constructor(db: SqliteDatabase) {
    this.#db = db;
  }

  /**
   * Idempotently ingests all provided collections in a single atomic SQLite transaction.
   * Any foreign key violation or CHECK constraint error rolls back the entire batch.
   */
  ingestAtomic(payload: CatalogIngestPayload, sources: readonly IngestionSourceRecord[] = []): void {
    const runTx = this.#db.transaction(() => {
      if (payload.brands !== undefined && payload.brands.length > 0) {
        upsertBrands(this.#db, payload.brands);
      }
      if (payload.cpu_profiles !== undefined && payload.cpu_profiles.length > 0) {
        upsertCpuProfiles(this.#db, payload.cpu_profiles);
      }
      if (payload.nas_models !== undefined && payload.nas_models.length > 0) {
        upsertNasModels(this.#db, payload.nas_models);
      }
      if (payload.nas_m2_slots !== undefined && payload.nas_m2_slots.length > 0) {
        upsertNasM2Slots(this.#db, payload.nas_m2_slots);
      }
      if (payload.ref_hdds !== undefined && payload.ref_hdds.length > 0) {
        upsertRefHdds(this.#db, payload.ref_hdds);
      }
      if (payload.ref_ram_modules !== undefined && payload.ref_ram_modules.length > 0) {
        upsertRefRamModules(this.#db, payload.ref_ram_modules);
      }
      if (payload.ref_ups_tiers !== undefined && payload.ref_ups_tiers.length > 0) {
        upsertRefUpsTiers(this.#db, payload.ref_ups_tiers);
      }
      if (payload.compatibility_reports !== undefined && payload.compatibility_reports.length > 0) {
        upsertCompatibilityReports(this.#db, payload.compatibility_reports);
      }
      if (payload.calc_presets !== undefined && payload.calc_presets.length > 0) {
        upsertCalcPresets(this.#db, payload.calc_presets);
      }
      if (payload.policy_timeline !== undefined && payload.policy_timeline.length > 0) {
        upsertPolicyTimelineEvents(this.#db, payload.policy_timeline);
      }
      for (const source of sources) {
        recordIngestionSource(this.#db, source);
      }
    });

    runTx();
  }

  /**
   * Reads all 10 normalized tables and validates the exported CatalogCoreBundle contract.
   */
  exportCoreBundle(generatedAt: string = new Date().toISOString()): CatalogCoreBundle {
    return CatalogCoreBundleSchema.parse({
      schema_version: 1,
      generated_at: generatedAt,
      brands: listBrands(this.#db),
      cpu_profiles: listCpuProfiles(this.#db),
      nas_models: listNasModels(this.#db),
      nas_m2_slots: listNasM2Slots(this.#db),
      compatibility_reports: listCompatibilityReports(this.#db),
      ref_hdds: listRefHdds(this.#db),
      ref_ram_modules: listRefRamModules(this.#db),
      ref_ups_tiers: listRefUpsTiers(this.#db),
      calc_presets: listCalcPresets(this.#db),
      policy_timeline: listPolicyTimelineEvents(this.#db),
    });
  }

  upsertMedia(asset: MediaAssetInput): string {
    return upsertMediaAsset(this.#db, asset);
  }

  listMediaMetadata(): MediaAssetMeta[] {
    return listMediaAssetMetadata(this.#db);
  }

  listLinkedMedia(entityType?: MediaEntityType): LinkedMediaAsset[] {
    return listLinkedMediaAssets(this.#db, entityType);
  }

  listLinkedMediaMetadata(entityType?: MediaEntityType): LinkedMediaAssetMeta[] {
    return listLinkedMediaMetadata(this.#db, entityType);
  }

  getLinkedMedia(entityType: MediaEntityType, entityId: string): LinkedMediaAsset | null {
    return getLinkedMediaAsset(this.#db, entityType, entityId);
  }

  updateNasImageUrl(nasId: string, imageUrl: string | null): boolean {
    return updateNasImageUrl(this.#db, nasId, imageUrl);
  }

  getStats(): CatalogStats {
    const cmrRow = this.#db.prepare("SELECT COUNT(*) AS count FROM ref_hdds WHERE recording_tech = 'CMR'").get() as {
      readonly count: number;
    };
    const smrRow = this.#db.prepare("SELECT COUNT(*) AS count FROM ref_hdds WHERE recording_tech = 'SMR'").get() as {
      readonly count: number;
    };

    const brandRows = this.#db
      .prepare(
        `SELECT b.id AS brand_id, COUNT(n.id) AS count
         FROM brands b
         LEFT JOIN nas_models n ON n.brand_id = b.id
         GROUP BY b.id
         ORDER BY count DESC, b.id ASC`,
      )
      .all() as { readonly brand_id: string; readonly count: number }[];

    const nasByBrand: Record<string, number> = {};
    for (const row of brandRows) {
      nasByBrand[row.brand_id] = row.count;
    }

    return {
      counts: {
        brands: queryTableCount(this.#db, "brands"),
        cpu_profiles: queryTableCount(this.#db, "cpu_profiles"),
        nas_models: queryTableCount(this.#db, "nas_models"),
        nas_m2_slots: queryTableCount(this.#db, "nas_m2_slots"),
        compatibility_reports: queryTableCount(this.#db, "compatibility_reports"),
        ref_hdds: queryTableCount(this.#db, "ref_hdds"),
        ref_hdds_cmr: cmrRow.count,
        ref_hdds_smr: smrRow.count,
        ref_ram_modules: queryTableCount(this.#db, "ref_ram_modules"),
        ref_ups_tiers: queryTableCount(this.#db, "ref_ups_tiers"),
        calc_presets: queryTableCount(this.#db, "calc_presets"),
        policy_timeline: queryTableCount(this.#db, "policy_timeline"),
        media_assets: queryTableCount(this.#db, "media_assets"),
        ingestion_sources: countIngestionSources(this.#db),
      },
      nasConfidenceDistribution: queryConfidenceDistribution(this.#db, "confidence"),
      ramConfidenceDistribution: queryConfidenceDistribution(this.#db, "ram_confidence"),
      nasByBrand,
    };
  }
}

export * from "./brand-repo.js";
export * from "./cpu-repo.js";
export * from "./media-ingestion-repo.js";
export * from "./nas-repo.js";
export * from "./parts-repo.js";
export * from "./policy-preset-repo.js";
