import {
  CURRENCY_CODES,
  ELECTRICITY_PRESETS,
  type CalcPreset,
  type CpuProfile,
  type CurrencyCode,
  type MarketRegion,
  type NasModel,
  type RefHdd,
} from "@homenas/catalog";
import {
  DEFAULT_TCO_STATE,
  calculateTcoPlan,
  clampRamQuantityToSlots,
  compareTcoPlans,
  decodeTcoState,
  evaluateDriveLock,
  getMemoryUpgradeConstraints,
  gradeTranscode,
  resolveFilesystemProfile,
  type DriveLockEvalResult,
  type TcoComparisonResult,
  type TcoScenarioShareState,
  type TcoShareState,
  type TranscodeGradeResult,
} from "@homenas/nas-core";
import {
  getCalcPresetById,
  getCpuProfileById,
  getHddById,
  getM2SlotsForNas,
  getNasModelById,
  getRamModuleById,
  getUpsTierById,
  nasModels,
  refHdds,
} from "@/lib/catalog-data";

export interface ParsedTcoQueryResult {
  readonly state: TcoShareState;
  readonly activePresetId: string | null;
  readonly recoveredFromInvalid: boolean;
  readonly hadQueryParams: boolean;
  readonly hasExplicitRegion: boolean;
  readonly explicitCurrency: CurrencyCode | null;
}

export interface EvaluatedTcoWorkbench {
  readonly comparison: TcoComparisonResult;
  readonly nasA: NasModel;
  readonly nasB: NasModel;
  readonly hddA: RefHdd;
  readonly hddB: RefHdd;
  readonly cpuA: CpuProfile | null;
  readonly cpuB: CpuProfile | null;
  readonly transcodeA: TranscodeGradeResult | null;
  readonly transcodeB: TranscodeGradeResult | null;
  readonly driveLockA: DriveLockEvalResult;
  readonly driveLockB: DriveLockEvalResult;
  readonly m2LanesSummaryA: string;
  readonly m2LanesSummaryB: string;
  readonly ramLimitSummaryA: string;
  readonly ramLimitSummaryB: string;
}

function clampScenarioRam(scenario: TcoScenarioShareState): TcoScenarioShareState {
  const nas = getNasModelById(scenario.nasId);
  if (nas === undefined) {
    return scenario;
  }
  const constraints = getMemoryUpgradeConstraints(nas);
  if (constraints.isStockMaxedOut || scenario.ramId === null) {
    return {
      ...scenario,
      ramId: constraints.isStockMaxedOut ? null : scenario.ramId,
      ramQty: 0,
    };
  }
  return {
    ...scenario,
    ramQty: clampRamQuantityToSlots(nas, scenario.ramQty),
  };
}

export function presetToTcoShareState(preset: CalcPreset): TcoShareState {
  return {
    region: preset.region,
    tariffMode: "flat",
    flatRateOverride: preset.electricity_rate_override,
    peakRateOverride: null,
    offPeakRateOverride: null,
    activeHours: preset.daily_active_hours,
    idleHours: preset.daily_idle_hours,
    sleepHours: preset.daily_sleep_hours,
    scenarioA: clampScenarioRam({
      nasId: preset.scenario_a.nas_id,
      hddId: preset.scenario_a.hdd_id,
      driveCount: preset.scenario_a.drive_count,
      raidMode: preset.scenario_a.raid_mode,
      filesystem: preset.scenario_a.filesystem,
      ramId: preset.scenario_a.ram_id,
      ramQty: preset.scenario_a.ram_qty,
      nvmeCount: preset.scenario_a.nvme_count,
      nvmeUnitUsd: preset.scenario_a.nvme_unit_usd,
      upsId: preset.scenario_a.ups_id,
    }),
    scenarioB: clampScenarioRam({
      nasId: preset.scenario_b.nas_id,
      hddId: preset.scenario_b.hdd_id,
      driveCount: preset.scenario_b.drive_count,
      raidMode: preset.scenario_b.raid_mode,
      filesystem: preset.scenario_b.filesystem,
      ramId: preset.scenario_b.ram_id,
      ramQty: preset.scenario_b.ram_qty,
      nvmeCount: preset.scenario_b.nvme_count,
      nvmeUnitUsd: preset.scenario_b.nvme_unit_usd,
      upsId: preset.scenario_b.ups_id,
    }),
  };
}

function validateScenarioEntities(
  scenario: TcoScenarioShareState,
  fallback: TcoScenarioShareState,
): { readonly scenario: TcoScenarioShareState; readonly invalid: boolean } {
  let invalid = false;

  const nas = getNasModelById(scenario.nasId);
  const nasId = nas !== undefined ? nas.id : fallback.nasId;
  if (nas === undefined) {
    invalid = true;
  }

  const hdd = getHddById(scenario.hddId);
  const hddId = hdd !== undefined ? hdd.id : fallback.hddId;
  if (hdd === undefined) {
    invalid = true;
  }

  let ramId = scenario.ramId;
  let ramQty = scenario.ramQty;
  if (ramId !== null && getRamModuleById(ramId) === undefined) {
    ramId = fallback.ramId;
    ramQty = fallback.ramQty;
    invalid = true;
  }

  let upsId = scenario.upsId;
  if (upsId !== null && getUpsTierById(upsId) === undefined) {
    upsId = fallback.upsId;
    invalid = true;
  }

  return {
    scenario: clampScenarioRam({
      ...scenario,
      nasId,
      hddId,
      ramId,
      ramQty,
      upsId,
    }),
    invalid,
  };
}

/**
 * Decodes either shorthand (?a=<nasA>&b=<nasB>), ?preset=<id>, or full encodeTcoState
 * URL query strings, validating all entity slugs against catalog data with safe fallback.
 */
export function parseTcoQueryString(search: string, defaultRegion?: MarketRegion): ParsedTcoQueryResult {
  const baseState: TcoShareState =
    defaultRegion !== undefined ? { ...DEFAULT_TCO_STATE, region: defaultRegion } : DEFAULT_TCO_STATE;

  const trimmed = search.trim();
  const queryPart = trimmed.startsWith("?") ? trimmed.slice(1) : trimmed;
  if (queryPart.length === 0) {
    return {
      state: baseState,
      activePresetId: defaultRegion === undefined || defaultRegion === "DE" ? "ds925-plus-vs-dxp4800-plus-de" : null,
      recoveredFromInvalid: false,
      hadQueryParams: false,
      hasExplicitRegion: false,
      explicitCurrency: null,
    };
  }

  // Detect malformed percent encoding early
  if (/%(?![0-9a-fA-F]{2})/.test(queryPart)) {
    return {
      state: baseState,
      activePresetId: null,
      recoveredFromInvalid: true,
      hadQueryParams: true,
      hasExplicitRegion: false,
      explicitCurrency: null,
    };
  }

  const rawParams = new URLSearchParams(queryPart);
  const rawCur = rawParams.get("cur");
  const explicitCurrency =
    rawCur !== null && (CURRENCY_CODES as readonly string[]).includes(rawCur) ? (rawCur as CurrencyCode) : null;

  const presetParam = rawParams.get("preset");
  if (presetParam !== null && presetParam.length > 0) {
    const preset = getCalcPresetById(presetParam);
    if (preset !== undefined) {
      return {
        state: presetToTcoShareState(preset),
        activePresetId: preset.id,
        recoveredFromInvalid: false,
        hadQueryParams: true,
        hasExplicitRegion: true,
        explicitCurrency,
      };
    }
    return {
      state: baseState,
      activePresetId: null,
      recoveredFromInvalid: true,
      hadQueryParams: true,
      hasExplicitRegion: false,
      explicitCurrency: null,
    };
  }

  const hasExplicitRegion = rawParams.has("reg");

  // Normalize shorthand ?a=<nasA>&b=<nasB> to a_nas / b_nas for decodeTcoState
  const normalized = new URLSearchParams(rawParams.toString());
  const shortA = normalized.get("a");
  const shortB = normalized.get("b");
  if (shortA !== null && !normalized.has("a_nas")) {
    normalized.set("a_nas", shortA);
  }
  if (shortB !== null && !normalized.has("b_nas")) {
    normalized.set("b_nas", shortB);
  } else if (
    shortA !== null &&
    shortB === null &&
    !normalized.has("b_nas") &&
    shortA === DEFAULT_TCO_STATE.scenarioB.nasId
  ) {
    // Avoid Plan A === Plan B self-comparison when entering via /tco-calculator/?a=<defaultPlanB>
    normalized.set("b_nas", DEFAULT_TCO_STATE.scenarioA.nasId);
  }

  const decoded = decodeTcoState(normalized);
  const checkedA = validateScenarioEntities(decoded.state.scenarioA, DEFAULT_TCO_STATE.scenarioA);
  const checkedB = validateScenarioEntities(decoded.state.scenarioB, DEFAULT_TCO_STATE.scenarioB);
  const recovered = decoded.recoveredFromInvalid || checkedA.invalid || checkedB.invalid;

  return {
    state: {
      ...decoded.state,
      region: hasExplicitRegion ? decoded.state.region : baseState.region,
      scenarioA: checkedA.scenario,
      scenarioB: checkedB.scenario,
    },
    activePresetId: null,
    recoveredFromInvalid: recovered,
    hadQueryParams: true,
    hasExplicitRegion,
    explicitCurrency,
  };
}

export function formatM2LanesSummary(driveLock: DriveLockEvalResult): string {
  const analysis = driveLock.m2SlotAnalysis;
  if (analysis.slotCount === 0) {
    return "No onboard M.2";
  }
  if (analysis.isAsymmetric) {
    return analysis.slots.map((s) => `S${String(s.slotIndex)}: ${s.label.replace(/\s*\(~.*?\)/, "")}`).join(" / ");
  }
  const first = analysis.slots[0];
  if (first === undefined) {
    return `${String(analysis.slotCount)}× M.2`;
  }
  return `${String(analysis.slotCount)}× ${first.label.replace(/\s*\(~.*?\)/, "")}`;
}

export function formatRamLimitSummary(nas: NasModel): string {
  const official = `${String(nas.ram_official_max_gb)} GB`;
  const community =
    nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb
      ? ` / ${String(nas.ram_community_max_gb)} GB`
      : "";
  const slots =
    nas.ram_form_factor === "soldered_only"
      ? "soldered"
      : `${String(nas.ram_slots_total)} ${nas.ram_slots_total === 1 ? "slot" : "slots"}`;
  const ecc = nas.ram_ecc_supported ? " · ECC" : "";
  return `${official}${community} (${slots}${ecc})`;
}

export function evaluateTcoWorkbench(
  state: TcoShareState,
  extraOptions?: {
    readonly peakHoursPerDay?: number;
    readonly extraUpsGearW?: number;
    readonly currencyOverride?: CurrencyCode;
  },
): EvaluatedTcoWorkbench {
  const fallbackNasA = getNasModelById(DEFAULT_TCO_STATE.scenarioA.nasId) ?? nasModels[0]!;
  const fallbackNasB = getNasModelById(DEFAULT_TCO_STATE.scenarioB.nasId) ?? nasModels[1] ?? fallbackNasA;
  const fallbackHdd = getHddById(DEFAULT_TCO_STATE.scenarioA.hddId) ?? refHdds[0]!;

  const nasA = getNasModelById(state.scenarioA.nasId) ?? fallbackNasA;
  const nasB = getNasModelById(state.scenarioB.nasId) ?? fallbackNasB;
  const hddA = getHddById(state.scenarioA.hddId) ?? fallbackHdd;
  const hddB = getHddById(state.scenarioB.hddId) ?? fallbackHdd;

  const ramConstraintsA = getMemoryUpgradeConstraints(nasA);
  const ramConstraintsB = getMemoryUpgradeConstraints(nasB);
  const ramA =
    !ramConstraintsA.isStockMaxedOut && state.scenarioA.ramId !== null
      ? (getRamModuleById(state.scenarioA.ramId) ?? null)
      : null;
  const ramB =
    !ramConstraintsB.isStockMaxedOut && state.scenarioB.ramId !== null
      ? (getRamModuleById(state.scenarioB.ramId) ?? null)
      : null;
  const ramQtyA = ramA !== null ? clampRamQuantityToSlots(nasA, state.scenarioA.ramQty) : 0;
  const ramQtyB = ramB !== null ? clampRamQuantityToSlots(nasB, state.scenarioB.ramQty) : 0;

  const upsA = state.scenarioA.upsId !== null ? (getUpsTierById(state.scenarioA.upsId) ?? null) : null;
  const upsB = state.scenarioB.upsId !== null ? (getUpsTierById(state.scenarioB.upsId) ?? null) : null;

  const activeCurrency = extraOptions?.currencyOverride ?? ELECTRICITY_PRESETS[state.region].currency;
  const tariff = {
    region: state.region,
    mode: state.tariffMode,
    currency: activeCurrency,
    flatRatePerKwhOverride: state.flatRateOverride,
    peakRatePerKwhOverride: state.peakRateOverride,
    offPeakRatePerKwhOverride: state.offPeakRateOverride,
    peakHoursPerDay: extraOptions?.peakHoursPerDay ?? 12,
  };

  const dutyCycle = {
    activeHours: state.activeHours,
    idleHours: state.idleHours,
    sleepHours: state.sleepHours,
  };

  const extraUpsGearW = extraOptions?.extraUpsGearW ?? 0;

  const planA = calculateTcoPlan({
    label: nasA.full_name,
    nas: nasA,
    hdd: hddA,
    driveCount: state.scenarioA.driveCount,
    raidMode: state.scenarioA.raidMode,
    filesystemProfile: resolveFilesystemProfile(state.scenarioA.filesystem, nasA.brand_id === "synology"),
    ramModule: ramA,
    ramQty: ramQtyA,
    nvmeCount: state.scenarioA.nvmeCount,
    nvmeUnitPrice: state.scenarioA.nvmeUnitUsd,
    nvmeUnitPriceCurrency: activeCurrency,
    ups: upsA,
    extraUpsGearW,
    dutyCycle,
    tariff,
    availableHdds: refHdds,
  });

  const planB = calculateTcoPlan({
    label: nasB.full_name,
    nas: nasB,
    hdd: hddB,
    driveCount: state.scenarioB.driveCount,
    raidMode: state.scenarioB.raidMode,
    filesystemProfile: resolveFilesystemProfile(state.scenarioB.filesystem, nasB.brand_id === "synology"),
    ramModule: ramB,
    ramQty: ramQtyB,
    nvmeCount: state.scenarioB.nvmeCount,
    nvmeUnitPrice: state.scenarioB.nvmeUnitUsd,
    nvmeUnitPriceCurrency: activeCurrency,
    ups: upsB,
    extraUpsGearW,
    dutyCycle,
    tariff,
    availableHdds: refHdds,
  });

  const comparison = compareTcoPlans(planA, planB);

  const cpuA = getCpuProfileById(nasA.cpu_id) ?? null;
  const cpuB = getCpuProfileById(nasB.cpu_id) ?? null;
  const transcodeA = cpuA !== null ? gradeTranscode(cpuA, { required4kStreams: 1 }) : null;
  const transcodeB = cpuB !== null ? gradeTranscode(cpuB, { required4kStreams: 1 }) : null;

  const driveLockA = evaluateDriveLock(nasA, getM2SlotsForNas(nasA.id));
  const driveLockB = evaluateDriveLock(nasB, getM2SlotsForNas(nasB.id));

  return {
    comparison,
    nasA,
    nasB,
    hddA,
    hddB,
    cpuA,
    cpuB,
    transcodeA,
    transcodeB,
    driveLockA,
    driveLockB,
    m2LanesSummaryA: formatM2LanesSummary(driveLockA),
    m2LanesSummaryB: formatM2LanesSummary(driveLockB),
    ramLimitSummaryA: formatRamLimitSummary(nasA),
    ramLimitSummaryB: formatRamLimitSummary(nasB),
  };
}

/**
 * Keeps active + idle + sleep hours cleanly balanced to 24h whenever the user adjusts one slider.
 */
export function rebalanceDutyCycle(
  field: "activeHours" | "idleHours" | "sleepHours",
  rawNext: number,
  current: { readonly activeHours: number; readonly idleHours: number; readonly sleepHours: number },
): { readonly activeHours: number; readonly idleHours: number; readonly sleepHours: number } {
  const clamped = Math.max(0, Math.min(24, Math.round(rawNext)));
  const remaining = 24 - clamped;

  if (field === "activeHours") {
    const idle = Math.min(current.idleHours, remaining);
    const sleep = Math.max(0, remaining - idle);
    return { activeHours: clamped, idleHours: idle, sleepHours: sleep };
  }
  if (field === "idleHours") {
    const active = Math.min(current.activeHours, remaining);
    const sleep = Math.max(0, remaining - active);
    return { activeHours: active, idleHours: clamped, sleepHours: sleep };
  }
  const active = Math.min(current.activeHours, remaining);
  const idle = Math.max(0, remaining - active);
  return { activeHours: active, idleHours: idle, sleepHours: clamped };
}

const CURRENCY_SYM: Readonly<Record<CurrencyCode, string>> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  CNY: "¥",
};

export const REGION_ELECTRICITY_PILLS: readonly {
  readonly region: MarketRegion;
  readonly shortLabel: string;
}[] = (["US", "DE", "EU", "UK", "JP"] as const).map((region) => {
  const preset = ELECTRICITY_PRESETS[region];
  const rateStr = preset.currency === "JPY" ? String(preset.ratePerKwh) : preset.ratePerKwh.toFixed(2);
  return {
    region,
    shortLabel: `${region} ${CURRENCY_SYM[preset.currency]}${rateStr}`,
  };
});
