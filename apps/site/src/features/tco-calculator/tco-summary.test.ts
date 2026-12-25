import {
  CpuProfileSchema,
  NasM2SlotSchema,
  NasModelSchema,
  RefHddSchema,
  type CpuProfile,
  type NasM2Slot,
  type NasModel,
  type RefHdd,
} from "@homenas/catalog";
import {
  calculateTcoPlan,
  compareTcoPlans,
  evaluateDriveLock,
  evaluateM2Slots,
  gradeTranscode,
  resolveFilesystemProfile,
} from "@homenas/nas-core";
import { describe, expect, it } from "vitest";
import {
  buildLocalizedPngLabels,
  checkBaysExceeded,
  resolveM2AuditMessage,
  resolveTcoHeadlineVerdict,
} from "./tco-summary";

const MOCK_DS925: NasModel = NasModelSchema.parse({
  id: "synology-ds925-plus",
  brand_id: "synology",
  model_name: "DS925+",
  full_name: "Synology DiskStation DS925+",
  series: "Plus",
  device_class: "nas",
  release_year: 2025,
  status: "current",
  form_factor: "desktop",
  bays_35_sata: 4,
  bays_25_dedicated: 0,
  max_bays_with_expansion: 9,
  expansion_port_protocol: "usbc_proprietary_dx525",
  expansion_unit_models: ["DX525"],
  cpu_id: "amd-ryzen-v1500b",
  ram_stock_gb: 4,
  ram_soldered_gb: 0,
  ram_official_max_gb: 32,
  ram_community_max_gb: 64,
  ram_slots_total: 2,
  ram_type: "DDR4_ECC",
  ram_form_factor: "SO-DIMM",
  ram_ecc_supported: true,
  ram_confidence: "community_consensus",
  ram_notes: null,
  lan_ports: [{ count: 2, speed_gbps: 2.5, connector: "rj45" }],
  max_native_lan_gbps: 2.5,
  pcie_expansion_slot: "none",
  pcie_expansion_notes: null,
  usb_ports_summary: "2x USB 3.2 Gen1",
  hdmi_port: null,
  sata_drive_lock_policy: "open",
  m2_drive_lock_policy: "hcl_required_pool",
  drive_lock_min_os_ver: "DSM 7.3+",
  drive_lock_script_workaround: true,
  drive_lock_script_url: "https://github.com/007revad/Synology_enable_M2_volume",
  drive_lock_notes: null,
  os_name: "DSM",
  supports_third_party_os: false,
  power_sleep_w: 11.4,
  power_idle_w: 22.1,
  power_load_w: 38.0,
  power_psu_w: 100,
  power_confidence: "official",
  power_missing_reason: null,
  noise_idle_dba: 20.5,
  noise_load_dba: null,
  noise_missing_reason: null,
  weight_kg: 2.26,
  dimensions_mm: { width: 166, height: 199, depth: 223 },
  msrp_usd: 639.99,
  msrp_eur: 669,
  msrp_jpy: 108000,
  predecessor_id: "synology-ds923-plus",
  official_product_url: "https://www.synology.com",
  image_url: null,
  confidence: "official",
  verified_date: "2026-03-01",
  source_urls: ["https://www.synology.com"],
  notes: null,
});

const MOCK_DXP4800_PLUS: NasModel = {
  ...MOCK_DS925,
  id: "ugreen-dxp4800-plus",
  brand_id: "ugreen",
  model_name: "DXP4800 Plus",
  full_name: "UGREEN NASync DXP4800 Plus",
  cpu_id: "intel-pentium-gold-8505",
  sata_drive_lock_policy: "open",
  m2_drive_lock_policy: "open",
  drive_lock_min_os_ver: null,
  drive_lock_script_workaround: false,
  drive_lock_script_url: null,
  os_name: "UGOS Pro",
  supports_third_party_os: true,
  msrp_usd: 699.99,
  msrp_eur: 699,
  msrp_jpy: 99880,
};

const MOCK_HDD_CMR: RefHdd = RefHddSchema.parse({
  id: "wd-red-plus-8tb-wd80efpx",
  brand: "Western Digital",
  series: "WD Red Plus",
  model_code: "WD80EFPX",
  capacity_tb: 8,
  form_factor: "3.5_sata",
  recording_tech: "CMR",
  raid_safe: true,
  rpm: 5640,
  cache_mb: 256,
  has_tler_erc: true,
  power_idle_w: 3.4,
  power_load_w: 5.3,
  noise_idle_dba: 24,
  noise_seek_dba: 28,
  warranty_years: 3,
  workload_rating_tb_yr: 180,
  msrp_usd: 189,
  msrp_eur: 199,
  msrp_jpy: 31000,
  affiliate_brand_key: "wd_cj",
  recommended_cmr_replacement_id: null,
  official_url: "https://example.com/wd-red-plus",
  confidence: "official",
  verified_date: "2026-03-01",
  source_url: "https://example.com/wd-red-plus",
  notes: null,
});

const MOCK_HDD_SMR: RefHdd = {
  ...MOCK_HDD_CMR,
  id: "wd-red-6tb-wd60efax",
  series: "WD Red (Non-Plus)",
  model_code: "WD60EFAX",
  capacity_tb: 6,
  recording_tech: "SMR",
  raid_safe: false,
  msrp_usd: 119,
  msrp_eur: 129,
  msrp_jpy: 19800,
  recommended_cmr_replacement_id: "wd-red-plus-8tb-wd80efpx",
};

const CPU_NO_IGPU: CpuProfile = CpuProfileSchema.parse({
  id: "amd-ryzen-v1500b",
  name: "AMD Ryzen Embedded V1500B",
  vendor: "AMD",
  architecture: "Zen",
  cores: 4,
  threads: 8,
  base_clock_ghz: 2.2,
  boost_clock_ghz: null,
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
  confidence: "official",
  verified_date: "2026-03-01",
  source_url: "https://example.com/v1500b",
  notes: null,
});

const CPU_INTEL_QUICKSYNC: CpuProfile = {
  ...CPU_NO_IGPU,
  id: "intel-pentium-gold-8505",
  name: "Intel Pentium Gold 8505",
  vendor: "Intel",
  architecture: "Alder Lake",
  cores: 5,
  threads: 6,
  has_igpu: true,
  igpu_name: "Intel UHD Graphics (48 EU)",
  codec_h264: true,
  codec_hevc_10bit: true,
  codec_av1_decode: true,
  hdr_tone_mapping_tier: "quicksync_hdr_av1",
  est_4k_streams: 4,
  immich_accel: "openvino_igpu",
  ecc_supported: false,
};

const zhT = (key: string): string => {
  const dict: Record<string, string> = {
    "tco.planA": "方案 A",
    "tco.planB": "方案 B",
    "tco.tieBanner": "两套方案的 3 年总成本基本持平。",
    "tco.upsNone": "无 UPS",
    "detail.m2AsymmetricWarning": "检测到多个 M.2 槽位存在 PCIe 通道不对称降速。",
  };
  return dict[key] ?? key;
};

describe("tco-summary pure helpers", () => {
  it("labels Plan A vs Plan B on same-model comparison and NEVER endorses a cheaper SMR plan in green", () => {
    const dutyCycle = { activeHours: 4, idleHours: 14, sleepHours: 6 } as const;
    const tariff = { region: "US" as const, mode: "flat" as const, currency: "USD" as const };

    const planA = calculateTcoPlan({
      label: MOCK_DS925.full_name,
      nas: MOCK_DS925,
      hdd: MOCK_HDD_SMR,
      driveCount: 4,
      raidMode: "shr1",
      filesystemProfile: resolveFilesystemProfile("btrfs", true),
      dutyCycle,
      tariff,
      availableHdds: [MOCK_HDD_CMR, MOCK_HDD_SMR],
    });
    const planB = calculateTcoPlan({
      label: MOCK_DS925.full_name,
      nas: MOCK_DS925,
      hdd: MOCK_HDD_CMR,
      driveCount: 4,
      raidMode: "shr1",
      filesystemProfile: resolveFilesystemProfile("btrfs", true),
      dutyCycle,
      tariff,
      availableHdds: [MOCK_HDD_CMR, MOCK_HDD_SMR],
    });

    const comparison = compareTcoPlans(planA, planB);
    expect(comparison.winnerByTotalTco).toBe("A");
    expect(planA.capacity.smrDanger).not.toBeNull();

    const verdict = resolveTcoHeadlineVerdict(comparison, "zh", zhT);
    expect(verdict.tone).toBe("danger");
    expect(verdict.isSmrBlockedCheaper).toBe(true);
    expect(verdict.text).toContain("方案 A");
    expect(verdict.text).toContain("SMR");
  });

  it("shows green verdict with explicit Plan A/B tag when cheaper plan uses safe CMR drives", () => {
    const dutyCycle = { activeHours: 4, idleHours: 14, sleepHours: 6 } as const;
    const tariff = { region: "US" as const, mode: "flat" as const, currency: "USD" as const };

    const planA = calculateTcoPlan({
      label: MOCK_DS925.full_name,
      nas: MOCK_DS925,
      hdd: MOCK_HDD_CMR,
      driveCount: 4,
      raidMode: "shr1",
      filesystemProfile: resolveFilesystemProfile("btrfs", true),
      dutyCycle,
      tariff,
    });
    const planB = calculateTcoPlan({
      label: MOCK_DXP4800_PLUS.full_name,
      nas: MOCK_DXP4800_PLUS,
      hdd: MOCK_HDD_CMR,
      driveCount: 4,
      raidMode: "raid5",
      filesystemProfile: resolveFilesystemProfile("btrfs", false),
      dutyCycle,
      tariff,
    });

    const comparison = compareTcoPlans(planA, planB);
    const verdict = resolveTcoHeadlineVerdict(comparison, "zh", zhT);
    expect(verdict.tone).toBe("safe");
    expect(verdict.isSmrBlockedCheaper).toBe(false);
    expect(verdict.text).toContain("方案 A");
    expect(verdict.text).toContain("DS925+");
  });

  it("distinguishes symmetric PCIe 3.0 x1 bottleneck from asymmetric M.2 lane splits", () => {
    const symmetricLowSpeedSlots: NasM2Slot[] = [
      NasM2SlotSchema.parse({
        id: "f4-slot-1",
        nas_id: "terramaster-f4-424-pro",
        slot_index: 1,
        interface_type: "nvme_pcie",
        pcie_gen: 3,
        pcie_lanes: 1,
        effective_max_mbps: 850,
        allowed_usage: "open_pool",
        form_factors: ["2280"],
        heatsink_clearance_mm: 2.5,
        notes: null,
        confidence: "official",
        verified_date: "2026-03-01",
        source_url: "https://example.com",
      }),
      NasM2SlotSchema.parse({
        id: "f4-slot-2",
        nas_id: "terramaster-f4-424-pro",
        slot_index: 2,
        interface_type: "nvme_pcie",
        pcie_gen: 3,
        pcie_lanes: 1,
        effective_max_mbps: 850,
        allowed_usage: "open_pool",
        form_factors: ["2280"],
        heatsink_clearance_mm: 2.5,
        notes: null,
        confidence: "official",
        verified_date: "2026-03-01",
        source_url: "https://example.com",
      }),
    ];

    const asymmetricSlots: NasM2Slot[] = [
      {
        ...symmetricLowSpeedSlots[0]!,
        id: "dxp-1",
        nas_id: "ugreen-dxp4800-plus",
        pcie_gen: 4,
        pcie_lanes: 4,
        effective_max_mbps: 7000,
      },
      {
        ...symmetricLowSpeedSlots[1]!,
        id: "dxp-2",
        nas_id: "ugreen-dxp4800-plus",
        pcie_gen: 3,
        pcie_lanes: 2,
        effective_max_mbps: 1700,
      },
    ];

    const symAnalysis = evaluateM2Slots("terramaster-f4-424-pro", symmetricLowSpeedSlots);
    const symMsg = resolveM2AuditMessage(symAnalysis, "zh", zhT);
    expect(symMsg?.kind).toBe("symmetric_low_speed");
    expect(symMsg?.text).not.toContain("检测到多个 M.2 槽位存在 PCIe 通道不对称降速");
    expect(symMsg?.text).toContain("PCIe 3.0 x1");

    const asymAnalysis = evaluateM2Slots("ugreen-dxp4800-plus", asymmetricSlots);
    const asymMsg = resolveM2AuditMessage(asymAnalysis, "zh", zhT);
    expect(asymMsg?.kind).toBe("asymmetric");
  });

  it("localizes Chinese PNG spec pills and footer with zero English boilerplate", () => {
    const dutyCycle = { activeHours: 4, idleHours: 14, sleepHours: 6 } as const;
    const tariff = { region: "DE" as const, mode: "flat" as const, currency: "EUR" as const };
    const planA = calculateTcoPlan({
      nas: MOCK_DS925,
      hdd: MOCK_HDD_SMR,
      driveCount: 4,
      raidMode: "shr1",
      filesystemProfile: "btrfs_dsm",
      dutyCycle,
      tariff,
      availableHdds: [MOCK_HDD_CMR, MOCK_HDD_SMR],
    });
    const planB = calculateTcoPlan({
      nas: MOCK_DXP4800_PLUS,
      hdd: MOCK_HDD_CMR,
      driveCount: 4,
      raidMode: "raid5",
      filesystemProfile: "btrfs_generic",
      dutyCycle,
      tariff,
      availableHdds: [MOCK_HDD_CMR, MOCK_HDD_SMR],
    });

    const labels = buildLocalizedPngLabels({
      comparison: compareTcoPlans(planA, planB),
      transcodeA: gradeTranscode(CPU_NO_IGPU, { required4kStreams: 1 }),
      transcodeB: gradeTranscode(CPU_INTEL_QUICKSYNC, { required4kStreams: 1 }),
      driveLockA: evaluateDriveLock(MOCK_DS925, []),
      driveLockB: evaluateDriveLock(MOCK_DXP4800_PLUS, []),
      locale: "zh",
      t: zhT,
      dateIso: "2026-04-01",
    });

    expect(labels.transcodeA.text).toContain("无核显");
    expect(labels.transcodeB.text).toContain("QuickSync");
    expect(labels.lockA.text).toContain("M.2 需认证盘");
    expect(labels.lockB.text).toContain("全部开放");
    expect(labels.driveTechA.text).toContain("SMR");
    expect(labels.driveTechB.text).toContain("CMR");
    expect(labels.footerLeft).toContain("HomeNASWiki");
    expect(labels.footerLeft).not.toContain("Zero affiliate links");
    expect(labels.footerLeft).not.toContain("Pure client-side math");
    expect(labels.smrAlertBanner).toContain("方案 A");
  });

  it("flags when selected mechanical drive count exceeds native internal bays", () => {
    expect(checkBaysExceeded(MOCK_DS925, 4)).toEqual({ exceeded: false, nativeSataBays: 4 });
    expect(checkBaysExceeded(MOCK_DS925, 6)).toEqual({ exceeded: true, nativeSataBays: 4 });
  });
});
