import { NasModelSchema, type NasModel } from "@homenas/catalog";
import { decodeTcoState, evaluateDriveLock } from "@homenas/nas-core";
import { describe, expect, it } from "vitest";
import {
  HOME_REGION_PILLS,
  buildHomeToTcoQuery,
  formatHomeDriveLockSummary,
  formatHomeDrivesLabel,
} from "./home-helpers";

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
  sata_drive_lock_policy: "open",
  m2_drive_lock_policy: "open",
  drive_lock_min_os_ver: null,
  drive_lock_script_workaround: false,
  drive_lock_script_url: null,
};

describe("home-helpers pure functions", () => {
  it("separates SATA and M.2 drive-lock summaries so DS925+ vs DXP4800 Plus never shows Open vs Open", () => {
    const lockDs925 = evaluateDriveLock(MOCK_DS925, []);
    const lockDxp = evaluateDriveLock(MOCK_DXP4800_PLUS, []);

    expect(formatHomeDriveLockSummary(lockDs925, "zh")).toBe("SATA 开放 · M.2 需认证盘");
    expect(formatHomeDriveLockSummary(lockDxp, "zh")).toBe("全部开放");
    expect(formatHomeDriveLockSummary(lockDs925, "en")).toBe("SATA Open · M.2 HCL");
    expect(formatHomeDriveLockSummary(lockDxp, "en")).toBe("All Open");
    expect(formatHomeDriveLockSummary(lockDs925, "en")).not.toBe(formatHomeDriveLockSummary(lockDxp, "en"));
  });

  it("uses unified JP ¥35/kWh preset from catalog constants (no stale ¥31)", () => {
    const jpPill = HOME_REGION_PILLS.find((p) => p.id === "JP");
    expect(jpPill).toBeDefined();
    expect(jpPill?.ratePerKwh).toBe(35);
    expect(jpPill?.label).toBe("JP ¥35");
  });

  it("formats drive label dynamically when SMR Trap Demo is selected", () => {
    const smrHdd = { id: "wd-red-6tb-wd60efax", capacity_tb: 6, recording_tech: "SMR" as const };
    const cmrHdd = { id: "wd-red-plus-8tb-wd80efpx", capacity_tb: 8, recording_tech: "CMR" as const };

    expect(formatHomeDrivesLabel(cmrHdd, cmrHdd, "zh")).toBe("硬盘数（8TB CMR）");
    expect(formatHomeDrivesLabel(smrHdd, cmrHdd, "zh")).toBe("硬盘数（6TB SMR / 8TB CMR）");
    expect(formatHomeDrivesLabel(smrHdd, cmrHdd, "en")).toBe("Drives (6TB SMR / 8TB CMR)");
  });

  it("passes region, currency, driveCount, and HDD selections cleanly to /tco-calculator/ URL", () => {
    const query = buildHomeToTcoQuery({
      nasA: MOCK_DS925,
      nasB: MOCK_DXP4800_PLUS,
      hddAId: "wd-red-6tb-wd60efax",
      hddBId: "wd-red-plus-8tb-wd80efpx",
      driveCount: 6,
      region: "JP",
      currency: "JPY",
    });

    const params = new URLSearchParams(query);
    expect(params.get("reg")).toBe("JP");
    expect(params.get("cur")).toBe("JPY");
    expect(params.get("a_cnt")).toBe("6");
    expect(params.get("b_cnt")).toBe("6");

    const decoded = decodeTcoState(query);
    expect(decoded.recoveredFromInvalid).toBe(false);
    expect(decoded.state.region).toBe("JP");
    expect(decoded.state.scenarioA.nasId).toBe("synology-ds925-plus");
    expect(decoded.state.scenarioB.nasId).toBe("ugreen-dxp4800-plus");
    expect(decoded.state.scenarioA.hddId).toBe("wd-red-6tb-wd60efax");
    expect(decoded.state.scenarioB.hddId).toBe("wd-red-plus-8tb-wd80efpx");
    expect(decoded.state.scenarioA.driveCount).toBe(6);
    expect(decoded.state.scenarioB.driveCount).toBe(6);
  });
});
