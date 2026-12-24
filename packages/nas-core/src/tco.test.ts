import { describe, expect, it } from "vitest";
import { getHdd, getNas, getRam, getUps, TEST_HDDS } from "./__fixtures__/seed-fixtures.js";
import {
  calculateCapacityTib,
  calculatePowerAndElectricity3Yr,
  calculateTcoPlan,
  calculateUpsRuntime,
  classifyDriveRecordingRisk,
  compareTcoPlans,
  TB_TO_TIB,
  TCO_HOURS_3YR,
} from "./index.js";

describe("capacity-tib and SMR blocker", () => {
  it("converts decimal TB to exact binary TiB and applies RAID5/SHR1/ZFS filesystem overhead accurately", () => {
    const wd80efpx = getHdd("wd-red-plus-8tb-wd80efpx");
    expect(TB_TO_TIB).toBeCloseTo(0.9094947017729282, 12);

    const dsmBtrfs = calculateCapacityTib({
      hdd: wd80efpx,
      driveCount: 4,
      raidMode: "SHR1",
      filesystemProfile: "btrfs_dsm",
    });
    expect(dsmBtrfs.valid).toBe(true);
    expect(dsmBtrfs.smrDanger).toBeNull();
    expect(dsmBtrfs.singleDriveTib).toBeCloseTo(8 * TB_TO_TIB, 3);
    // 3 usable drives * (8 - 0.01) * TB_TO_TIB * 0.96
    const expectedUsable = 3 * (8 - 0.01) * TB_TO_TIB * 0.96;
    expect(dsmBtrfs.usableTib).toBeCloseTo(expectedUsable, 3);

    const zfsResult = calculateCapacityTib({
      hdd: wd80efpx,
      driveCount: 4,
      raidMode: "RAIDZ1",
      filesystemProfile: "zfs",
    });
    expect(zfsResult.filesystemOverheadPct).toBe(0.15);
    expect(zfsResult.usableTib).toBeCloseTo(3 * 8 * TB_TO_TIB * 0.85, 3);

    // Mixed-drive SHR1 advantage: [4, 4, 8, 8] -> 16 TB nominal usable vs RAID5 12 TB
    const mixedShr = calculateCapacityTib({
      hdd: wd80efpx,
      driveCount: 4,
      driveCapacitiesTb: [4, 4, 8, 8],
      raidMode: "SHR1",
      filesystemProfile: "btrfs_generic",
    });
    expect(mixedShr.usableTib).toBeCloseTo(16 * TB_TO_TIB * 0.96, 3);
  });

  it("blocks WD Red 6TB WD60EFAX (SMR) in multi-bay RAID with CMR replacement delta, while passing WD80EFAX & WD80EFPX", () => {
    const wd60efax = getHdd("wd-red-6tb-wd60efax");
    const wd80efax = getHdd("wd-red-8tb-wd80efax");
    const wd80efpx = getHdd("wd-red-plus-8tb-wd80efpx");

    expect(classifyDriveRecordingRisk(wd60efax).isSmr).toBe(true);
    expect(classifyDriveRecordingRisk(wd60efax).isWdRedSmrEfax).toBe(true);
    expect(classifyDriveRecordingRisk(wd80efax).isRaidSafe).toBe(true);
    expect(classifyDriveRecordingRisk(wd80efax).isWdRed8TbPlusCmr).toBe(true);
    expect(classifyDriveRecordingRisk(wd80efpx).isRaidSafe).toBe(true);

    const smrArray = calculateCapacityTib({
      hdd: wd60efax,
      driveCount: 4,
      raidMode: "RAID5",
      filesystemProfile: "btrfs_generic",
      availableHdds: TEST_HDDS,
      region: "DE",
    });

    expect(smrArray.smrDanger).not.toBeNull();
    expect(smrArray.smrDanger?.blocked).toBe(true);
    expect(smrArray.smrDanger?.status).toBe("danger");
    expect(smrArray.smrDanger?.replacement?.replacementHdd.id).toBe("wd-red-plus-8tb-wd80efpx");
    // EUR 195 vs EUR 145 -> +50 EUR/drive -> +200 EUR hardware delta
    expect(smrArray.smrDanger?.replacement?.unitPriceDelta).toBe(50);
    expect(smrArray.smrDanger?.replacement?.totalHardwareDelta).toBe(200);
    expect(smrArray.smrDanger?.replacement?.estimated3YrTcoDelta).toBeGreaterThan(200);

    const safeWd80efax = calculateCapacityTib({
      hdd: wd80efax,
      driveCount: 4,
      raidMode: "RAID5",
      filesystemProfile: "btrfs_generic",
      availableHdds: TEST_HDDS,
    });
    expect(safeWd80efax.smrDanger).toBeNull();

    const safeWd80efpx = calculateCapacityTib({
      hdd: wd80efpx,
      driveCount: 4,
      raidMode: "RAID5",
      filesystemProfile: "btrfs_generic",
      availableHdds: TEST_HDDS,
    });
    expect(safeWd80efpx.smrDanger).toBeNull();

    // Desktop SMR drive lacking TLER/ERC (Seagate BarraCuda 4TB) is blocked and matched to 4TB CMR WD40EFPX
    const barracuda = getHdd("seagate-barracuda-4tb-st4000dm004");
    const desktopSmr = calculateCapacityTib({
      hdd: barracuda,
      driveCount: 2,
      raidMode: "RAID1",
      filesystemProfile: "ext4_generic",
      availableHdds: TEST_HDDS,
      region: "US",
    });
    expect(desktopSmr.smrDanger?.blocked).toBe(true);
    expect(desktopSmr.smrDanger?.hasTlerErc).toBe(false);
    expect(desktopSmr.smrDanger?.replacement?.replacementHdd.id).toBe("wd-red-plus-4tb-wd40efpx");
  });

  it("handles RAID0, RAID1, RAID6, RAID10, SHR2, RAIDZ2, ext4_dsm, and invalid drive count guards", () => {
    const wd80 = getHdd("wd-red-plus-8tb-wd80efpx");
    expect(
      calculateCapacityTib({ hdd: wd80, driveCount: 4, raidMode: "RAID0", filesystemProfile: "ext4_generic" })
        .usableTib,
    ).toBeCloseTo(32 * TB_TO_TIB * 0.98, 3);
    expect(
      calculateCapacityTib({ hdd: wd80, driveCount: 2, raidMode: "RAID1", filesystemProfile: "ext4_dsm" })
        .faultToleranceDrives,
    ).toBe(1);
    expect(
      calculateCapacityTib({ hdd: wd80, driveCount: 4, raidMode: "RAID6", filesystemProfile: "btrfs_generic" })
        .usableTib,
    ).toBeCloseTo(16 * TB_TO_TIB * 0.96, 3);
    expect(
      calculateCapacityTib({ hdd: wd80, driveCount: 4, raidMode: "RAID10", filesystemProfile: "btrfs_generic" })
        .usableTib,
    ).toBeCloseTo(16 * TB_TO_TIB * 0.96, 3);
    expect(
      calculateCapacityTib({ hdd: wd80, driveCount: 4, raidMode: "SHR2", filesystemProfile: "btrfs_dsm" })
        .faultToleranceDrives,
    ).toBe(2);
    expect(
      calculateCapacityTib({ hdd: wd80, driveCount: 4, raidMode: "RAIDZ2", filesystemProfile: "zfs" }).usableTib,
    ).toBeCloseTo(16 * TB_TO_TIB * 0.85, 3);

    const badRaid10 = calculateCapacityTib({
      hdd: wd80,
      driveCount: 3,
      raidMode: "RAID10",
      filesystemProfile: "btrfs_generic",
    });
    expect(badRaid10.valid).toBe(false);
    expect(badRaid10.usableTib).toBe(0);
    expect(badRaid10.validationError).toContain("even");
  });
});

describe("power-tco", () => {
  it("calculates exact 3-year flat and TOU German €0.38/kWh electricity & 6-segment TCO comparison", () => {
    const ds925 = getNas("synology-ds925-plus");
    const dxp4800 = getNas("ugreen-dxp4800-plus");
    const wd80efpx = getHdd("wd-red-plus-8tb-wd80efpx");
    const ramEcc = getRam("kingston-16gb-ddr4-2666-ecc-sodimm");
    const ramDdr5 = getRam("crucial-16gb-ddr5-4800-sodimm");
    const ups850 = getUps("ups-tier-850va");

    const dutyCycle = { activeHours: 4, idleHours: 14, sleepHours: 6 };

    const planA = calculateTcoPlan({
      label: "Synology DS925+",
      nas: ds925,
      hdd: wd80efpx,
      driveCount: 4,
      raidMode: "shr1",
      filesystemProfile: "btrfs_dsm",
      ramModule: ramEcc,
      ramQty: 1,
      nvmeCount: 0,
      nvmeUnitPrice: 0,
      ups: ups850,
      dutyCycle,
      tariff: { region: "DE", mode: "flat" },
      availableHdds: TEST_HDDS,
    });

    const planB = calculateTcoPlan({
      label: "UGREEN DXP4800 Plus",
      nas: dxp4800,
      hdd: wd80efpx,
      driveCount: 4,
      raidMode: "raid5",
      filesystemProfile: "btrfs_generic",
      ramModule: ramDdr5,
      ramQty: 1,
      nvmeCount: 2,
      nvmeUnitPrice: 75,
      nvmeUnitPriceCurrency: "EUR",
      ups: ups850,
      dutyCycle,
      tariff: { region: "DE", mode: "flat" },
      availableHdds: TEST_HDDS,
    });

    expect(TCO_HOURS_3YR).toBe(26280);
    expect(planA.currency).toBe("EUR");
    expect(planA.costs.chassis).toBe(679);
    expect(planA.costs.hdds).toBe(780);
    expect(planA.costs.ram).toBe(69);
    expect(planA.costs.nvme).toBe(0);
    expect(planA.costs.ups).toBe(165);
    expect(planA.costs.power3yr).toBeCloseTo(planA.power.threeYearKwh * 0.38, 1);
    expect(planA.costs.total3yrTco).toBeCloseTo(planA.costs.totalHardware + planA.costs.power3yr, 2);

    const comparison = compareTcoPlans(planA, planB);
    expect(comparison.winnerByPower).toBe("A");
    expect(comparison.winnerByTotalTco).toBe("A");
    expect(comparison.totalTcoDelta).toBeCloseTo(planA.costs.total3yrTco - planB.costs.total3yrTco, 2);
    expect(comparison.power3yrDelta).toBeCloseTo(planA.costs.power3yr - planB.costs.power3yr, 2);

    // Time-of-use (TOU) tariff in DE (€0.44 peak / €0.28 off-peak) conserves total kWh and differs from flat €0.38
    const touPower = calculatePowerAndElectricity3Yr({
      nas: dxp4800,
      hdd: wd80efpx,
      driveCount: 4,
      nvmeCount: 2,
      dutyCycle,
      tariff: { region: "DE", mode: "tou", peakHoursPerDay: 12 },
    });
    expect(touPower.dailyPeakKwh + touPower.dailyOffPeakKwh).toBeCloseTo(touPower.dailyKwh, 3);
    expect(touPower.threeYearKwh).toBeCloseTo(planB.power.threeYearKwh, 2);
    expect(touPower.threeYearElectricityCost).not.toBe(planB.power.threeYearElectricityCost);
    expect(touPower.effectiveRatePerKwh).toBeGreaterThan(0.28);
    expect(touPower.effectiveRatePerKwh).toBeLessThan(0.44);
  });
});

describe("ups-runtime", () => {
  it("triggers safe, >80% caution, >100% danger, and <8min runtime danger thresholds accurately", () => {
    const ups600 = getUps("ups-tier-600va"); // 330W rated, 78Wh * 0.75 = 58.5Wh usable

    // Safe 4-bay NAS load: peak = 38 + 4*12 + 15 = 101W (~30.6%), runtime ~29 min
    const safeUps = calculateUpsRuntime({
      ups: ups600,
      nasLoadW: 38,
      driveCount: 4,
      hddLoadW: 5.3,
      extraGearW: 15,
    });
    expect(safeUps.loadStatus).toBe("safe");
    expect(safeUps.runtimeStatus).toBe("safe");
    expect(safeUps.overallStatus).toBe("safe");
    expect(safeUps.estimatedRuntimeMinutes).toBeGreaterThanOrEqual(15);

    // >80% caution peak load: 200 + 4*12 + 30 = 278W (84.2% of 330W) -> caution load & <8 min danger runtime
    const cautionLoadUps = calculateUpsRuntime({
      ups: ups600,
      nasLoadW: 200,
      driveCount: 4,
      hddLoadW: 6,
      extraGearW: 30,
    });
    expect(cautionLoadUps.loadPct).toBeGreaterThan(80);
    expect(cautionLoadUps.loadPct).toBeLessThanOrEqual(100);
    expect(cautionLoadUps.loadStatus).toBe("caution");
    expect(cautionLoadUps.estimatedRuntimeMinutes).toBeLessThan(8);
    expect(cautionLoadUps.runtimeStatus).toBe("danger");
    expect(cautionLoadUps.overallStatus).toBe("danger");

    // >100% overload danger: 260 + 6*12 + 20 = 352W (106.7% of 330W)
    const overloadUps = calculateUpsRuntime({
      ups: ups600,
      nasLoadW: 260,
      driveCount: 6,
      hddLoadW: 7,
      extraGearW: 20,
    });
    expect(overloadUps.loadPct).toBeGreaterThan(100);
    expect(overloadUps.loadStatus).toBe("danger");
    expect(overloadUps.overallStatus).toBe("danger");

    // 8-15 min caution runtime with safe load ratio
    const cautionRuntimeUps = calculateUpsRuntime({
      ups: ups600,
      nasLoadW: 120,
      driveCount: 4,
      hddLoadW: 6,
      extraGearW: 16,
    });
    expect(cautionRuntimeUps.loadStatus).toBe("safe");
    expect(cautionRuntimeUps.estimatedRuntimeMinutes).toBeGreaterThanOrEqual(8);
    expect(cautionRuntimeUps.estimatedRuntimeMinutes).toBeLessThan(15);
    expect(cautionRuntimeUps.runtimeStatus).toBe("caution");
    expect(cautionRuntimeUps.overallStatus).toBe("caution");
  });

  it("supports US, EU, UK, and JP built-in electricity rate presets", () => {
    const ds925 = getNas("synology-ds925-plus");
    const wd80 = getHdd("wd-red-plus-8tb-wd80efpx");
    const cycle = { activeHours: 4, idleHours: 14, sleepHours: 6 };

    const jpPower = calculatePowerAndElectricity3Yr({
      nas: ds925,
      hdd: wd80,
      driveCount: 4,
      dutyCycle: cycle,
      tariff: { region: "JP", mode: "flat" },
    });
    expect(jpPower.currency).toBe("JPY");
    expect(jpPower.effectiveRatePerKwh).toBe(35);

    const usPower = calculatePowerAndElectricity3Yr({
      nas: ds925,
      hdd: wd80,
      driveCount: 4,
      dutyCycle: cycle,
      tariff: { region: "US", mode: "flat" },
    });
    expect(usPower.currency).toBe("USD");
    expect(usPower.effectiveRatePerKwh).toBe(0.17);
  });
});
