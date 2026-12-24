import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  BrandSchema,
  CalcPresetSchema,
  CompatibilityReportSchema,
  CpuProfileSchema,
  NasM2SlotSchema,
  NasModelSchema,
  PolicyTimelineEventSchema,
  RefHddSchema,
  RefRamModuleSchema,
  RefUpsTierSchema,
} from "@homenas/catalog";
import { describe, expect, it } from "vitest";
import {
  backupCatalogDatabase,
  CatalogRepository,
  createTimestampedBackupPath,
  migrateDatabase,
  openCatalogDatabase,
  REQUIRED_TABLES,
  SCHEMA_VERSION,
  updateNasImageUrl,
  verifyDatabaseIntegrity,
  type CatalogIngestPayload,
} from "./index.js";
import { SCHEMA_V1_SQL } from "./migrations/v001-initial.js";

function makeSamplePayload(): CatalogIngestPayload {
  const brand = BrandSchema.parse({
    id: "synology",
    name: "Synology",
    country_code: "TW",
    default_os: "DSM",
    scrape_tier: "tier1_api",
    official_url: "https://www.synology.com",
    compat_api_url: "https://www.synology.cn/sitemap.xml",
    affiliate_program: "retailer_only",
    notes: null,
    verified_date: "2026-12-24",
  });

  const cpu = CpuProfileSchema.parse({
    id: "amd-ryzen-v1500b",
    name: "AMD Ryzen Embedded V1500B",
    vendor: "AMD",
    architecture: "x86_64 (Zen)",
    cores: 4,
    threads: 8,
    base_clock_ghz: 2.2,
    boost_clock_ghz: 2.2,
    tdp_w: 16,
    has_igpu: false,
    igpu_name: null,
    codec_h264: false,
    codec_hevc_10bit: false,
    codec_av1_decode: false,
    codec_av1_encode: false,
    hdr_tone_mapping_tier: "none",
    est_4k_streams: 0,
    immich_accel: "cpu_only",
    ecc_supported: true,
    passmark_score: 4380,
    confidence: "official",
    source_url: "https://www.amd.com/en/products/embedded/ryzen/ryzen-v1000-series.html",
    verified_date: "2026-12-24",
    notes: null,
  });

  const nas = NasModelSchema.parse({
    id: "synology-ds925-plus",
    brand_id: "synology",
    model_name: "DS925+",
    full_name: "Synology DiskStation DS925+",
    series: "Plus Series",
    device_class: "nas",
    form_factor: "desktop",
    status: "current",
    release_year: 2025,
    predecessor_id: null,
    cpu_id: "amd-ryzen-v1500b",
    os_name: "DSM 7.3",
    supports_third_party_os: false,
    bays_35_sata: 4,
    bays_25_dedicated: 0,
    max_bays_with_expansion: 9,
    expansion_port_protocol: "usbc_proprietary_dx525",
    expansion_unit_models: ["DX525"],
    sata_drive_lock_policy: "open",
    m2_drive_lock_policy: "hcl_required_pool",
    drive_lock_min_os_ver: "DSM 7.3+",
    drive_lock_script_workaround: true,
    drive_lock_script_url: "https://github.com/007revad/Synology_enable_M2_volume",
    drive_lock_notes: "SATA opened in DSM 7.3; M.2 stays HCL locked.",
    ram_stock_gb: 4,
    ram_type: "DDR4_ECC",
    ram_form_factor: "SO-DIMM",
    ram_slots_total: 2,
    ram_soldered_gb: 0,
    ram_official_max_gb: 32,
    ram_community_max_gb: 64,
    ram_ecc_supported: true,
    ram_confidence: "community_consensus",
    ram_notes: null,
    lan_ports: [{ speed_gbps: 2.5, count: 2, connector: "rj45" }],
    max_native_lan_gbps: 2.5,
    pcie_expansion_slot: "none",
    pcie_expansion_notes: null,
    usb_ports_summary: "2x USB 3.2 Gen 1",
    hdmi_port: null,
    power_sleep_w: 11.8,
    power_idle_w: 25.4,
    power_load_w: 37.9,
    power_psu_w: 100,
    power_confidence: "official",
    power_missing_reason: null,
    noise_idle_dba: 20.5,
    noise_load_dba: 24.0,
    noise_missing_reason: null,
    dimensions_mm: { width: 199, height: 166, depth: 223 },
    weight_kg: 2.26,
    msrp_usd: 639,
    msrp_eur: 679,
    msrp_jpy: 102800,
    official_product_url: "https://www.synology.cn/zh-cn/products/DS925+",
    image_url: null,
    confidence: "official",
    source_urls: ["https://www.synology.cn/zh-cn/products/DS925+"],
    verified_date: "2026-12-24",
    notes: null,
  });

  const m2Slot = NasM2SlotSchema.parse({
    id: "synology-ds925-plus-m2-1",
    nas_id: "synology-ds925-plus",
    slot_index: 1,
    form_factors: ["2280"],
    interface_type: "nvme_pcie",
    pcie_gen: 3,
    pcie_lanes: 2,
    effective_max_mbps: 1300,
    allowed_usage: "hcl_pool",
    heatsink_clearance_mm: 3.0,
    confidence: "official",
    source_url: "https://www.synology.cn/zh-cn/products/DS925+",
    verified_date: "2026-12-24",
    notes: null,
  });

  const cmrHdd = RefHddSchema.parse({
    id: "wd-red-plus-8tb-wd80efpx",
    brand: "Western Digital",
    series: "WD Red Plus",
    model_code: "WD80EFPX",
    capacity_tb: 8,
    form_factor: "3.5_sata",
    recording_tech: "CMR",
    rpm: 5640,
    cache_mb: 256,
    has_tler_erc: true,
    raid_safe: true,
    workload_rating_tb_yr: 180,
    warranty_years: 3,
    power_idle_w: 3.4,
    power_load_w: 5.3,
    noise_idle_dba: 24,
    noise_seek_dba: 28,
    msrp_usd: 179,
    msrp_eur: 195,
    msrp_jpy: 31800,
    recommended_cmr_replacement_id: null,
    affiliate_brand_key: "wd_cj",
    official_url: "https://www.westerndigital.com/products/internal-drives/wd-red-plus-sata-3-5-hdd",
    confidence: "official",
    source_url: "https://www.westerndigital.com/products/internal-drives/wd-red-plus-sata-3-5-hdd",
    verified_date: "2026-12-24",
    notes: null,
  });

  const smrHdd = RefHddSchema.parse({
    id: "wd-red-6tb-wd60efax",
    brand: "Western Digital",
    series: "WD Red",
    model_code: "WD60EFAX",
    capacity_tb: 6,
    form_factor: "3.5_sata",
    recording_tech: "SMR",
    rpm: 5400,
    cache_mb: 256,
    has_tler_erc: true,
    raid_safe: false,
    workload_rating_tb_yr: 180,
    warranty_years: 3,
    power_idle_w: 3.1,
    power_load_w: 4.8,
    noise_idle_dba: 23,
    noise_seek_dba: 27,
    msrp_usd: 135,
    msrp_eur: 145,
    msrp_jpy: 22800,
    recommended_cmr_replacement_id: "wd-red-plus-8tb-wd80efpx",
    affiliate_brand_key: null,
    official_url: "https://www.westerndigital.com/products/internal-drives/wd-red-sata-hdd",
    confidence: "official",
    source_url: "https://www.westerndigital.com/products/internal-drives/wd-red-sata-hdd",
    verified_date: "2026-12-24",
    notes: null,
  });

  const ram = RefRamModuleSchema.parse({
    id: "kingston-16gb-ddr4-2666-ecc-sodimm",
    brand: "Kingston",
    part_number: "KSM26SED8/16HD",
    capacity_gb: 16,
    ddr_gen: "DDR4",
    speed_mts: 2666,
    ecc: true,
    form_factor: "SO-DIMM",
    voltage_v: 1.2,
    is_vendor_original: false,
    msrp_usd: 65,
    msrp_eur: 69,
    msrp_jpy: 10500,
    confidence: "community_consensus",
    source_url: "https://www.kingston.com/en/memory/server-premier",
    verified_date: "2026-12-24",
    notes: null,
  });

  const ups = RefUpsTierSchema.parse({
    id: "ups-tier-850va",
    tier_label: "850VA Pure Sine",
    representative_model: "CyberPower CP850PFCLCD",
    brand: "CyberPower",
    va_rating: 850,
    watt_rating: 510,
    battery_wh: 108,
    usable_efficiency: 0.78,
    waveform: "pure_sine",
    has_usb_hid_nut: true,
    msrp_usd: 149,
    msrp_eur: 165,
    msrp_jpy: 25800,
    confidence: "official",
    source_url: "https://www.cyberpowersystems.com/product/ups/pfc-sinewave/cp850pfclcd/",
    verified_date: "2026-12-24",
    notes: null,
  });

  const compat = CompatibilityReportSchema.parse({
    id: "compat-ds925-wd80efpx",
    nas_id: "synology-ds925-plus",
    part_category: "hdd",
    part_ref_id: "wd-red-plus-8tb-wd80efpx",
    part_label: "WD Red Plus 8TB (WD80EFPX)",
    official_status: "supported",
    community_status: "verified_working",
    min_os_ver: "DSM 7.3+",
    confidence: "official",
    source_url: "https://www.synology.com/en-global/releaseNote/DSM",
    verified_date: "2026-12-24",
    notes: null,
  });

  const preset = CalcPresetSchema.parse({
    id: "ds925-baseline-de",
    title_en: "DS925+ Baseline Germany",
    description_en: "Test preset",
    region: "DE",
    scenario_a: {
      nas_id: "synology-ds925-plus",
      hdd_id: "wd-red-plus-8tb-wd80efpx",
      drive_count: 4,
      raid_mode: "shr1",
      filesystem: "btrfs",
      ram_id: "kingston-16gb-ddr4-2666-ecc-sodimm",
      ram_qty: 1,
      nvme_count: 0,
      nvme_unit_usd: 0,
      ups_id: "ups-tier-850va",
    },
    scenario_b: {
      nas_id: "synology-ds925-plus",
      hdd_id: "wd-red-plus-8tb-wd80efpx",
      drive_count: 4,
      raid_mode: "shr1",
      filesystem: "btrfs",
      ram_id: null,
      ram_qty: 0,
      nvme_count: 0,
      nvme_unit_usd: 0,
      ups_id: "ups-tier-850va",
    },
    electricity_rate_override: null,
    daily_active_hours: 4,
    daily_idle_hours: 14,
    daily_sleep_hours: 6,
    featured: true,
    verified_date: "2026-12-24",
  });

  const policy = PolicyTimelineEventSchema.parse({
    id: "synology-2025-10-dsm73",
    brand_id: "synology",
    event_date: "2025-10-08",
    os_version: "DSM 7.3",
    affected_models: ["DS925+"],
    policy_area: "sata_drive_lock",
    severity: "partial_reversal",
    title_en: "DSM 7.3 opens SATA bays",
    summary_en: "SATA bays reopened while M.2 remains HCL-locked.",
    source_url: "https://www.synology.com/en-global/releaseNote/DSM",
    confidence: "official",
    verified_date: "2026-12-24",
  });

  return {
    brands: [brand],
    cpu_profiles: [cpu],
    nas_models: [nas],
    nas_m2_slots: [m2Slot],
    compatibility_reports: [compat],
    ref_hdds: [smrHdd, cmrHdd],
    ref_ram_modules: [ram],
    ref_ups_tiers: [ups],
    calc_presets: [preset],
    policy_timeline: [policy],
  };
}

describe("@homenas/storage SQLite 10-table persistence & backup", () => {
  it("migrates all 10 catalog tables plus metadata/media/ingestion tables in memory", () => {
    const db = openCatalogDatabase(":memory:");
    try {
      migrateDatabase(db);
      verifyDatabaseIntegrity(db);

      const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all() as {
        readonly name: string;
      }[];
      const names = new Set(tables.map((t) => t.name));
      for (const required of REQUIRED_TABLES) {
        expect(names.has(required)).toBe(true);
      }
    } finally {
      db.close();
    }
  });

  it("rolls back entire transaction atomically on foreign key violation", () => {
    const db = openCatalogDatabase(":memory:");
    try {
      migrateDatabase(db);
      const repo = new CatalogRepository(db);
      const payload = makeSamplePayload();

      // Omit cpu_profiles while supplying brands + nas_models -> FK violation must rollback brands too!
      expect(() => {
        repo.ingestAtomic({
          brands: payload.brands ?? [],
          nas_models: payload.nas_models ?? [],
        });
      }).toThrow();

      const stats = repo.getStats();
      expect(stats.counts.brands).toBe(0);
      expect(stats.counts.nas_models).toBe(0);
    } finally {
      db.close();
    }
  });

  it("enforces SQLite CHECK constraint blocking SMR + raid_safe=1", () => {
    const db = openCatalogDatabase(":memory:");
    try {
      migrateDatabase(db);
      expect(() => {
        db.prepare(
          `INSERT INTO ref_hdds (
            id, brand, series, model_code, capacity_tb, form_factor, recording_tech, rpm,
            cache_mb, has_tler_erc, raid_safe, warranty_years, power_idle_w, power_load_w,
            msrp_usd, official_url, confidence, source_url, verified_date
          ) VALUES (
            'bad-smr', 'WD', 'WD Red', 'WD60EFAX', 6, '3.5_sata', 'SMR', 5400,
            256, 1, 1, 3, 3.1, 4.8, 135, 'https://example.com', 'official', 'https://example.com', '2026-12-24'
          )`,
        ).run();
      }).toThrow();
    } finally {
      db.close();
    }
  });

  it("supports idempotent repeated ingestion, SHA-256 media dedup, and full CatalogCoreBundle export", () => {
    const db = openCatalogDatabase(":memory:");
    try {
      migrateDatabase(db);
      const repo = new CatalogRepository(db);
      const payload = makeSamplePayload();

      repo.ingestAtomic(payload);
      repo.ingestAtomic(payload);

      const stats = repo.getStats();
      expect(stats.counts.brands).toBe(1);
      expect(stats.counts.cpu_profiles).toBe(1);
      expect(stats.counts.nas_models).toBe(1);
      expect(stats.counts.nas_m2_slots).toBe(1);
      expect(stats.counts.compatibility_reports).toBe(1);
      expect(stats.counts.ref_hdds).toBe(2);
      expect(stats.counts.ref_hdds_cmr).toBe(1);
      expect(stats.counts.ref_hdds_smr).toBe(1);
      expect(stats.counts.ref_ram_modules).toBe(1);
      expect(stats.counts.ref_ups_tiers).toBe(1);
      expect(stats.counts.calc_presets).toBe(1);
      expect(stats.counts.policy_timeline).toBe(1);

      const sha1 = repo.upsertMedia({
        entity_type: "nas_model",
        entity_id: "synology-ds925-plus",
        mime_type: "image/png",
        width: 800,
        height: 600,
        bytes: Buffer.from("fake-png-bytes"),
        source_url: "https://www.synology.cn/zh-cn/products/DS925+",
      });
      const sha2 = repo.upsertMedia({
        entity_type: "nas_model",
        entity_id: "synology-ds925-plus",
        mime_type: "image/png",
        width: 800,
        height: 600,
        bytes: Buffer.from("fake-png-bytes"),
        source_url: "https://www.synology.cn/zh-cn/products/DS925+",
      });
      expect(sha1).toBe(sha2);
      expect(repo.listMediaMetadata()).toHaveLength(1);

      const bundle = repo.exportCoreBundle("2026-12-24T00:00:00Z");
      expect(bundle.schema_version).toBe(1);
      expect(bundle.nas_models[0]?.id).toBe("synology-ds925-plus");
      expect(bundle.nas_m2_slots[0]?.effective_max_mbps).toBe(1300);
      expect(bundle.policy_timeline[0]?.os_version).toBe("DSM 7.3");
    } finally {
      db.close();
    }
  });

  it("performs verified online SQLite backup and refuses to overwrite active database", async () => {
    const tempDir = mkdtempSync(join(tmpdir(), "homenas-storage-test-"));
    const dbPath = join(tempDir, "homenas.db");
    const backupDir = join(tempDir, "backups");

    const db = openCatalogDatabase(dbPath);
    try {
      migrateDatabase(db);
      const repo = new CatalogRepository(db);
      repo.ingestAtomic(makeSamplePayload());

      await expect(backupCatalogDatabase(db, dbPath, dbPath)).rejects.toThrow("must not overwrite");

      const backupPath = createTimestampedBackupPath(backupDir, "homenas-test");
      const writtenPath = await backupCatalogDatabase(db, backupPath, dbPath);
      expect(writtenPath).toBe(backupPath);

      const restoredDb = openCatalogDatabase(writtenPath, { readonly: true, fileMustExist: true });
      try {
        verifyDatabaseIntegrity(restoredDb);
        const restoredRepo = new CatalogRepository(restoredDb);
        expect(restoredRepo.getStats().counts.nas_models).toBe(1);
      } finally {
        restoredDb.close();
      }
    } finally {
      db.close();
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("upgrades v1 database to v2 idempotently, supports SVG brand marks, shared SHA-256 links, and updateNasImageUrl", () => {
    const db = openCatalogDatabase(":memory:");
    try {
      // Simulate an existing v1 database with one media_assets row
      db.exec(SCHEMA_V1_SQL);
      db.pragma("application_id = 1213091406");
      db.pragma("user_version = 1");
      db.prepare(
        `INSERT INTO media_assets (
          sha256, entity_type, entity_id, mime_type, width, height, bytes, source_url, created_at
        ) VALUES (
          'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
          'nas_model', 'synology-ds925-plus', 'image/png', 800, 600, ?, 'https://www.synology.cn/img/old.png', '2026-12-20T00:00:00Z'
        )`,
      ).run(Buffer.from("legacy-v1-bytes"));

      // Run v2 migration twice to confirm idempotency
      migrateDatabase(db);
      migrateDatabase(db);

      const userVer = db.prepare("PRAGMA user_version").get() as { readonly user_version: number };
      expect(userVer.user_version).toBe(SCHEMA_VERSION);

      const repo = new CatalogRepository(db);
      repo.ingestAtomic(makeSamplePayload());

      // Legacy row backfilled into entity_media_links
      const backfilled = repo.getLinkedMedia("nas_model", "synology-ds925-plus");
      expect(backfilled?.sha256).toBe("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");

      // SVG brand_logo and PNG brand_icon supported in v2
      const svgBytes = Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="120" height="40" fill="#111"/></svg>',
      );
      const logoSha = repo.upsertMedia({
        entity_type: "brand_logo",
        entity_id: "synology",
        mime_type: "image/svg+xml",
        width: 120,
        height: 40,
        bytes: svgBytes,
        source_url: "https://www.synology.cn/img/logo.svg",
        page_url: "https://www.synology.cn/",
        alt: "Synology Logo",
      });
      const iconSha = repo.upsertMedia({
        entity_type: "brand_icon",
        entity_id: "synology",
        mime_type: "image/png",
        width: 180,
        height: 180,
        bytes: Buffer.from("icon-png-bytes"),
        source_url: "https://www.synology.cn/img/icon.png",
        alt: "Synology Icon",
      });
      expect(repo.getLinkedMedia("brand_logo", "synology")?.sha256).toBe(logoSha);
      expect(repo.getLinkedMedia("brand_logo", "synology")?.mime_type).toBe("image/svg+xml");
      expect(repo.getLinkedMedia("brand_icon", "synology")?.sha256).toBe(iconSha);

      // Two HDD SKUs sharing identical image bytes keep 1 BLOB + 2 distinct entity_media_links
      const sharedHddBytes = Buffer.from("shared-wd-red-image-bytes");
      const hddSha1 = repo.upsertMedia({
        entity_type: "ref_hdd",
        entity_id: "wd-red-plus-8tb-wd80efpx",
        mime_type: "image/png",
        width: 800,
        height: 800,
        bytes: sharedHddBytes,
        source_url: "https://www.westerndigital.com/img/wd-red-plus.png",
        alt: "WD Red Plus 8TB",
      });
      const hddSha2 = repo.upsertMedia({
        entity_type: "ref_hdd",
        entity_id: "wd-red-6tb-wd60efax",
        mime_type: "image/png",
        width: 800,
        height: 800,
        bytes: sharedHddBytes,
        source_url: "https://www.westerndigital.com/img/wd-red-6tb.png",
        alt: "WD Red 6TB",
      });
      expect(hddSha1).toBe(hddSha2);
      const linkedHdds = repo.listLinkedMedia("ref_hdd");
      expect(linkedHdds).toHaveLength(2);
      expect(linkedHdds.map((row) => row.alt).sort()).toEqual(["WD Red 6TB", "WD Red Plus 8TB"]);

      // Updating one NAS entity replaces its link to a newer image
      const newNasSha = repo.upsertMedia({
        entity_type: "nas_model",
        entity_id: "synology-ds925-plus",
        mime_type: "image/webp",
        width: 960,
        height: 720,
        bytes: Buffer.from("new-ds925-webp-bytes"),
        source_url: "https://www.synology.cn/img/ds925-new.webp",
        alt: "Synology DS925+",
      });
      expect(repo.getLinkedMedia("nas_model", "synology-ds925-plus")?.sha256).toBe(newNasSha);

      // updateNasImageUrl syncs sourceUrl into nas_models.image_url
      expect(updateNasImageUrl(db, "synology-ds925-plus", "https://www.synology.cn/img/ds925-new.webp")).toBe(true);
      expect(updateNasImageUrl(db, "nonexistent-nas", "https://example.com/x.png")).toBe(false);
      const bundle = repo.exportCoreBundle("2026-12-24T00:00:00Z");
      expect(bundle.nas_models[0]?.image_url).toBe("https://www.synology.cn/img/ds925-new.webp");
    } finally {
      db.close();
    }
  });
});
