import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import {
  CatalogInboxFileSchema,
  RetailersConfigSchema,
  SiteConfigSchema,
  validateCatalogIntegrity,
  type Brand,
  type CalcPreset,
  type CompatibilityReport,
  type CpuProfile,
  type NasM2Slot,
  type NasModel,
  type PolicyTimelineEvent,
  type RefHdd,
  type RefRamModule,
  type RefUpsTier,
  type RetailersConfig,
  type SiteConfig,
} from "@homenas/catalog";
import { computeSha256Hex, type CatalogIngestPayload, type IngestionSourceRecord } from "@homenas/storage";

export const INBOX_SUBDIRECTORIES = ["seed", "tier1", "tier2", "parts"] as const;

export interface LoadedInboxResult {
  readonly ok: boolean;
  readonly filesScanned: readonly string[];
  readonly errors: readonly string[];
  readonly payload: CatalogIngestPayload;
  readonly sources: readonly IngestionSourceRecord[];
  readonly siteConfig: SiteConfig | null;
  readonly retailersConfig: RetailersConfig | null;
}

function collectJsonFiles(dirPath: string): string[] {
  const results: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dirPath).sort((a, b) => a.localeCompare(b));
  } catch {
    return results;
  }

  for (const entry of entries) {
    const fullPath = join(dirPath, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      results.push(...collectJsonFiles(fullPath));
    } else if (stats.isFile() && entry.endsWith(".json")) {
      results.push(fullPath);
    }
  }
  return results;
}

export interface LoadInboxOptions {
  readonly repoRoot: string;
  readonly inboxDir?: string;
  readonly validateSiteConfigs?: boolean;
}

/**
 * Reads all JSON files under content/catalog-inbox/{seed,tier1,tier2,parts}/,
 * validates every record via Zod 4 + domain superRefine rules + cross-file foreign keys.
 */
export function loadAndValidateInbox(options: LoadInboxOptions): LoadedInboxResult {
  const repoRoot = resolve(options.repoRoot);
  const inboxRoot = resolve(options.inboxDir ?? join(repoRoot, "content", "catalog-inbox"));
  const validateConfigs = options.validateSiteConfigs !== false;

  const errors: string[] = [];
  let siteConfig: SiteConfig | null = null;
  let retailersConfig: RetailersConfig | null = null;

  if (validateConfigs) {
    const sitePath = join(repoRoot, "content", "site.json");
    try {
      const rawSite = JSON.parse(readFileSync(sitePath, "utf8")) as unknown;
      const parsed = SiteConfigSchema.safeParse(rawSite);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push(`content/site.json [${issue.path.join(".")}]: ${issue.message}`);
        }
      } else {
        siteConfig = parsed.data;
      }
    } catch (error) {
      errors.push(`content/site.json: ${error instanceof Error ? error.message : String(error)}`);
    }

    const retailersPath = join(repoRoot, "content", "retailers.json");
    try {
      const rawRetailers = JSON.parse(readFileSync(retailersPath, "utf8")) as unknown;
      const parsed = RetailersConfigSchema.safeParse(rawRetailers);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push(`content/retailers.json [${issue.path.join(".")}]: ${issue.message}`);
        }
      } else {
        retailersConfig = parsed.data;
      }
    } catch (error) {
      errors.push(`content/retailers.json: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const files: string[] = [];
  for (const sub of INBOX_SUBDIRECTORIES) {
    files.push(...collectJsonFiles(join(inboxRoot, sub)));
  }

  const brands: Brand[] = [];
  const cpu_profiles: CpuProfile[] = [];
  const nas_models: NasModel[] = [];
  const nas_m2_slots: NasM2Slot[] = [];
  const compatibility_reports: CompatibilityReport[] = [];
  const ref_hdds: RefHdd[] = [];
  const ref_ram_modules: RefRamModule[] = [];
  const ref_ups_tiers: RefUpsTier[] = [];
  const calc_presets: CalcPreset[] = [];
  const policy_timeline: PolicyTimelineEvent[] = [];
  const sources: IngestionSourceRecord[] = [];

  for (const filePath of files) {
    const relPath = relative(repoRoot, filePath).replace(/\\/g, "/");
    let rawText: string;
    let parsedJson: unknown;
    try {
      rawText = readFileSync(filePath, "utf8");
      parsedJson = JSON.parse(rawText) as unknown;
    } catch (error) {
      errors.push(`${relPath}: invalid JSON (${error instanceof Error ? error.message : String(error)})`);
      continue;
    }

    const parsed = CatalogInboxFileSchema.safeParse(parsedJson);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(`${relPath} [${issue.path.join(".")}]: ${issue.message}`);
      }
      continue;
    }

    const data = parsed.data;
    brands.push(...data.brands);
    cpu_profiles.push(...data.cpu_profiles);
    nas_models.push(...data.nas_models);
    nas_m2_slots.push(...data.nas_m2_slots);
    compatibility_reports.push(...data.compatibility_reports);
    ref_hdds.push(...data.ref_hdds);
    ref_ram_modules.push(...data.ref_ram_modules);
    ref_ups_tiers.push(...data.ref_ups_tiers);
    calc_presets.push(...data.calc_presets);
    policy_timeline.push(...data.policy_timeline);

    sources.push({
      batch_id: data.batch_id,
      source_track: data.source_track,
      file_path: relPath,
      file_sha256: computeSha256Hex(rawText),
      record_counts: {
        brands: data.brands.length,
        cpu_profiles: data.cpu_profiles.length,
        nas_models: data.nas_models.length,
        nas_m2_slots: data.nas_m2_slots.length,
        compatibility_reports: data.compatibility_reports.length,
        ref_hdds: data.ref_hdds.length,
        ref_ram_modules: data.ref_ram_modules.length,
        ref_ups_tiers: data.ref_ups_tiers.length,
        calc_presets: data.calc_presets.length,
        policy_timeline: data.policy_timeline.length,
      },
    });
  }

  const integrity = validateCatalogIntegrity({
    brands,
    cpu_profiles,
    nas_models,
    nas_m2_slots,
    compatibility_reports,
    ref_hdds,
    ref_ram_modules,
    ref_ups_tiers,
    calc_presets,
    policy_timeline,
  });

  if (!integrity.ok) {
    errors.push(...integrity.errors);
  }

  return {
    ok: errors.length === 0,
    filesScanned: files.map((f) => relative(repoRoot, f).replace(/\\/g, "/")),
    errors,
    payload: {
      brands,
      cpu_profiles,
      nas_models,
      nas_m2_slots,
      compatibility_reports,
      ref_hdds,
      ref_ram_modules,
      ref_ups_tiers,
      calc_presets,
      policy_timeline,
    },
    sources,
    siteConfig,
    retailersConfig,
  };
}
