import type { CpuProfile, NasM2Slot, NasModel, RefHdd, RefRamModule, RefUpsTier } from "@homenas/catalog";
import { describe, expect, it } from "vitest";
import catalogCoreRaw from "../../../apps/site/src/data/catalog-core.json" with { type: "json" };
import {
  calculateCapacityTib,
  calculatePowerAndElectricity3Yr,
  calculateTcoPlan,
  calculateUpsRuntime,
  clampRamQuantityToSlots,
  decodeTcoState,
  DEFAULT_TCO_STATE,
  encodeTcoState,
  evaluateDriveLock,
  evaluateSynologyMigration,
  filterCompatibleRamModules,
  getHardwareTranscodeEngine,
  getMemoryUpgradeConstraints,
  gradeTranscode,
  resolveChassisBasePowerW,
  runNasScreener,
} from "./index.js";

interface CatalogCoreSnapshot {
  readonly nas_models: readonly NasModel[];
  readonly cpu_profiles: readonly CpuProfile[];
  readonly nas_m2_slots: readonly NasM2Slot[];
  readonly ref_hdds: readonly RefHdd[];
  readonly ref_ram_modules: readonly RefRamModule[];
  readonly ref_ups_tiers: readonly RefUpsTier[];
}

const CATALOG = catalogCoreRaw as unknown as CatalogCoreSnapshot;

function mustFind<T extends { readonly id: string }>(items: readonly T[], id: string): T {
  const found = items.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error(`Missing catalog item '${id}'`);
  }
  return found;
}

describe("real 132-model catalog regression suite (P0-1..P0-3, P1-11..P1-14, P2-5/P2-6)", () => {
  it("contains all 132 real NAS models and 9 all-flash NVMe models", () => {
    expect(CATALOG.nas_models.length).toBeGreaterThanOrEqual(132);
    const allFlash = CATALOG.nas_models.filter(
      (nas) => nas.bays_35_sata + nas.bays_25_dedicated === 0 && nas.form_factor === "all_flash",
    );
    expect(allFlash.length).toBeGreaterThanOrEqual(9);
  });

  it("[P0-1] avoids double-counting HDD wattage on Synology DS925+ (DE 3-yr electricity ~€220-€250, not €363.50)", () => {
    const ds925 = mustFind(CATALOG.nas_models, "synology-ds925-plus");
    const wd80 = mustFind(CATALOG.ref_hdds, "wd-red-plus-8tb-wd80efpx");
    const ups850 = mustFind(CATALOG.ref_ups_tiers, "ups-tier-850va");

    const base = resolveChassisBasePowerW(ds925);
    expect(base.basis).toBe("populated_drives");
    expect(base.loadW).toBeLessThan(ds925.power_load_w ?? 40);

    const plan = calculateTcoPlan({
      nas: ds925,
      hdd: wd80,
      driveCount: 4,
      raidMode: "shr1",
      filesystemProfile: "btrfs_dsm",
      ups: ups850,
      dutyCycle: { activeHours: 4, idleHours: 14, sleepHours: 6 },
      tariff: { region: "DE", mode: "flat", currency: "EUR" },
      availableHdds: CATALOG.ref_hdds,
    });

    expect(plan.power.averageWatts).toBeGreaterThan(20);
    expect(plan.power.averageWatts).toBeLessThan(28);
    expect(plan.costs.power3yr).toBeGreaterThan(210);
    expect(plan.costs.power3yr).toBeLessThan(260);
    // UPS running load should match realistic ~38W rather than ~59W double-counted load
    expect(plan.upsRuntime?.runningLoadW).toBeLessThan(45);
  });

  it("[P0-2] converts electricity tariff currency when region currency differs from target currency (JP+USD, DE+USD)", () => {
    const ds925 = mustFind(CATALOG.nas_models, "synology-ds925-plus");
    const wd60Smr = mustFind(CATALOG.ref_hdds, "wd-red-6tb-wd60efax");
    const wd80 = mustFind(CATALOG.ref_hdds, "wd-red-plus-8tb-wd80efpx");

    const jpInUsd = calculateCapacityTib({
      hdd: wd60Smr,
      driveCount: 4,
      raidMode: "RAID5",
      filesystemProfile: "btrfs_generic",
      availableHdds: CATALOG.ref_hdds,
      region: "JP",
      currency: "USD",
    });

    expect(jpInUsd.smrDanger?.replacement).not.toBeNull();
    // Previously erroneously produced +$1,149.75 USD by multiplying JPY 35 as USD 35!
    expect(Math.abs(jpInUsd.smrDanger?.replacement?.estimated3YrPowerDelta ?? 9999)).toBeLessThan(50);

    const deInEur = calculatePowerAndElectricity3Yr({
      nas: ds925,
      hdd: wd80,
      driveCount: 4,
      dutyCycle: { activeHours: 4, idleHours: 14, sleepHours: 6 },
      tariff: { region: "DE", mode: "flat", currency: "EUR" },
    });
    const deInUsd = calculatePowerAndElectricity3Yr({
      nas: ds925,
      hdd: wd80,
      driveCount: 4,
      dutyCycle: { activeHours: 4, idleHours: 14, sleepHours: 6 },
      tariff: { region: "DE", mode: "flat", currency: "USD" },
    });
    expect(deInUsd.threeYearElectricityCost).toBeGreaterThan(deInEur.threeYearElectricityCost);
    expect(deInUsd.effectiveRatePerKwh).toBeCloseTo(0.38 / 0.92, 2);
  });

  it("[P0-3] matches all 9 all-flash NVMe models under relaxed constraints and supports all_flash storageType filter", () => {
    const screenerCatalog = {
      nasModels: CATALOG.nas_models,
      cpuProfiles: CATALOG.cpu_profiles,
      nasM2Slots: CATALOG.nas_m2_slots,
    };

    const relaxed = runNasScreener(
      {
        required4kStreams: 0,
        driveFreedom: "allow_vendor_lock",
        minNetwork: "1g",
        noisePreset: "unlimited",
        minBays: 0,
        maxBays: 24,
        includeDiscontinued: false,
      },
      screenerCatalog,
    );

    const expectedAllFlash = CATALOG.nas_models.filter(
      (nas) => nas.status !== "discontinued" && nas.bays_35_sata + nas.bays_25_dedicated === 0,
    );
    expect(expectedAllFlash.length).toBeGreaterThanOrEqual(9);
    for (const model of expectedAllFlash) {
      expect(relaxed.recommended.some((rec) => rec.nas.id === model.id)).toBe(true);
    }

    const allFlashOnly = runNasScreener(
      {
        required4kStreams: 0,
        driveFreedom: "allow_vendor_lock",
        minNetwork: "1g",
        noisePreset: "unlimited",
        storageType: "all_flash",
        minBays: 2,
        maxBays: 24,
      },
      screenerCatalog,
    );
    expect(allFlashOnly.recommended.length).toBeGreaterThanOrEqual(9);
    expect(allFlashOnly.recommended.every((r) => r.nas.bays_35_sata + r.nas.bays_25_dedicated === 0)).toBe(true);
  });

  it("[P1-11] separates QuickSync/VCN/RKMPP engines, preserves Immich AI caution at 0 streams, and enforces no-script redline", () => {
    const n100 = mustFind(CATALOG.cpu_profiles, "intel-n100");
    const r7255 = mustFind(CATALOG.cpu_profiles, "amd-ryzen-7-255");
    const rk3588 = CATALOG.cpu_profiles.find((c) => c.vendor.toLowerCase().includes("rockchip") && c.has_igpu);
    const v1500b = mustFind(CATALOG.cpu_profiles, "amd-ryzen-v1500b");
    const n3710 = mustFind(CATALOG.cpu_profiles, "intel-pentium-n3710");

    expect(getHardwareTranscodeEngine(n100)).toBe("quicksync");
    expect(getHardwareTranscodeEngine(r7255)).toBe("vcn");
    if (rk3588 !== undefined) {
      expect(getHardwareTranscodeEngine(rk3588)).toBe("rkmpp");
    }
    expect(getHardwareTranscodeEngine(v1500b)).toBe("none");

    // N3710 (0x 4K, no 10-bit HEVC) must NOT advertise 4K HDR hardware transcoding
    const n3710Grade = gradeTranscode(n3710, { required4kStreams: 0 });
    expect(n3710Grade.jellyfinNote.toLowerCase()).toContain("lacks 10-bit hevc");

    // 0x 4K + Immich AI on no-iGPU CPU must retain caution status
    const v1500bImmich = gradeTranscode(v1500b, { required4kStreams: 0, requiresImmichAi: true });
    expect(v1500bImmich.status).toBe("caution");

    // DS925+ under strict no-script redline must stay danger even if allowDriveLockScript is true
    const ds925 = mustFind(CATALOG.nas_models, "synology-ds925-plus");
    const lockEval = evaluateDriveLock(ds925, CATALOG.nas_m2_slots, {
      freedomPolicy: "require_open_m2_no_script",
      allowCommunityScript: true,
    });
    expect(lockEval.m2.status).toBe("danger");
    expect(lockEval.overallStatus).toBe("danger");
  });

  it("[P1-13] enforces physical RAM slot ceilings and hides downgrade RAM recommendations on maxed single-slot models", () => {
    const f424Pro = mustFind(CATALOG.nas_models, "terramaster-f4-424-pro");
    const constraints = getMemoryUpgradeConstraints(f424Pro);
    expect(constraints.slotsTotal).toBe(1);
    expect(constraints.isStockMaxedOut).toBe(true);
    expect(constraints.upgradeRecommended).toBe(false);
    expect(clampRamQuantityToSlots(f424Pro, 2)).toBe(1);

    const upgradeModules = filterCompatibleRamModules(f424Pro, CATALOG.ref_ram_modules, {
      forUpgradeRecommendation: true,
    });
    expect(upgradeModules).toHaveLength(0);

    // Models with soldered RAM must deduct soldered GB from compatible single-module capacity
    const ds423Plus = mustFind(CATALOG.nas_models, "synology-ds423-plus");
    const ds423Constraints = getMemoryUpgradeConstraints(ds423Plus);
    expect(ds423Constraints.solderedGb).toBe(2);
    expect(ds423Constraints.maxAddableGb).toBe(ds423Constraints.effectiveMaxGb - 2);
    const ds423Compatible = filterCompatibleRamModules(ds423Plus, CATALOG.ref_ram_modules);
    expect(ds423Compatible.every((m) => m.capacity_gb <= ds423Constraints.maxAddableGb)).toBe(true);
  });

  it("[P1-14] guards power-tco, capacity-tib, and ups-runtime against negative, zero, NaN, and Infinity inputs", () => {
    const ds925 = mustFind(CATALOG.nas_models, "synology-ds925-plus");
    const wd80 = mustFind(CATALOG.ref_hdds, "wd-red-plus-8tb-wd80efpx");
    const ups600 = mustFind(CATALOG.ref_ups_tiers, "ups-tier-600va");

    const negPlan = calculateTcoPlan({
      nas: ds925,
      hdd: wd80,
      driveCount: -4,
      raidMode: "raid5",
      filesystemProfile: "btrfs_dsm",
      dutyCycle: { activeHours: -1, idleHours: Number.NaN, sleepHours: 0 },
      tariff: { region: "DE", mode: "flat" },
    });
    expect(negPlan.costs.hdds).toBe(0);
    expect(negPlan.costs.totalHardware).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(negPlan.costs.total3yrTco)).toBe(true);

    const nanUps = calculateUpsRuntime({
      ups: ups600,
      nasLoadW: Number.NaN,
      driveCount: 4,
    });
    expect(nanUps.overallStatus).toBe("danger");
    expect(nanUps.estimatedRuntimeMinutes).toBe(0);

    const infUps = calculateUpsRuntime({
      ups: ups600,
      nasLoadW: Number.POSITIVE_INFINITY,
      driveCount: 4,
    });
    expect(infUps.overallStatus).toBe("danger");
  });

  it("[P2-5 & P2-6] flags SMR old drives, removed expansion port (DS920+ -> DS425+), TiB staging math, and round-trips peakHours/extraUpsGearW", () => {
    const wd60Smr = mustFind(CATALOG.ref_hdds, "wd-red-6tb-wd60efax");
    const mig = evaluateSynologyMigration(
      {
        sourceNasId: "synology-ds920-plus",
        candidateNasIds: ["synology-ds425-plus", "ugreen-dxp4800-plus"],
        dependencies: ["docker_files_only"],
        existingDataTb: 16,
        existingHdd: wd60Smr,
        hasSpareBackupDrives: false,
        willingToRunScript: false,
        region: "US",
      },
      {
        nasModels: CATALOG.nas_models,
        cpuProfiles: CATALOG.cpu_profiles,
        nasM2Slots: CATALOG.nas_m2_slots,
      },
    );

    const ds425 = mig.sameBrandCandidates.find((c) => c.targetNas.id === "synology-ds425-plus");
    expect(ds425).toBeDefined();
    expect(ds425?.reverseDowngrades.some((d) => d.code === "expansion_unit_incompatible")).toBe(true);
    expect(ds425?.reverseDowngrades.some((d) => d.code === "smr_drive_migration_risk" && d.severity === "danger")).toBe(
      true,
    );

    const dxp = mig.crossBrandCandidates.find((c) => c.targetNas.id === "ugreen-dxp4800-plus");
    expect(dxp?.migrationCost.stagingBackupDriveCount).toBe(2);

    const customTcoState = {
      ...DEFAULT_TCO_STATE,
      tariffMode: "tou" as const,
      peakHoursPerDay: 10,
      extraUpsGearW: 25,
    };
    const encoded = encodeTcoState(customTcoState);
    const decoded = decodeTcoState(encoded);
    expect(decoded.recoveredFromInvalid).toBe(false);
    expect(decoded.state.peakHoursPerDay).toBe(10);
    expect(decoded.state.extraUpsGearW).toBe(25);
  });
});
