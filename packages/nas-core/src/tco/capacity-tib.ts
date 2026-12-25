import {
  convertCurrency,
  ELECTRICITY_PRESETS,
  isWdRedSmrEfaxModel,
  type CurrencyCode,
  type FilesystemType,
  type MarketRegion,
  type RaidMode,
  type RefHdd,
} from "@homenas/catalog";
import {
  getRegionDefaultCurrency,
  resolveRegionalPrice,
  roundTo,
  sanitizeCount,
  sanitizeNonNegative,
  type TrafficLightStatus,
} from "../common.js";

/** Exact decimal TB to binary TiB conversion factor: 10^12 / 2^40. */
export const TB_TO_TIB = 1_000_000_000_000 / 1_099_511_627_776;

/** System + swap partition overhead per drive in Synology DSM (10 GB = 0.01 TB). */
export const DSM_SYSTEM_PARTITION_TB_PER_DRIVE = 0.01;

export const CANONICAL_RAID_MODES = [
  "RAID0",
  "RAID1",
  "RAID5",
  "RAID6",
  "RAID10",
  "SHR1",
  "SHR2",
  "RAIDZ1",
  "RAIDZ2",
] as const;
export type CanonicalRaidMode = (typeof CANONICAL_RAID_MODES)[number];
export type RaidModeInput = CanonicalRaidMode | RaidMode;

export const FILESYSTEM_PROFILES = ["btrfs_dsm", "ext4_dsm", "btrfs_generic", "ext4_generic", "zfs"] as const;
export type FilesystemProfile = (typeof FILESYSTEM_PROFILES)[number];

export interface DriveRecordingRisk {
  readonly isSmr: boolean;
  readonly isWdRedSmrEfax: boolean;
  readonly isWdRed8TbPlusCmr: boolean;
  readonly isRaidSafe: boolean;
  readonly status: TrafficLightStatus;
  readonly reason: string | null;
}

export interface SmrReplacementOption {
  readonly replacementHdd: RefHdd;
  readonly currency: CurrencyCode;
  readonly unitPriceDelta: number;
  readonly totalHardwareDelta: number;
  readonly estimated3YrPowerDelta: number;
  readonly estimated3YrTcoDelta: number;
  readonly note: string;
}

export interface SmrDangerAlert {
  readonly blocked: true;
  readonly status: "danger";
  readonly driveId: string;
  readonly modelCode: string;
  readonly recordingTech: RefHdd["recording_tech"];
  readonly hasTlerErc: boolean;
  readonly reason: string;
  readonly replacement: SmrReplacementOption | null;
}

export interface CapacityCalculationInput {
  readonly hdd: RefHdd;
  readonly driveCount: number;
  readonly driveCapacitiesTb?: readonly number[];
  readonly raidMode: RaidModeInput;
  readonly filesystemProfile: FilesystemProfile;
  readonly availableHdds?: readonly RefHdd[];
  readonly region?: MarketRegion;
  readonly currency?: CurrencyCode;
  readonly electricityRateOverride?: number | null;
  readonly zfsHeadroomPct?: number;
}

export interface CapacityCalculationResult {
  readonly valid: boolean;
  readonly validationError: string | null;
  readonly raidMode: CanonicalRaidMode;
  readonly filesystemProfile: FilesystemProfile;
  readonly driveCount: number;
  readonly singleDriveTb: number;
  readonly singleDriveTib: number;
  readonly rawTotalTb: number;
  readonly rawTotalTib: number;
  readonly systemPartitionOverheadTib: number;
  readonly parityOverheadTib: number;
  readonly raidUsableTib: number;
  readonly filesystemOverheadPct: number;
  readonly filesystemOverheadTib: number;
  readonly usableTib: number;
  readonly usableTbDecimalEquivalent: number;
  readonly efficiencyPct: number;
  readonly faultToleranceDrives: number;
  readonly recordingRisk: DriveRecordingRisk;
  readonly smrDanger: SmrDangerAlert | null;
}

const RAID_MODE_MAP: Record<RaidMode, CanonicalRaidMode> = {
  raid1: "RAID1",
  raid5: "RAID5",
  raid6: "RAID6",
  raid10: "RAID10",
  shr1: "SHR1",
  shr2: "SHR2",
  zfs_raidz1: "RAIDZ1",
  zfs_raidz2: "RAIDZ2",
};

export function normalizeRaidMode(mode: RaidModeInput): CanonicalRaidMode {
  if ((CANONICAL_RAID_MODES as readonly string[]).includes(mode)) {
    return mode as CanonicalRaidMode;
  }
  return RAID_MODE_MAP[mode as RaidMode];
}

export function resolveFilesystemProfile(filesystem: FilesystemType, isSynologyDsm: boolean): FilesystemProfile {
  if (filesystem === "zfs") {
    return "zfs";
  }
  if (filesystem === "btrfs") {
    return isSynologyDsm ? "btrfs_dsm" : "btrfs_generic";
  }
  return isSynologyDsm ? "ext4_dsm" : "ext4_generic";
}

/**
 * Converts decimal Terabytes (TB, base-10) to binary Tebibytes (TiB, base-2).
 */
export function tbToTib(tb: number): number {
  return tb * TB_TO_TIB;
}

/**
 * Evaluates a drive's CMR/SMR and RAID suitability, explicitly distinguishing
 * WD Red 2/3/4/6TB EFAX (DM-SMR) from 8TB+ WD80EFAX / WD80EFPX (CMR).
 */
export function classifyDriveRecordingRisk(hdd: RefHdd): DriveRecordingRisk {
  const normalizedCode = hdd.model_code.trim().toUpperCase();
  const isWd = hdd.brand.toLowerCase().includes("western digital") || hdd.brand.toLowerCase() === "wd";
  const isWdRedSmrEfax = isWdRedSmrEfaxModel(hdd.brand, hdd.model_code, hdd.capacity_tb);
  const isWdRed8TbPlusCmr =
    isWd && normalizedCode.includes("EFAX") && hdd.capacity_tb >= 8 && hdd.recording_tech === "CMR" && hdd.raid_safe;

  const isSmr = hdd.recording_tech === "SMR" || isWdRedSmrEfax;

  if (isSmr) {
    const tlerText = hdd.has_tler_erc ? "" : " and lacks TLER/ERC error recovery control";
    return {
      isSmr: true,
      isWdRedSmrEfax,
      isWdRed8TbPlusCmr: false,
      isRaidSafe: false,
      status: "danger",
      reason: `${hdd.brand} ${hdd.model_code} (${String(hdd.capacity_tb)}TB) uses SMR shingled recording${tlerText}; multi-bay RAID/SHR/ZFS resilvering can stall and drop drives out of the array.`,
    };
  }

  if (!hdd.raid_safe) {
    return {
      isSmr: false,
      isWdRedSmrEfax: false,
      isWdRed8TbPlusCmr: false,
      isRaidSafe: false,
      status: "danger",
      reason: `${hdd.brand} ${hdd.model_code} is marked unsafe for multi-bay RAID arrays (missing TLER/ERC or desktop-class firmware).`,
    };
  }

  return {
    isSmr: false,
    isWdRedSmrEfax: false,
    isWdRed8TbPlusCmr,
    isRaidSafe: true,
    status: "safe",
    reason: null,
  };
}

function computeShrUsable(sortedEffectiveTib: readonly number[], parityCount: 1 | 2): number {
  const n = sortedEffectiveTib.length;
  if (n === 0) {
    return 0;
  }
  if (parityCount === 1 && n === 1) {
    return sortedEffectiveTib[0] ?? 0;
  }
  const minDrivesForSlice = parityCount === 1 ? 2 : 4;
  if (n < minDrivesForSlice) {
    return 0;
  }

  let usable = 0;
  let prevHeight = 0;
  for (let i = 0; i < n; i += 1) {
    const height = sortedEffectiveTib[i] ?? 0;
    const delta = height - prevHeight;
    const remainingDrives = n - i;
    if (delta > 0 && remainingDrives >= minDrivesForSlice) {
      usable += delta * (remainingDrives - parityCount);
    }
    prevHeight = height;
  }
  return usable;
}

function computeRaidUsableTib(
  effectiveDrivesTib: readonly number[],
  raidMode: CanonicalRaidMode,
): {
  readonly valid: boolean;
  readonly error: string | null;
  readonly usableTib: number;
  readonly faultTolerance: number;
} {
  const n = effectiveDrivesTib.length;
  if (n === 0) {
    return { valid: false, error: "At least 1 drive is required.", usableTib: 0, faultTolerance: 0 };
  }
  const sorted = effectiveDrivesTib.slice().sort((a, b) => a - b);
  const smallest = sorted[0] ?? 0;
  const totalSum = sorted.reduce((acc, v) => acc + v, 0);

  switch (raidMode) {
    case "RAID0":
      return { valid: true, error: null, usableTib: totalSum, faultTolerance: 0 };
    case "RAID1":
      if (n < 2) {
        return { valid: false, error: "RAID 1 requires at least 2 drives.", usableTib: 0, faultTolerance: 0 };
      }
      return { valid: true, error: null, usableTib: smallest, faultTolerance: n - 1 };
    case "RAID5":
    case "RAIDZ1":
      if (n < 3) {
        return {
          valid: false,
          error: `${raidMode} requires at least 3 drives.`,
          usableTib: 0,
          faultTolerance: 0,
        };
      }
      return { valid: true, error: null, usableTib: smallest * (n - 1), faultTolerance: 1 };
    case "RAID6":
    case "RAIDZ2":
      if (n < 4) {
        return {
          valid: false,
          error: `${raidMode} requires at least 4 drives.`,
          usableTib: 0,
          faultTolerance: 0,
        };
      }
      return { valid: true, error: null, usableTib: smallest * (n - 2), faultTolerance: 2 };
    case "RAID10":
      if (n < 4 || n % 2 !== 0) {
        return {
          valid: false,
          error: "RAID 10 requires an even number of drives (minimum 4).",
          usableTib: 0,
          faultTolerance: 0,
        };
      }
      return { valid: true, error: null, usableTib: smallest * (n / 2), faultTolerance: 1 };
    case "SHR1":
      if (n === 1) {
        return { valid: true, error: null, usableTib: smallest, faultTolerance: 0 };
      }
      return { valid: true, error: null, usableTib: computeShrUsable(sorted, 1), faultTolerance: 1 };
    case "SHR2":
      if (n < 4) {
        return { valid: false, error: "SHR-2 requires at least 4 drives.", usableTib: 0, faultTolerance: 0 };
      }
      return { valid: true, error: null, usableTib: computeShrUsable(sorted, 2), faultTolerance: 2 };
  }
}

function getFilesystemOverheadParams(
  profile: FilesystemProfile,
  zfsHeadroomPct?: number,
): { readonly systemPartitionTbPerDrive: number; readonly overheadPct: number } {
  switch (profile) {
    case "btrfs_dsm":
      return { systemPartitionTbPerDrive: DSM_SYSTEM_PARTITION_TB_PER_DRIVE, overheadPct: 0.04 };
    case "ext4_dsm":
      return { systemPartitionTbPerDrive: DSM_SYSTEM_PARTITION_TB_PER_DRIVE, overheadPct: 0.02 };
    case "btrfs_generic":
      return { systemPartitionTbPerDrive: 0, overheadPct: 0.04 };
    case "ext4_generic":
      return { systemPartitionTbPerDrive: 0, overheadPct: 0.02 };
    case "zfs":
      return { systemPartitionTbPerDrive: 0, overheadPct: zfsHeadroomPct ?? 0.15 };
  }
}

function findSafeCmrReplacement(
  unsafeHdd: RefHdd,
  availableHdds: readonly RefHdd[],
  driveCount: number,
  region: MarketRegion,
  currency: CurrencyCode,
  electricityRateOverride: number | null,
): SmrReplacementOption | null {
  const safeCandidates = availableHdds.filter(
    (candidate) => candidate.id !== unsafeHdd.id && classifyDriveRecordingRisk(candidate).isRaidSafe,
  );
  if (safeCandidates.length === 0) {
    return null;
  }

  let chosen: RefHdd | undefined;
  if (unsafeHdd.recommended_cmr_replacement_id !== null) {
    chosen = safeCandidates.find((c) => c.id === unsafeHdd.recommended_cmr_replacement_id);
  }

  if (chosen === undefined) {
    const sameCap = safeCandidates
      .filter((c) => c.capacity_tb === unsafeHdd.capacity_tb)
      .sort((a, b) => resolveRegionalPrice(a, currency) - resolveRegionalPrice(b, currency));
    chosen = sameCap[0];
  }

  if (chosen === undefined) {
    const largerOrEqual = safeCandidates
      .filter((c) => c.capacity_tb >= unsafeHdd.capacity_tb)
      .sort((a, b) => {
        if (a.capacity_tb !== b.capacity_tb) {
          return a.capacity_tb - b.capacity_tb;
        }
        return resolveRegionalPrice(a, currency) - resolveRegionalPrice(b, currency);
      });
    chosen = largerOrEqual[0] ?? safeCandidates[0];
  }

  if (chosen === undefined) {
    return null;
  }

  const unsafePrice = resolveRegionalPrice(unsafeHdd, currency);
  const safePrice = resolveRegionalPrice(chosen, currency);
  const unitPriceDelta = roundTo(safePrice - unsafePrice, currency === "JPY" ? 0 : 2);
  const totalHardwareDelta = roundTo(unitPriceDelta * driveCount, currency === "JPY" ? 0 : 2);

  // Estimate 3-year power difference (6h active / 14h idle / 4h sleep baseline) across 26,280h
  const unsafeAvgW =
    (6 * unsafeHdd.power_load_w + 14 * unsafeHdd.power_idle_w + 4 * unsafeHdd.power_idle_w * 0.25) / 24;
  const safeAvgW = (6 * chosen.power_load_w + 14 * chosen.power_idle_w + 4 * chosen.power_idle_w * 0.25) / 24;
  const kwhDelta3Yr = (safeAvgW - unsafeAvgW) * driveCount * 26.28;
  const preset = ELECTRICITY_PRESETS[region];
  const presetRateInTargetCurrency =
    preset.currency === currency ? preset.ratePerKwh : convertCurrency(preset.ratePerKwh, preset.currency, currency);
  const rate = sanitizeNonNegative(electricityRateOverride ?? presetRateInTargetCurrency, presetRateInTargetCurrency);
  const estimated3YrPowerDelta = roundTo(kwhDelta3Yr * rate, currency === "JPY" ? 0 : 2);
  const estimated3YrTcoDelta = roundTo(totalHardwareDelta + estimated3YrPowerDelta, currency === "JPY" ? 0 : 2);

  return {
    replacementHdd: chosen,
    currency,
    unitPriceDelta,
    totalHardwareDelta,
    estimated3YrPowerDelta,
    estimated3YrTcoDelta,
    note: `Replace ${String(driveCount)}x ${unsafeHdd.model_code} with CMR ${chosen.series} ${String(chosen.capacity_tb)}TB (${chosen.model_code}) for safe RAID operation.`,
  };
}

/**
 * Computes exact binary TiB usable array capacity, filesystem/OS overhead,
 * and mandatory SMR high-risk blocking alerts with safe CMR drop-in replacement deltas.
 */
export function calculateCapacityTib(input: CapacityCalculationInput): CapacityCalculationResult {
  const raidMode = normalizeRaidMode(input.raidMode);
  const safeSingleDriveTb = sanitizeNonNegative(input.hdd.capacity_tb, 0);
  const safeDriveCount = sanitizeCount(input.driveCount, 0);
  const driveCapacitiesTb =
    input.driveCapacitiesTb !== undefined && input.driveCapacitiesTb.length > 0
      ? input.driveCapacitiesTb.map((cap) => sanitizeNonNegative(cap, 0)).filter((cap) => cap > 0)
      : Array.from({ length: safeDriveCount }, () => safeSingleDriveTb).filter((cap) => cap > 0);
  const driveCount = driveCapacitiesTb.length;
  const singleDriveTb = safeSingleDriveTb;
  const singleDriveTib = tbToTib(singleDriveTb);

  const rawTotalTb = driveCapacitiesTb.reduce((acc, cap) => acc + cap, 0);
  const rawTotalTib = tbToTib(rawTotalTb);

  const safeZfsHeadroom =
    input.zfsHeadroomPct !== undefined && Number.isFinite(input.zfsHeadroomPct)
      ? Math.max(0, Math.min(0.5, input.zfsHeadroomPct))
      : undefined;
  const fsParams = getFilesystemOverheadParams(input.filesystemProfile, safeZfsHeadroom);
  const effectiveDrivesTib = driveCapacitiesTb.map((tb) =>
    Math.max(0, tbToTib(tb - fsParams.systemPartitionTbPerDrive)),
  );
  const systemPartitionOverheadTib = Math.max(0, rawTotalTib - effectiveDrivesTib.reduce((acc, v) => acc + v, 0));

  const raidCalc = computeRaidUsableTib(effectiveDrivesTib, raidMode);
  const raidUsableTib = raidCalc.valid ? raidCalc.usableTib : 0;
  const parityOverheadTib = raidCalc.valid ? Math.max(0, rawTotalTib - systemPartitionOverheadTib - raidUsableTib) : 0;
  const filesystemOverheadTib = raidUsableTib * fsParams.overheadPct;
  const usableTib = Math.max(0, raidUsableTib - filesystemOverheadTib);
  const usableTbDecimalEquivalent = usableTib / TB_TO_TIB;
  const efficiencyPct = rawTotalTib > 0 ? (usableTib / rawTotalTib) * 100 : 0;

  const recordingRisk = classifyDriveRecordingRisk(input.hdd);
  const region = input.region ?? "US";
  const currency = input.currency ?? getRegionDefaultCurrency(region);

  let smrDanger: SmrDangerAlert | null = null;
  if (driveCount >= 2 && !recordingRisk.isRaidSafe) {
    const replacement = findSafeCmrReplacement(
      input.hdd,
      input.availableHdds ?? [],
      driveCount,
      region,
      currency,
      input.electricityRateOverride ?? null,
    );
    smrDanger = {
      blocked: true,
      status: "danger",
      driveId: input.hdd.id,
      modelCode: input.hdd.model_code,
      recordingTech: input.hdd.recording_tech,
      hasTlerErc: input.hdd.has_tler_erc,
      reason: recordingRisk.reason ?? `${input.hdd.model_code} is unsuitable for multi-bay RAID arrays (${raidMode}).`,
      replacement,
    };
  }

  return {
    valid: raidCalc.valid,
    validationError: raidCalc.error,
    raidMode,
    filesystemProfile: input.filesystemProfile,
    driveCount,
    singleDriveTb: roundTo(singleDriveTb, 4),
    singleDriveTib: roundTo(singleDriveTib, 4),
    rawTotalTb: roundTo(rawTotalTb, 4),
    rawTotalTib: roundTo(rawTotalTib, 4),
    systemPartitionOverheadTib: roundTo(systemPartitionOverheadTib, 4),
    parityOverheadTib: roundTo(parityOverheadTib, 4),
    raidUsableTib: roundTo(raidUsableTib, 4),
    filesystemOverheadPct: fsParams.overheadPct,
    filesystemOverheadTib: roundTo(filesystemOverheadTib, 4),
    usableTib: roundTo(usableTib, 4),
    usableTbDecimalEquivalent: roundTo(usableTbDecimalEquivalent, 4),
    efficiencyPct: roundTo(efficiencyPct, 2),
    faultToleranceDrives: raidCalc.faultTolerance,
    recordingRisk,
    smrDanger,
  };
}
