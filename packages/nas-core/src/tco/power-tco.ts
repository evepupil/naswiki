import {
  convertCurrency,
  ELECTRICITY_PRESETS,
  type CurrencyCode,
  type MarketRegion,
  type NasModel,
  type RefHdd,
  type RefRamModule,
  type RefUpsTier,
} from "@homenas/catalog";
import {
  getRegionDefaultCurrency,
  resolveRegionalPrice,
  roundTo,
  sanitizeCount,
  sanitizeNonNegative,
} from "../common.js";
import {
  calculateCapacityTib,
  type CapacityCalculationResult,
  type FilesystemProfile,
  type RaidModeInput,
} from "./capacity-tib.js";
import { calculateUpsRuntime, type UpsRuntimeResult } from "./ups-runtime.js";

export const HOURS_PER_DAY = 24;
export const DAYS_PER_YEAR = 365;
export const TCO_YEARS = 3;
export const TCO_HOURS_3YR = HOURS_PER_DAY * DAYS_PER_YEAR * TCO_YEARS; // 26,280 hours

export const DEFAULT_NVME_IDLE_W = 0.8;
export const DEFAULT_NVME_LOAD_W = 3.5;
export const DEFAULT_NVME_SLEEP_W = 0.2;
export const DEFAULT_HDD_SLEEP_FACTOR = 0.25;

/**
 * Reference 3.5" SATA HDD power baseline used by major NAS vendors (Synology, QNAP,
 * UGREEN, TerraMaster, ASUSTOR, WD, Buffalo) when publishing fully populated chassis wattage.
 */
export const REFERENCE_POPULATED_HDD_IDLE_W = 3.4;
export const REFERENCE_POPULATED_HDD_LOAD_W = 5.3;
export const REFERENCE_POPULATED_HDD_SLEEP_W = 0.85;

export interface ChassisBasePowerWatts {
  readonly basis: "populated_drives" | "diskless";
  readonly sleepW: number;
  readonly idleW: number;
  readonly loadW: number;
}

/**
 * Resolves diskless chassis baseline wattage from published NAS specs so that adding
 * `driveCount * hddPower` never double-counts HDD wattage on populated-spec vendors.
 */
export function resolveChassisBasePowerW(nas: NasModel): ChassisBasePowerWatts {
  const rawIdleW = sanitizeNonNegative(nas.power_idle_w, 22);
  const rawLoadW = sanitizeNonNegative(nas.power_load_w, Math.max(rawIdleW + 12, 35));
  const rawSleepW = sanitizeNonNegative(nas.power_sleep_w, rawIdleW * 0.5);

  const inferredBasis: "populated_drives" | "diskless" =
    nas.power_measurement_basis ?? (nas.bays_35_sata > 0 ? "populated_drives" : "diskless");

  if (inferredBasis === "diskless" || nas.bays_35_sata <= 0) {
    return {
      basis: "diskless",
      sleepW: rawSleepW,
      idleW: rawIdleW,
      loadW: rawLoadW,
    };
  }

  const refBayCount = nas.bays_35_sata;
  const idleFloor = Math.min(rawIdleW, 6);
  const loadFloor = Math.min(rawLoadW, 12);
  const sleepFloor = Math.min(rawSleepW, 2.5);

  const idleW = Math.max(idleFloor, rawIdleW - refBayCount * REFERENCE_POPULATED_HDD_IDLE_W);
  const loadW = Math.max(loadFloor, idleW + 2, rawLoadW - refBayCount * REFERENCE_POPULATED_HDD_LOAD_W);
  const sleepW = Math.max(sleepFloor, Math.min(idleW, rawSleepW - refBayCount * REFERENCE_POPULATED_HDD_SLEEP_W));

  return {
    basis: "populated_drives",
    sleepW,
    idleW,
    loadW,
  };
}

export interface DailyDutyCycle {
  readonly activeHours: number;
  readonly idleHours: number;
  readonly sleepHours: number;
}

export type TariffMode = "flat" | "tou";

export interface ElectricityTariffConfig {
  readonly region: MarketRegion;
  readonly mode: TariffMode;
  readonly currency?: CurrencyCode;
  readonly flatRatePerKwhOverride?: number | null;
  readonly peakRatePerKwhOverride?: number | null;
  readonly offPeakRatePerKwhOverride?: number | null;
  readonly peakHoursPerDay?: number;
}

export interface PowerEstimateResult {
  readonly activeWatts: number;
  readonly idleWatts: number;
  readonly sleepWatts: number;
  readonly averageWatts: number;
  readonly dailyKwh: number;
  readonly yearlyKwh: number;
  readonly threeYearKwh: number;
  readonly dailyPeakKwh: number;
  readonly dailyOffPeakKwh: number;
  readonly effectiveRatePerKwh: number;
  readonly threeYearElectricityCost: number;
  readonly currency: CurrencyCode;
  readonly tariffMode: TariffMode;
}

export interface TcoPlanInput {
  readonly label?: string;
  readonly nas: NasModel;
  readonly hdd: RefHdd;
  readonly driveCount: number;
  readonly raidMode: RaidModeInput;
  readonly filesystemProfile: FilesystemProfile;
  readonly ramModule?: RefRamModule | null;
  readonly ramQty?: number;
  readonly nvmeCount?: number;
  readonly nvmeUnitPrice?: number;
  readonly nvmeUnitPriceCurrency?: CurrencyCode;
  readonly ups?: RefUpsTier | null;
  readonly extraUpsGearW?: number;
  readonly dutyCycle: DailyDutyCycle;
  readonly tariff: ElectricityTariffConfig;
  readonly availableHdds?: readonly RefHdd[];
  readonly chassisPriceOverride?: number | null;
  readonly hddUnitPriceOverride?: number | null;
}

export interface TcoCostBreakdown {
  readonly chassis: number;
  readonly hdds: number;
  readonly ram: number;
  readonly nvme: number;
  readonly ups: number;
  readonly power3yr: number;
  readonly totalHardware: number;
  readonly total3yrTco: number;
  readonly costPerUsableTib3yr: number | null;
}

export interface TcoPlanResult {
  readonly label: string;
  readonly nasId: string;
  readonly nasName: string;
  readonly hddId: string;
  readonly hddModelCode: string;
  readonly region: MarketRegion;
  readonly currency: CurrencyCode;
  readonly capacity: CapacityCalculationResult;
  readonly power: PowerEstimateResult;
  readonly upsRuntime: UpsRuntimeResult | null;
  readonly costs: TcoCostBreakdown;
}

export interface TcoComparisonResult {
  readonly planA: TcoPlanResult;
  readonly planB: TcoPlanResult;
  readonly currency: CurrencyCode;
  readonly totalTcoDelta: number;
  readonly hardwareDelta: number;
  readonly power3yrDelta: number;
  readonly avgPowerDeltaW: number;
  readonly usableTibDelta: number;
  readonly costPerUsableTibDelta: number | null;
  readonly winnerByTotalTco: "A" | "B" | "tie";
  readonly winnerByPower: "A" | "B" | "tie";
  readonly winnerByCostPerTib: "A" | "B" | "tie";
  readonly totalSavingsAmount: number;
  readonly powerSavingsAmount: number;
  readonly summary: string;
}

function normalizeDutyCycle(cycle: DailyDutyCycle): DailyDutyCycle {
  const active = sanitizeNonNegative(cycle.activeHours, 0);
  const idle = sanitizeNonNegative(cycle.idleHours, 0);
  const sleep = sanitizeNonNegative(cycle.sleepHours, 0);
  const sum = active + idle + sleep;
  if (sum <= 0) {
    return { activeHours: 4, idleHours: 14, sleepHours: 6 };
  }
  if (Math.abs(sum - HOURS_PER_DAY) <= 0.001) {
    return { activeHours: active, idleHours: idle, sleepHours: sleep };
  }
  const scale = HOURS_PER_DAY / sum;
  return {
    activeHours: active * scale,
    idleHours: idle * scale,
    sleepHours: sleep * scale,
  };
}

/**
 * Estimates daily active/idle/sleep weighted average power draw (chassis + HDDs + NVMe)
 * and computes 3-year (26,280 hours) electricity costs under flat or time-of-use tariffs.
 */
export function calculatePowerAndElectricity3Yr(params: {
  readonly nas: NasModel;
  readonly hdd: RefHdd;
  readonly driveCount: number;
  readonly nvmeCount?: number;
  readonly dutyCycle: DailyDutyCycle;
  readonly tariff: ElectricityTariffConfig;
}): PowerEstimateResult {
  const nvmeCount = sanitizeCount(params.nvmeCount, 0);
  const driveCount = sanitizeCount(params.driveCount, 0);
  const cycle = normalizeDutyCycle(params.dutyCycle);

  const chassisBase = resolveChassisBasePowerW(params.nas);
  const hddIdleW = sanitizeNonNegative(params.hdd.power_idle_w, 0);
  const hddLoadW = sanitizeNonNegative(params.hdd.power_load_w, hddIdleW);
  const hddSleepW = hddIdleW * DEFAULT_HDD_SLEEP_FACTOR;

  const activeWatts = chassisBase.loadW + driveCount * hddLoadW + nvmeCount * DEFAULT_NVME_LOAD_W;
  const idleWatts = chassisBase.idleW + driveCount * hddIdleW + nvmeCount * DEFAULT_NVME_IDLE_W;
  const sleepWatts = chassisBase.sleepW + driveCount * hddSleepW + nvmeCount * DEFAULT_NVME_SLEEP_W;

  const averageWatts =
    (cycle.activeHours * activeWatts + cycle.idleHours * idleWatts + cycle.sleepHours * sleepWatts) / HOURS_PER_DAY;
  const dailyKwh = (averageWatts * HOURS_PER_DAY) / 1000;
  const yearlyKwh = dailyKwh * DAYS_PER_YEAR;
  const threeYearKwh = (averageWatts * TCO_HOURS_3YR) / 1000; // averageWatts * 26.28

  const preset = ELECTRICITY_PRESETS[params.tariff.region];
  const currency = params.tariff.currency ?? preset.currency;
  const decimals = currency === "JPY" ? 0 : 2;

  const toTargetCurrency = (rateInPresetCurrency: number): number =>
    preset.currency === currency
      ? rateInPresetCurrency
      : convertCurrency(rateInPresetCurrency, preset.currency, currency);

  const flatRate = sanitizeNonNegative(
    params.tariff.flatRatePerKwhOverride ?? toTargetCurrency(preset.ratePerKwh),
    toTargetCurrency(preset.ratePerKwh),
  );
  const peakRate = sanitizeNonNegative(
    params.tariff.peakRatePerKwhOverride ?? toTargetCurrency(preset.peakRatePerKwh),
    toTargetCurrency(preset.peakRatePerKwh),
  );
  const offPeakRate = sanitizeNonNegative(
    params.tariff.offPeakRatePerKwhOverride ?? toTargetCurrency(preset.offPeakRatePerKwh),
    toTargetCurrency(preset.offPeakRatePerKwh),
  );

  let dailyPeakKwh = 0;
  let dailyOffPeakKwh = 0;
  let threeYearElectricityCost = 0;

  if (params.tariff.mode === "tou") {
    const rawPeakHours = params.tariff.peakHoursPerDay ?? 12;
    const peakHoursBudget = Math.max(0, Math.min(HOURS_PER_DAY, Number.isFinite(rawPeakHours) ? rawPeakHours : 12));
    const offPeakHoursBudget = HOURS_PER_DAY - peakHoursBudget;

    // Active workloads fall primarily into daytime peak hours; sleep falls into overnight off-peak hours.
    const activeInPeak = Math.min(cycle.activeHours, peakHoursBudget);
    const activeInOffPeak = cycle.activeHours - activeInPeak;
    const sleepInOffPeak = Math.min(cycle.sleepHours, offPeakHoursBudget);
    const sleepInPeak = cycle.sleepHours - sleepInOffPeak;
    const remainingPeak = Math.max(0, peakHoursBudget - activeInPeak - sleepInPeak);
    const idleInPeak = Math.min(cycle.idleHours, remainingPeak);
    const idleInOffPeak = cycle.idleHours - idleInPeak;

    dailyPeakKwh = (activeInPeak * activeWatts + idleInPeak * idleWatts + sleepInPeak * sleepWatts) / 1000;
    dailyOffPeakKwh = (activeInOffPeak * activeWatts + idleInOffPeak * idleWatts + sleepInOffPeak * sleepWatts) / 1000;
    threeYearElectricityCost = (dailyPeakKwh * peakRate + dailyOffPeakKwh * offPeakRate) * DAYS_PER_YEAR * TCO_YEARS;
  } else {
    dailyPeakKwh = dailyKwh;
    dailyOffPeakKwh = 0;
    threeYearElectricityCost = threeYearKwh * flatRate;
  }

  const effectiveRatePerKwh = threeYearKwh > 0 ? threeYearElectricityCost / threeYearKwh : flatRate;

  return {
    activeWatts: roundTo(activeWatts, 2),
    idleWatts: roundTo(idleWatts, 2),
    sleepWatts: roundTo(sleepWatts, 2),
    averageWatts: roundTo(averageWatts, 2),
    dailyKwh: roundTo(dailyKwh, 4),
    yearlyKwh: roundTo(yearlyKwh, 2),
    threeYearKwh: roundTo(threeYearKwh, 2),
    dailyPeakKwh: roundTo(dailyPeakKwh, 4),
    dailyOffPeakKwh: roundTo(dailyOffPeakKwh, 4),
    effectiveRatePerKwh: roundTo(effectiveRatePerKwh, 4),
    threeYearElectricityCost: roundTo(threeYearElectricityCost, decimals),
    currency,
    tariffMode: params.tariff.mode,
  };
}

/**
 * Calculates a complete 3-year 6-segment TCO plan (chassis, HDDs, RAM, NVMe, UPS,
 * 3-year electricity), usable TiB capacity, SMR risk gate, and optional UPS runtime.
 */
export function calculateTcoPlan(input: TcoPlanInput): TcoPlanResult {
  const currency = input.tariff.currency ?? getRegionDefaultCurrency(input.tariff.region);
  const decimals = currency === "JPY" ? 0 : 2;
  const driveCount = sanitizeCount(input.driveCount, 0);
  const nvmeCount = sanitizeCount(input.nvmeCount, 0);
  const ramQty = sanitizeCount(input.ramQty, 0);

  const capacityInput: {
    hdd: RefHdd;
    driveCount: number;
    raidMode: RaidModeInput;
    filesystemProfile: FilesystemProfile;
    region: MarketRegion;
    currency: CurrencyCode;
    availableHdds?: readonly RefHdd[];
    electricityRateOverride?: number | null;
  } = {
    hdd: input.hdd,
    driveCount,
    raidMode: input.raidMode,
    filesystemProfile: input.filesystemProfile,
    region: input.tariff.region,
    currency,
  };
  if (input.availableHdds !== undefined) {
    capacityInput.availableHdds = input.availableHdds;
  }
  if (input.tariff.flatRatePerKwhOverride !== undefined) {
    capacityInput.electricityRateOverride = input.tariff.flatRatePerKwhOverride;
  }
  const capacity = calculateCapacityTib(capacityInput);

  const power = calculatePowerAndElectricity3Yr({
    nas: input.nas,
    hdd: input.hdd,
    driveCount,
    nvmeCount,
    dutyCycle: input.dutyCycle,
    tariff: { ...input.tariff, currency },
  });

  const chassis = roundTo(
    sanitizeNonNegative(input.chassisPriceOverride ?? resolveRegionalPrice(input.nas, currency), 0),
    decimals,
  );
  const hddUnit = sanitizeNonNegative(input.hddUnitPriceOverride ?? resolveRegionalPrice(input.hdd, currency), 0);
  const hdds = roundTo(hddUnit * driveCount, decimals);
  const ramUnit =
    input.ramModule !== undefined && input.ramModule !== null
      ? sanitizeNonNegative(resolveRegionalPrice(input.ramModule, currency), 0)
      : 0;
  const ram = roundTo(ramUnit * ramQty, decimals);

  const rawNvmeUnit = sanitizeNonNegative(input.nvmeUnitPrice, 0);
  const nvmeSourceCurrency = input.nvmeUnitPriceCurrency ?? "USD";
  const nvmeUnitConverted = rawNvmeUnit > 0 ? convertCurrency(rawNvmeUnit, nvmeSourceCurrency, currency) : 0;
  const nvme = roundTo(nvmeUnitConverted * nvmeCount, decimals);

  const upsCost =
    input.ups !== undefined && input.ups !== null
      ? roundTo(sanitizeNonNegative(resolveRegionalPrice(input.ups, currency), 0), decimals)
      : 0;
  const power3yr = sanitizeNonNegative(power.threeYearElectricityCost, 0);
  const totalHardware = roundTo(chassis + hdds + ram + nvme + upsCost, decimals);
  const total3yrTco = roundTo(totalHardware + power3yr, decimals);
  const costPerUsableTib3yr = capacity.usableTib > 0 ? roundTo(total3yrTco / capacity.usableTib, decimals) : null;

  const chassisBase = resolveChassisBasePowerW(input.nas);
  const upsRuntime =
    input.ups !== undefined && input.ups !== null
      ? calculateUpsRuntime({
          ups: input.ups,
          nasLoadW: chassisBase.loadW,
          driveCount,
          hddLoadW: input.hdd.power_load_w,
          nvmeCount,
          extraGearW: sanitizeNonNegative(input.extraUpsGearW, 0),
        })
      : null;

  return {
    label: input.label ?? input.nas.full_name,
    nasId: input.nas.id,
    nasName: input.nas.full_name,
    hddId: input.hdd.id,
    hddModelCode: input.hdd.model_code,
    region: input.tariff.region,
    currency,
    capacity,
    power,
    upsRuntime,
    costs: {
      chassis,
      hdds,
      ram,
      nvme,
      ups: upsCost,
      power3yr,
      totalHardware,
      total3yrTco,
      costPerUsableTib3yr,
    },
  };
}

function decideLowerWinner(valA: number, valB: number, epsilon = 0.01): "A" | "B" | "tie" {
  if (Math.abs(valA - valB) <= epsilon) {
    return "tie";
  }
  return valA < valB ? "A" : "B";
}

/**
 * Compares two 3-year TCO plans side-by-side and reports total TCO delta,
 * electricity delta, cost-per-usable-TiB delta, and category winners.
 */
export function compareTcoPlans(planA: TcoPlanResult, planB: TcoPlanResult): TcoComparisonResult {
  const currency = planA.currency;
  const decimals = currency === "JPY" ? 0 : 2;
  const conv = (amount: number): number =>
    planB.currency === currency ? amount : convertCurrency(amount, planB.currency, currency);

  const bTotalTco = conv(planB.costs.total3yrTco);
  const bHardware = conv(planB.costs.totalHardware);
  const bPower3yr = conv(planB.costs.power3yr);
  const bPerTib = planB.costs.costPerUsableTib3yr !== null ? conv(planB.costs.costPerUsableTib3yr) : null;

  const totalTcoDelta = roundTo(planA.costs.total3yrTco - bTotalTco, decimals);
  const hardwareDelta = roundTo(planA.costs.totalHardware - bHardware, decimals);
  const power3yrDelta = roundTo(planA.costs.power3yr - bPower3yr, decimals);
  const avgPowerDeltaW = roundTo(planA.power.averageWatts - planB.power.averageWatts, 2);
  const usableTibDelta = roundTo(planA.capacity.usableTib - planB.capacity.usableTib, 4);
  const costPerUsableTibDelta =
    planA.costs.costPerUsableTib3yr !== null && bPerTib !== null
      ? roundTo(planA.costs.costPerUsableTib3yr - bPerTib, decimals)
      : null;

  const winnerByTotalTco = decideLowerWinner(planA.costs.total3yrTco, bTotalTco);
  const winnerByPower = decideLowerWinner(planA.costs.power3yr, bPower3yr);
  const winnerByCostPerTib =
    planA.costs.costPerUsableTib3yr !== null && bPerTib !== null
      ? decideLowerWinner(planA.costs.costPerUsableTib3yr, bPerTib)
      : "tie";

  const totalSavingsAmount = roundTo(Math.abs(totalTcoDelta), decimals);
  const powerSavingsAmount = roundTo(Math.abs(power3yrDelta), decimals);

  const summary =
    winnerByTotalTco === "tie"
      ? `${planA.label} and ${planB.label} tie on 3-year total cost (${String(planA.costs.total3yrTco)} ${currency}).`
      : `${winnerByTotalTco === "A" ? planA.label : planB.label} saves ${String(totalSavingsAmount)} ${currency} over 3 years (${winnerByPower === "tie" ? "same electricity cost" : `${winnerByPower === "A" ? planA.label : planB.label} saves ${String(powerSavingsAmount)} ${currency} on electricity`}).`;

  return {
    planA,
    planB,
    currency,
    totalTcoDelta,
    hardwareDelta,
    power3yrDelta,
    avgPowerDeltaW,
    usableTibDelta,
    costPerUsableTibDelta,
    winnerByTotalTco,
    winnerByPower,
    winnerByCostPerTib,
    totalSavingsAmount,
    powerSavingsAmount,
    summary,
  };
}
