import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { CatalogCoreBundle, ConfidenceTier, RefHdd, SiteConfig } from "@homenas/catalog";

const FORBIDDEN_COMMERCIAL_KEYS = new Set([
  "affiliate_brand_key",
  "affiliate_program",
  "affiliate_param_name",
  "affiliate_tag_env_var",
  "affiliate_tag",
  "affiliate_url",
  "commission_range_pct",
  "program_id",
  "utm_source",
  "utm_medium",
  "utm_campaign",
]);

const FORBIDDEN_COMMERCIAL_VALUE_PATTERNS: readonly RegExp[] = [
  /awin1\.com/i,
  /goaffpro/i,
  /anrdoezrs\.net/i,
  /dpbolvw\.net/i,
  /[?&]tag=/i,
  /rakuten/i,
  /googlesyndication/i,
  /adsbygoogle/i,
];

function isCommercialKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (FORBIDDEN_COMMERCIAL_KEYS.has(lower)) {
    return true;
  }
  return lower.startsWith("affiliate_") || lower.startsWith("utm_");
}

/**
 * Recursively asserts that an exported open-data object contains zero affiliate keys or tracking URLs.
 */
export function assertZeroCommercialFields(value: unknown, path = "$"): void {
  if (typeof value === "string") {
    for (const pattern of FORBIDDEN_COMMERCIAL_VALUE_PATTERNS) {
      if (pattern.test(value)) {
        throw new Error(`Commercial/affiliate pattern (${pattern.source}) detected in open data at ${path}`);
      }
    }
    return;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertZeroCommercialFields(value[i], `${path}[${String(i)}]`);
    }
    return;
  }

  if (typeof value === "object" && value !== null) {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (isCommercialKey(key)) {
        throw new Error(`Forbidden commercial key '${key}' detected in open data at ${path}.${key}`);
      }
      assertZeroCommercialFields(nested, `${path}.${key}`);
    }
  }
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  let str: string;
  if (typeof value === "string") {
    str = value;
  } else if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    str = String(value);
  } else {
    str = JSON.stringify(value);
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function sha256OfUtf8(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

export interface OpenDataModelRow {
  readonly id: string;
  readonly brand_id: string;
  readonly brand_name: string;
  readonly model_name: string;
  readonly full_name: string;
  readonly series: string | null;
  readonly form_factor: string;
  readonly status: string;
  readonly release_year: number;
  readonly predecessor_id: string | null;
  readonly cpu_id: string;
  readonly cpu_name: string;
  readonly has_igpu: boolean;
  readonly est_4k_streams: number;
  readonly hdr_tone_mapping_tier: string;
  readonly os_name: string;
  readonly supports_third_party_os: boolean;
  readonly bays_35_sata: number;
  readonly bays_25_dedicated: number;
  readonly max_bays_with_expansion: number;
  readonly expansion_port_protocol: string;
  readonly expansion_unit_models: readonly string[];
  readonly m2_slots_count: number;
  readonly sata_drive_lock_policy: string;
  readonly m2_drive_lock_policy: string;
  readonly drive_lock_min_os_ver: string | null;
  readonly drive_lock_script_workaround: boolean;
  readonly drive_lock_script_url: string | null;
  readonly drive_lock_notes: string | null;
  readonly ram_stock_gb: number;
  readonly ram_type: string;
  readonly ram_form_factor: string;
  readonly ram_slots_total: number;
  readonly ram_soldered_gb: number;
  readonly ram_official_max_gb: number;
  readonly ram_community_max_gb: number | null;
  readonly ram_ecc_supported: boolean;
  readonly ram_confidence: ConfidenceTier;
  readonly ram_notes: string | null;
  readonly max_native_lan_gbps: number;
  readonly lan_ports: readonly { readonly speed_gbps: number; readonly count: number; readonly connector: string }[];
  readonly pcie_expansion_slot: string;
  readonly power_sleep_w: number | null;
  readonly power_idle_w: number | null;
  readonly power_load_w: number | null;
  readonly power_psu_w: number | null;
  readonly power_confidence: ConfidenceTier;
  readonly noise_idle_dba: number | null;
  readonly noise_load_dba: number | null;
  readonly msrp_usd: number | null;
  readonly msrp_eur: number | null;
  readonly msrp_jpy: number | null;
  readonly official_product_url: string;
  readonly confidence: ConfidenceTier;
  readonly source_urls: readonly string[];
  readonly verified_date: string;
  readonly notes: string | null;
}

export type OpenDataHddRow = Omit<RefHdd, "affiliate_brand_key">;

export interface OpenDataFileEntry {
  readonly filename: string;
  readonly format: "json" | "csv";
  readonly description: string;
  readonly record_count: number;
  readonly bytes: number;
  readonly sha256: string;
  readonly json_schema?: Readonly<Record<string, unknown>>;
}

export interface OpenDataManifest {
  readonly dataset_name: "open-nas-specs";
  readonly schema_version: 1;
  readonly generated_at: string;
  readonly site_url: string;
  readonly commercial_tracking_free: true;
  readonly licenses: {
    readonly code: string;
    readonly data: string;
  };
  readonly verification_stats: {
    readonly brands: number;
    readonly nas_models: number;
    readonly cpu_profiles: number;
    readonly nas_m2_slots: number;
    readonly policy_timeline: number;
    readonly hdds_total: number;
    readonly hdds_cmr: number;
    readonly hdds_smr: number;
    readonly nas_confidence_breakdown: Readonly<Record<ConfidenceTier, number>>;
    readonly latest_verified_date: string | null;
  };
  readonly files: readonly OpenDataFileEntry[];
}

export interface OpenDataExportOptions {
  readonly bundle: CatalogCoreBundle;
  readonly outDir: string;
  readonly siteConfig?: Pick<SiteConfig, "siteUrl" | "openDataLicenseCode" | "openDataLicenseData">;
  readonly generatedAt?: string;
}

export interface OpenDataExportResult {
  readonly outDir: string;
  readonly manifest: OpenDataManifest;
  readonly writtenFiles: readonly string[];
}

function buildModelsCsv(rows: readonly OpenDataModelRow[]): string {
  const headers: readonly (keyof OpenDataModelRow)[] = [
    "id",
    "brand_id",
    "brand_name",
    "model_name",
    "full_name",
    "form_factor",
    "status",
    "release_year",
    "cpu_id",
    "cpu_name",
    "has_igpu",
    "est_4k_streams",
    "hdr_tone_mapping_tier",
    "os_name",
    "supports_third_party_os",
    "bays_35_sata",
    "bays_25_dedicated",
    "max_bays_with_expansion",
    "expansion_port_protocol",
    "m2_slots_count",
    "sata_drive_lock_policy",
    "m2_drive_lock_policy",
    "drive_lock_min_os_ver",
    "drive_lock_script_workaround",
    "ram_stock_gb",
    "ram_type",
    "ram_form_factor",
    "ram_slots_total",
    "ram_soldered_gb",
    "ram_official_max_gb",
    "ram_community_max_gb",
    "ram_ecc_supported",
    "ram_confidence",
    "max_native_lan_gbps",
    "pcie_expansion_slot",
    "power_sleep_w",
    "power_idle_w",
    "power_load_w",
    "noise_idle_dba",
    "msrp_usd",
    "msrp_eur",
    "msrp_jpy",
    "official_product_url",
    "confidence",
    "verified_date",
  ];

  const lines: string[] = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((col) => escapeCsvCell(row[col])).join(","));
  }
  return `${lines.join("\n")}\n`;
}

function sanitizeHddForOpenData(hdd: RefHdd): OpenDataHddRow {
  const entries = Object.entries(hdd).filter(([key]) => key !== "affiliate_brand_key");
  return Object.fromEntries(entries) as unknown as OpenDataHddRow;
}

/**
 * Exports the clean, strictly non-commercial `open-nas-specs` dataset under `apps/site/public/data/`.
 * Strips `affiliate_brand_key` and verifies zero commercial/affiliate fields or tracking URLs remain.
 */
export function exportOpenNasSpecs(options: OpenDataExportOptions): OpenDataExportResult {
  const outDir = resolve(options.outDir);
  const generatedAt = options.generatedAt ?? options.bundle.generated_at;
  const siteUrl = (options.siteConfig?.siteUrl ?? "https://homenaswiki.com").replace(/\/+$/, "");
  const licenseCode = options.siteConfig?.openDataLicenseCode ?? "MIT";
  const licenseData = options.siteConfig?.openDataLicenseData ?? "CC-BY-4.0";

  mkdirSync(outDir, { recursive: true });

  const brandNameById = new Map(options.bundle.brands.map((b) => [b.id, b.name]));
  const cpuById = new Map(options.bundle.cpu_profiles.map((c) => [c.id, c]));
  const m2CountByNasId = new Map<string, number>();
  for (const slot of options.bundle.nas_m2_slots) {
    m2CountByNasId.set(slot.nas_id, (m2CountByNasId.get(slot.nas_id) ?? 0) + 1);
  }

  const models: OpenDataModelRow[] = options.bundle.nas_models.map((nas) => {
    const cpu = cpuById.get(nas.cpu_id);
    return {
      id: nas.id,
      brand_id: nas.brand_id,
      brand_name: brandNameById.get(nas.brand_id) ?? nas.brand_id,
      model_name: nas.model_name,
      full_name: nas.full_name,
      series: nas.series,
      form_factor: nas.form_factor,
      status: nas.status,
      release_year: nas.release_year,
      predecessor_id: nas.predecessor_id,
      cpu_id: nas.cpu_id,
      cpu_name: cpu?.name ?? nas.cpu_id,
      has_igpu: cpu?.has_igpu ?? false,
      est_4k_streams: cpu?.est_4k_streams ?? 0,
      hdr_tone_mapping_tier: cpu?.hdr_tone_mapping_tier ?? "none",
      os_name: nas.os_name,
      supports_third_party_os: nas.supports_third_party_os,
      bays_35_sata: nas.bays_35_sata,
      bays_25_dedicated: nas.bays_25_dedicated,
      max_bays_with_expansion: nas.max_bays_with_expansion,
      expansion_port_protocol: nas.expansion_port_protocol,
      expansion_unit_models: nas.expansion_unit_models,
      m2_slots_count: m2CountByNasId.get(nas.id) ?? 0,
      sata_drive_lock_policy: nas.sata_drive_lock_policy,
      m2_drive_lock_policy: nas.m2_drive_lock_policy,
      drive_lock_min_os_ver: nas.drive_lock_min_os_ver,
      drive_lock_script_workaround: nas.drive_lock_script_workaround,
      drive_lock_script_url: nas.drive_lock_script_url,
      drive_lock_notes: nas.drive_lock_notes,
      ram_stock_gb: nas.ram_stock_gb,
      ram_type: nas.ram_type,
      ram_form_factor: nas.ram_form_factor,
      ram_slots_total: nas.ram_slots_total,
      ram_soldered_gb: nas.ram_soldered_gb,
      ram_official_max_gb: nas.ram_official_max_gb,
      ram_community_max_gb: nas.ram_community_max_gb,
      ram_ecc_supported: nas.ram_ecc_supported,
      ram_confidence: nas.ram_confidence,
      ram_notes: nas.ram_notes,
      max_native_lan_gbps: nas.max_native_lan_gbps,
      lan_ports: nas.lan_ports,
      pcie_expansion_slot: nas.pcie_expansion_slot,
      power_sleep_w: nas.power_sleep_w,
      power_idle_w: nas.power_idle_w,
      power_load_w: nas.power_load_w,
      power_psu_w: nas.power_psu_w,
      power_confidence: nas.power_confidence,
      noise_idle_dba: nas.noise_idle_dba,
      noise_load_dba: nas.noise_load_dba,
      msrp_usd: nas.msrp_usd,
      msrp_eur: nas.msrp_eur,
      msrp_jpy: nas.msrp_jpy,
      official_product_url: nas.official_product_url,
      confidence: nas.confidence,
      source_urls: nas.source_urls,
      verified_date: nas.verified_date,
      notes: nas.notes,
    };
  });

  const cleanHdds: OpenDataHddRow[] = options.bundle.ref_hdds.map(sanitizeHddForOpenData);
  const cpuProfiles = options.bundle.cpu_profiles;
  const m2Slots = options.bundle.nas_m2_slots;
  const driveLockHistory = options.bundle.policy_timeline;

  // Hard runtime guard against commercial/affiliate data leakage
  assertZeroCommercialFields(models, "models");
  assertZeroCommercialFields(cpuProfiles, "cpu-profiles");
  assertZeroCommercialFields(m2Slots, "m2-slots");
  assertZeroCommercialFields(driveLockHistory, "drive-lock-history");
  assertZeroCommercialFields(cleanHdds, "hdd-cmr-smr");

  const files: OpenDataFileEntry[] = [];
  const writtenFiles: string[] = [];

  const writeDatasetFile = (
    filename: string,
    format: "json" | "csv",
    description: string,
    content: string,
    recordCount: number,
    jsonSchema?: Readonly<Record<string, unknown>>,
  ): void => {
    const filePath = join(outDir, filename);
    writeFileSync(filePath, content, "utf8");
    writtenFiles.push(filePath);
    files.push({
      filename,
      format,
      description,
      record_count: recordCount,
      bytes: Buffer.byteLength(content, "utf8"),
      sha256: sha256OfUtf8(content),
      ...(jsonSchema !== undefined ? { json_schema: jsonSchema } : {}),
    });
  };

  writeDatasetFile(
    "models.json",
    "json",
    "Full NAS hardware specs including physical RAM slots, unofficial RAM ceilings, drive lock policies, and measured power.",
    `${JSON.stringify(models, null, 2)}\n`,
    models.length,
    {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "array",
      items: {
        type: "object",
        required: [
          "id",
          "brand_id",
          "model_name",
          "cpu_id",
          "bays_35_sata",
          "sata_drive_lock_policy",
          "m2_drive_lock_policy",
          "ram_slots_total",
          "ram_official_max_gb",
          "confidence",
          "source_urls",
          "verified_date",
        ],
      },
    },
  );

  writeDatasetFile(
    "models.csv",
    "csv",
    "Tabular CSV mirror of open-nas-specs models.json for spreadsheet and Python/R analysis.",
    buildModelsCsv(models),
    models.length,
  );

  writeDatasetFile(
    "cpu-profiles.json",
    "json",
    "NAS CPU hardware transcoding matrix covering iGPU, 4K HDR tone mapping, AV1, and Immich acceleration.",
    `${JSON.stringify(cpuProfiles, null, 2)}\n`,
    cpuProfiles.length,
    {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "array",
      items: {
        type: "object",
        required: [
          "id",
          "name",
          "vendor",
          "has_igpu",
          "est_4k_streams",
          "hdr_tone_mapping_tier",
          "immich_accel",
          "source_url",
          "verified_date",
        ],
      },
    },
  );

  writeDatasetFile(
    "m2-slots.json",
    "json",
    "Per-slot M.2 NVMe PCIe generation, lane count, effective bandwidth ceiling, and pool eligibility.",
    `${JSON.stringify(m2Slots, null, 2)}\n`,
    m2Slots.length,
    {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "array",
      items: {
        type: "object",
        required: [
          "id",
          "nas_id",
          "slot_index",
          "interface_type",
          "effective_max_mbps",
          "allowed_usage",
          "source_url",
          "verified_date",
        ],
      },
    },
  );

  writeDatasetFile(
    "drive-lock-history.json",
    "json",
    "Chronological vendor drive-lock policy timeline including Synology 2025 lock and DSM 7.3 SATA reversal.",
    `${JSON.stringify(driveLockHistory, null, 2)}\n`,
    driveLockHistory.length,
    {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "array",
      items: {
        type: "object",
        required: [
          "id",
          "brand_id",
          "event_date",
          "policy_area",
          "severity",
          "title_en",
          "summary_en",
          "source_url",
          "verified_date",
        ],
      },
    },
  );

  writeDatasetFile(
    "hdd-cmr-smr.json",
    "json",
    "Model-suffix accurate CMR vs SMR NAS drive safety index with TLER/ERC flags and CMR replacements (zero commercial tracking).",
    `${JSON.stringify(cleanHdds, null, 2)}\n`,
    cleanHdds.length,
    {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "array",
      items: {
        type: "object",
        required: [
          "id",
          "brand",
          "series",
          "model_code",
          "capacity_tb",
          "recording_tech",
          "raid_safe",
          "source_url",
          "verified_date",
        ],
      },
    },
  );

  const nasConfidenceBreakdown: Record<ConfidenceTier, number> = {
    official: 0,
    teardown_verified: 0,
    community_consensus: 0,
    unverified: 0,
  };
  let latestVerifiedDate: string | null = null;

  for (const nas of options.bundle.nas_models) {
    nasConfidenceBreakdown[nas.confidence] += 1;
    if (latestVerifiedDate === null || nas.verified_date > latestVerifiedDate) {
      latestVerifiedDate = nas.verified_date;
    }
  }

  const hddsCmr = cleanHdds.filter((h) => h.recording_tech === "CMR").length;
  const hddsSmr = cleanHdds.filter((h) => h.recording_tech === "SMR").length;

  const manifest: OpenDataManifest = {
    dataset_name: "open-nas-specs",
    schema_version: 1,
    generated_at: generatedAt,
    site_url: siteUrl,
    commercial_tracking_free: true,
    licenses: {
      code: licenseCode,
      data: licenseData,
    },
    verification_stats: {
      brands: options.bundle.brands.length,
      nas_models: models.length,
      cpu_profiles: cpuProfiles.length,
      nas_m2_slots: m2Slots.length,
      policy_timeline: driveLockHistory.length,
      hdds_total: cleanHdds.length,
      hdds_cmr: hddsCmr,
      hdds_smr: hddsSmr,
      nas_confidence_breakdown: nasConfidenceBreakdown,
      latest_verified_date: latestVerifiedDate,
    },
    files,
  };

  assertZeroCommercialFields(manifest, "manifest");

  const manifestPath = join(outDir, "manifest.json");
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  writtenFiles.push(manifestPath);

  return {
    outDir,
    manifest,
    writtenFiles,
  };
}
