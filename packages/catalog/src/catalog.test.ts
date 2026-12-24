import { describe, expect, it } from "vitest";
import {
  buildHreflangLinks,
  convertCurrency,
  CpuProfileSchema,
  createMessageFormatter,
  createMissingValue,
  createPresentValue,
  createProvenanceFieldSchema,
  ELECTRICITY_PRESETS,
  formatCurrency,
  formatElectricityRate,
  formatIcuMessage,
  getConfidenceMeta,
  getConfidenceRank,
  isStaleVerification,
  localizePath,
  NasM2SlotSchema,
  NasModelSchema,
  RefHddSchema,
  RetailersConfigSchema,
  stripLocalePrefix,
  SUPPORTED_LOCALES,
  validateCatalogIntegrity,
} from "./index.js";
import { z } from "zod";

function makeBaseNas() {
  return {
    id: "synology-ds925-plus",
    brand_id: "synology",
    model_name: "DS925+",
    full_name: "Synology DiskStation DS925+",
    series: "Plus Series",
    device_class: "nas" as const,
    form_factor: "desktop" as const,
    status: "current" as const,
    release_year: 2025,
    predecessor_id: null,
    cpu_id: "amd-ryzen-v1500b",
    os_name: "DSM 7.3",
    supports_third_party_os: false,
    bays_35_sata: 4,
    bays_25_dedicated: 0,
    max_bays_with_expansion: 9,
    expansion_port_protocol: "usbc_proprietary_dx525" as const,
    expansion_unit_models: ["DX525"],
    sata_drive_lock_policy: "open" as const,
    m2_drive_lock_policy: "hcl_required_pool" as const,
    drive_lock_min_os_ver: "DSM 7.3+",
    drive_lock_script_workaround: true,
    drive_lock_script_url: "https://github.com/007revad/Synology_enable_M2_volume",
    drive_lock_notes: "SATA opened in DSM 7.3; M.2 remains HCL-locked.",
    ram_stock_gb: 4,
    ram_type: "DDR4_ECC" as const,
    ram_form_factor: "SO-DIMM" as const,
    ram_slots_total: 2,
    ram_soldered_gb: 0,
    ram_official_max_gb: 32,
    ram_community_max_gb: 64,
    ram_ecc_supported: true,
    ram_confidence: "community_consensus" as const,
    ram_notes: "2x32GB ECC verified by community.",
    lan_ports: [{ speed_gbps: 2.5 as const, count: 2, connector: "rj45" as const }],
    max_native_lan_gbps: 2.5,
    pcie_expansion_slot: "none" as const,
    pcie_expansion_notes: null,
    usb_ports_summary: "2x USB 3.2 Gen 1",
    hdmi_port: null,
    power_sleep_w: 11.8,
    power_idle_w: 25.4,
    power_load_w: 37.9,
    power_psu_w: 100,
    power_confidence: "official" as const,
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
    confidence: "official" as const,
    source_urls: ["https://www.synology.cn/zh-cn/products/DS925+"],
    verified_date: "2026-12-24",
    notes: null,
  };
}

function makeBaseHdd() {
  return {
    id: "wd-red-plus-8tb-wd80efpx",
    brand: "Western Digital",
    series: "WD Red Plus",
    model_code: "WD80EFPX",
    capacity_tb: 8,
    form_factor: "3.5_sata" as const,
    recording_tech: "CMR" as const,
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
    confidence: "official" as const,
    source_url: "https://www.westerndigital.com/products/internal-drives/wd-red-plus-sata-3-5-hdd",
    verified_date: "2026-12-24",
    notes: null,
  };
}

describe("@homenas/catalog schema hard business rules", () => {
  it("rejects SMR HDDs marked raid_safe=true", () => {
    const smrSafe = RefHddSchema.safeParse({
      ...makeBaseHdd(),
      id: "seagate-barracuda-4tb-bad",
      brand: "Seagate",
      series: "BarraCuda",
      model_code: "ST4000DM004",
      capacity_tb: 4,
      recording_tech: "SMR",
      raid_safe: true,
    });
    expect(smrSafe.success).toBe(false);
  });

  it("blocks WD Red EFAX 2/3/4/6TB from being labeled CMR or raid_safe=true while allowing 8TB WD80EFAX CMR", () => {
    for (const [tb, code] of [
      [2, "WD20EFAX"],
      [3, "WD30EFAX"],
      [4, "WD40EFAX"],
      [6, "WD60EFAX"],
    ] as const) {
      const badCmr = RefHddSchema.safeParse({
        ...makeBaseHdd(),
        id: `wd-red-${String(tb)}tb-efax`,
        series: "WD Red",
        model_code: code,
        capacity_tb: tb,
        recording_tech: "CMR",
        raid_safe: true,
      });
      expect(badCmr.success).toBe(false);

      const goodSmr = RefHddSchema.safeParse({
        ...makeBaseHdd(),
        id: `wd-red-${String(tb)}tb-efax`,
        series: "WD Red",
        model_code: code,
        capacity_tb: tb,
        recording_tech: "SMR",
        raid_safe: false,
      });
      expect(goodSmr.success).toBe(true);
    }

    const wd80efax = RefHddSchema.safeParse({
      ...makeBaseHdd(),
      id: "wd-red-8tb-wd80efax",
      series: "WD Red",
      model_code: "WD80EFAX",
      capacity_tb: 8,
      recording_tech: "CMR",
      raid_safe: true,
    });
    expect(wd80efax.success).toBe(true);
  });

  it("enforces drive_lock_min_os_ver whenever SATA or M.2 policy is restricted", () => {
    const validDs925 = NasModelSchema.safeParse(makeBaseNas());
    expect(validDs925.success).toBe(true);

    const missingVerM2 = NasModelSchema.safeParse({
      ...makeBaseNas(),
      drive_lock_min_os_ver: null,
    });
    expect(missingVerM2.success).toBe(false);

    const missingVerSata = NasModelSchema.safeParse({
      ...makeBaseNas(),
      sata_drive_lock_policy: "vendor_locked",
      m2_drive_lock_policy: "open",
      drive_lock_min_os_ver: "   ",
    });
    expect(missingVerSata.success).toBe(false);

    const fullyOpen = NasModelSchema.safeParse({
      ...makeBaseNas(),
      sata_drive_lock_policy: "open",
      m2_drive_lock_policy: "open",
      drive_lock_min_os_ver: null,
    });
    expect(fullyOpen.success).toBe(true);
  });

  it("rejects ram_community_max_gb < ram_official_max_gb and invalid power curves", () => {
    const badRam = NasModelSchema.safeParse({
      ...makeBaseNas(),
      ram_official_max_gb: 32,
      ram_community_max_gb: 16,
    });
    expect(badRam.success).toBe(false);

    const badPower = NasModelSchema.safeParse({
      ...makeBaseNas(),
      power_sleep_w: 30,
      power_idle_w: 25,
    });
    expect(badPower.success).toBe(false);
  });

  it("validates asymmetric dual M.2 slots and rejects impossible PCIe lane throughput", () => {
    const slot1 = NasM2SlotSchema.safeParse({
      id: "ugreen-dxp4800-plus-m2-1",
      nas_id: "ugreen-dxp4800-plus",
      slot_index: 1,
      form_factors: ["2280"],
      interface_type: "nvme_pcie",
      pcie_gen: 4,
      pcie_lanes: 4,
      effective_max_mbps: 7000,
      allowed_usage: "open_pool",
      heatsink_clearance_mm: 2.5,
      confidence: "teardown_verified",
      source_url: "https://nas.ugreen.com/products/ugreen-nasync-dxp4800-plus-nas-storage",
      verified_date: "2026-12-24",
      notes: null,
    });
    const slot2 = NasM2SlotSchema.safeParse({
      id: "ugreen-dxp4800-plus-m2-2",
      nas_id: "ugreen-dxp4800-plus",
      slot_index: 2,
      form_factors: ["2280"],
      interface_type: "nvme_pcie",
      pcie_gen: 3,
      pcie_lanes: 2,
      effective_max_mbps: 1700,
      allowed_usage: "open_pool",
      heatsink_clearance_mm: 2.5,
      confidence: "teardown_verified",
      source_url: "https://nas.ugreen.com/products/ugreen-nasync-dxp4800-plus-nas-storage",
      verified_date: "2026-12-24",
      notes: null,
    });
    expect(slot1.success).toBe(true);
    expect(slot2.success).toBe(true);

    const impossibleGen3x1 = NasM2SlotSchema.safeParse({
      id: "bad-slot",
      nas_id: "qnap-ts-464",
      slot_index: 1,
      form_factors: ["2280"],
      interface_type: "nvme_pcie",
      pcie_gen: 3,
      pcie_lanes: 1,
      effective_max_mbps: 3500,
      allowed_usage: "open_pool",
      heatsink_clearance_mm: null,
      confidence: "official",
      source_url: "https://www.qnap.com/en/product/ts-464/specs/hardware",
      verified_date: "2026-12-24",
      notes: null,
    });
    expect(impossibleGen3x1.success).toBe(false);
  });

  it("blocks headless CPUs (has_igpu=false) from claiming hardware 4K transcoding", () => {
    const badCpu = CpuProfileSchema.safeParse({
      id: "amd-ryzen-r1600",
      name: "AMD Ryzen R1600",
      vendor: "AMD",
      architecture: "x86_64",
      cores: 2,
      threads: 4,
      base_clock_ghz: 2.6,
      boost_clock_ghz: 3.1,
      tdp_w: 15,
      has_igpu: false,
      igpu_name: null,
      codec_h264: false,
      codec_hevc_10bit: false,
      codec_av1_decode: false,
      codec_av1_encode: false,
      hdr_tone_mapping_tier: "quicksync_hdr",
      est_4k_streams: 2,
      immich_accel: "cpu_only",
      ecc_supported: true,
      passmark_score: 3250,
      confidence: "official",
      source_url: "https://www.amd.com/en/products/embedded/ryzen/ryzen-r1000-series.html",
      verified_date: "2026-12-24",
      notes: null,
    });
    expect(badCpu.success).toBe(false);
  });

  it("prohibits Rakuten affiliate templates in JP region", () => {
    const invalidRetailers = RetailersConfigSchema.safeParse({
      schema_version: 1,
      retailers: [
        {
          id: "rakuten-jp",
          name: "Rakuten Ichiba",
          tier: "regional_retailer",
          network: "direct",
          program_id: null,
          regions: ["JP"],
          brand_ids: [],
          part_categories: ["nas"],
          commission_range_pct: "2%",
          cookie_days: 1,
          priority: 20,
          domains: ["www.rakuten.co.jp"],
          search_url_template: "https://search.rakuten.co.jp/search/mall/{query}",
          affiliate_param_name: null,
          affiliate_tag_env_var: null,
          notes: null,
        },
      ],
    });
    expect(invalidRetailers.success).toBe(false);
  });

  it("detects cross-table foreign key violations via validateCatalogIntegrity", () => {
    const check = validateCatalogIntegrity({
      brands: [],
      cpu_profiles: [],
      nas_models: [NasModelSchema.parse(makeBaseNas())],
      nas_m2_slots: [],
      compatibility_reports: [],
      ref_hdds: [],
      ref_ram_modules: [],
      ref_ups_tiers: [],
      calc_presets: [],
      policy_timeline: [],
    });
    expect(check.ok).toBe(false);
    expect(check.errors.some((e) => e.includes("unknown brand_id 'synology'"))).toBe(true);
    expect(check.errors.some((e) => e.includes("unknown cpu_id 'amd-ryzen-v1500b'"))).toBe(true);
  });
});

describe("@homenas/catalog provenance, currency, and 6-locale ICU i18n", () => {
  it("validates missing-value tri-state, confidence ranks, and staleness", () => {
    const numericFieldSchema = createProvenanceFieldSchema(z.number());

    const present = numericFieldSchema.parse(
      createPresentValue(25.4, "teardown_verified", "https://example.com/power", "2026-12-20"),
    );
    expect(present.status).toBe("present");

    const undisclosed = numericFieldSchema.parse(createMissingValue("undisclosed", "Not listed in datasheet"));
    expect(undisclosed.status).toBe("missing");

    const notApplicable = numericFieldSchema.parse(createMissingValue("not_applicable"));
    expect(notApplicable.status).toBe("missing");

    const invalidConflict = numericFieldSchema.safeParse(
      createMissingValue("conflicting", "Only one source", ["https://a.example.com"]),
    );
    expect(invalidConflict.success).toBe(false);

    const validConflict = numericFieldSchema.safeParse(
      createMissingValue("conflicting", "Two sources disagree", ["https://a.example.com", "https://b.example.com"]),
    );
    expect(validConflict.success).toBe(true);

    expect(getConfidenceRank("official")).toBeGreaterThan(getConfidenceRank("teardown_verified"));
    expect(getConfidenceMeta("community_consensus").tone).toBe("amber");

    const refDate = new Date("2026-12-24T00:00:00Z");
    expect(isStaleVerification("2026-12-01", 30, refDate)).toBe(false);
    expect(isStaleVerification("2026-08-01", 90, refDate)).toBe(true);
  });

  it("provides accurate regional electricity presets and multi-currency formatting", () => {
    expect(ELECTRICITY_PRESETS.US.ratePerKwh).toBe(0.17);
    expect(ELECTRICITY_PRESETS.DE.ratePerKwh).toBe(0.38);
    expect(ELECTRICITY_PRESETS.EU.ratePerKwh).toBe(0.26);
    expect(ELECTRICITY_PRESETS.JP.ratePerKwh).toBe(35);

    expect(formatElectricityRate(0.17, "USD", "en-US")).toBe("$0.17/kWh");
    expect(formatElectricityRate(0.38, "EUR", "de-DE")).toContain("0,38");
    expect(formatElectricityRate(35, "JPY", "ja-JP")).toContain("35");

    expect(formatCurrency(699, "USD", { locale: "en-US", maximumFractionDigits: 0 })).toBe("$699");
    expect(formatCurrency(119880, "JPY", { locale: "ja-JP" })).toContain("119,880");
    expect(convertCurrency(100, "USD", "EUR")).toBeCloseTo(92, 4);
  });

  it("formats ICU messages across all 6 locales and builds symmetric hreflang links", () => {
    expect(SUPPORTED_LOCALES).toEqual(["en", "de", "ja", "fr", "es", "zh"]);

    const enPlural = "{count, plural, =0 {No 4K streams} one {1 4K stream} other {# 4K streams}}";
    expect(formatIcuMessage(enPlural, "en", { count: 0 })).toBe("No 4K streams");
    expect(formatIcuMessage(enPlural, "en", { count: 1 })).toBe("1 4K stream");
    expect(formatIcuMessage(enPlural, "en", { count: 4 })).toBe("4 4K streams");

    expect(formatIcuMessage("{model}: {rate} pro kWh", "de", { model: "DS925+", rate: "0,38 €" })).toBe(
      "DS925+: 0,38 € pro kWh",
    );
    expect(formatIcuMessage("{model}の最大4Kストリーム: {count}本", "ja", { model: "DXP4800 Plus", count: 8 })).toBe(
      "DXP4800 Plusの最大4Kストリーム: 8本",
    );
    expect(formatIcuMessage("{count} baies SATA", "fr", { count: 4 })).toBe("4 baies SATA");
    expect(formatIcuMessage("{count} bahías SATA", "es", { count: 4 })).toBe("4 bahías SATA");
    expect(formatIcuMessage("{model} 社区实测最高 {gb} GB 内存", "zh", { model: "DS423+", gb: 18 })).toBe(
      "DS423+ 社区实测最高 18 GB 内存",
    );

    const tDe = createMessageFormatter({ title: "NAS Vergleich" }, "de", {
      title: "NAS Comparison",
      fallbackOnly: "Open Data",
    });
    expect(tDe("title")).toBe("NAS Vergleich");
    expect(tDe("fallbackOnly")).toBe("Open Data");
    expect(tDe("missing.key")).toBe("missing.key");

    expect(localizePath("/nas/synology-ds925-plus", "en")).toBe("/nas/synology-ds925-plus");
    expect(localizePath("/nas/synology-ds925-plus", "de")).toBe("/de/nas/synology-ds925-plus");
    expect(localizePath("/", "ja")).toBe("/ja");
    expect(stripLocalePrefix("/ja/nas/synology-ds925-plus")).toEqual({
      locale: "ja",
      path: "/nas/synology-ds925-plus",
    });
    expect(stripLocalePrefix("/nas/synology-ds925-plus")).toEqual({
      locale: "en",
      path: "/nas/synology-ds925-plus",
    });

    const hreflangs = buildHreflangLinks("/de/nas/synology-ds925-plus", "https://homenaswiki.com/");
    expect(hreflangs).toHaveLength(7);
    expect(hreflangs.find((h) => h.hreflang === "en")?.href).toBe("https://homenaswiki.com/nas/synology-ds925-plus");
    expect(hreflangs.find((h) => h.hreflang === "de")?.href).toBe("https://homenaswiki.com/de/nas/synology-ds925-plus");
    expect(hreflangs.find((h) => h.hreflang === "ja")?.href).toBe("https://homenaswiki.com/ja/nas/synology-ds925-plus");
    expect(hreflangs.find((h) => h.hreflang === "x-default")?.href).toBe(
      "https://homenaswiki.com/nas/synology-ds925-plus",
    );
  });
});
