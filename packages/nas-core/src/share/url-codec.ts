import {
  CURRENCY_CODES,
  FILESYSTEM_TYPES,
  MARKET_REGIONS,
  RAID_MODES,
  SLUG_RE,
  type CurrencyCode,
  type FilesystemType,
  type MarketRegion,
  type RaidMode,
} from "@homenas/catalog";
import { SYNOLOGY_ECOSYSTEM_DEPENDENCIES, type SynologyEcosystemDependency } from "../migration/synology-migrator.js";
import type { DriveFreedomPolicy } from "../screener/drive-lock-eval.js";
import type {
  NetworkRequirement,
  NoisePreset,
  ScreenerConstraints,
  StorageTypeFilter,
} from "../screener/screener-engine.js";
import type { TariffMode } from "../tco/power-tco.js";

export interface DecodedShareState<T> {
  readonly state: T;
  readonly recoveredFromInvalid: boolean;
  readonly invalidParams: readonly string[];
}

export interface TcoScenarioShareState {
  readonly nasId: string;
  readonly hddId: string;
  readonly driveCount: number;
  readonly raidMode: RaidMode;
  readonly filesystem: FilesystemType;
  readonly ramId: string | null;
  readonly ramQty: number;
  readonly nvmeCount: number;
  readonly nvmeUnitUsd: number;
  readonly upsId: string | null;
}

export interface TcoShareState {
  readonly region: MarketRegion;
  readonly tariffMode: TariffMode;
  readonly flatRateOverride: number | null;
  readonly peakRateOverride: number | null;
  readonly offPeakRateOverride: number | null;
  readonly peakHoursPerDay?: number;
  readonly extraUpsGearW?: number;
  readonly activeHours: number;
  readonly idleHours: number;
  readonly sleepHours: number;
  readonly scenarioA: TcoScenarioShareState;
  readonly scenarioB: TcoScenarioShareState;
}

export interface MigrationShareState {
  readonly sourceNasId: string;
  readonly candidateNasIds: readonly string[];
  readonly dependencies: readonly SynologyEcosystemDependency[];
  readonly existingDataTb: number;
  readonly hasSpareBackupDrives: boolean;
  readonly willingToRunScript: boolean;
  readonly region: MarketRegion;
}

export const DEFAULT_SCREENER_STATE: ScreenerConstraints = {
  required4kStreams: 2,
  requiresSubtitleBurnIn: false,
  requiresAv1Decode: false,
  requiresHdrToneMapping: true,
  requiresImmichAi: false,
  heavyDockerOrVm: false,
  minRamGb: 8,
  requireEccRam: false,
  allowUnofficialRam: true,
  driveFreedom: "require_open_sata",
  allowDriveLockScript: false,
  minNetwork: "2.5g",
  noisePreset: "living_room",
  minBays: 0,
  maxBays: 12,
  storageType: "any",
  maxBudget: null,
  budgetCurrency: "USD",
};

/** Default TCO fallback: DS925+ vs DXP4800 Plus under German €0.38/kWh electricity pricing. */
export const DEFAULT_TCO_STATE: TcoShareState = {
  region: "DE",
  tariffMode: "flat",
  flatRateOverride: null,
  peakRateOverride: null,
  offPeakRateOverride: null,
  peakHoursPerDay: 12,
  extraUpsGearW: 0,
  activeHours: 4,
  idleHours: 14,
  sleepHours: 6,
  scenarioA: {
    nasId: "synology-ds925-plus",
    hddId: "wd-red-plus-8tb-wd80efpx",
    driveCount: 4,
    raidMode: "shr1",
    filesystem: "btrfs",
    ramId: "kingston-16gb-ddr4-2666-ecc-sodimm",
    ramQty: 1,
    nvmeCount: 0,
    nvmeUnitUsd: 0,
    upsId: "ups-tier-850va",
  },
  scenarioB: {
    nasId: "ugreen-dxp4800-plus",
    hddId: "wd-red-plus-8tb-wd80efpx",
    driveCount: 4,
    raidMode: "raid5",
    filesystem: "btrfs",
    ramId: "crucial-16gb-ddr5-4800-sodimm",
    ramQty: 1,
    nvmeCount: 2,
    nvmeUnitUsd: 75,
    upsId: "ups-tier-850va",
  },
};

export const DEFAULT_MIGRATION_STATE: MigrationShareState = {
  sourceNasId: "synology-ds920-plus",
  candidateNasIds: ["synology-ds925-plus", "ugreen-dxp4800-plus", "terramaster-f4-424-pro"],
  dependencies: ["shr_mixed_drives", "plex_4k_hw_transcode"],
  existingDataTb: 16,
  hasSpareBackupDrives: false,
  willingToRunScript: false,
  region: "US",
};

const DRIVE_FREEDOM_SHORT: Record<DriveFreedomPolicy, string> = {
  allow_vendor_lock: "av",
  require_open_sata: "os",
  require_open_m2_no_script: "om",
};
const SHORT_TO_DRIVE_FREEDOM: Record<string, DriveFreedomPolicy> = {
  av: "allow_vendor_lock",
  os: "require_open_sata",
  om: "require_open_m2_no_script",
};

const NETWORK_SHORT: Record<NetworkRequirement, string> = {
  "1g": "1g",
  "2.5g": "2.5g",
  "10g_native": "10g",
  "10g_or_pcie": "10gp",
};
const SHORT_TO_NETWORK: Record<string, NetworkRequirement> = {
  "1g": "1g",
  "2.5g": "2.5g",
  "10g": "10g_native",
  "10gp": "10g_or_pcie",
};

const NOISE_SHORT: Record<NoisePreset, string> = {
  bedroom: "bed",
  living_room: "liv",
  unlimited: "any",
};
const SHORT_TO_NOISE: Record<string, NoisePreset> = {
  bed: "bedroom",
  liv: "living_room",
  any: "unlimited",
};

const STORAGE_TYPE_SHORT: Record<StorageTypeFilter, string> = {
  any: "any",
  hdd: "hdd",
  all_flash: "af",
};
const SHORT_TO_STORAGE_TYPE: Record<string, StorageTypeFilter> = {
  any: "any",
  hdd: "hdd",
  af: "all_flash",
  all_flash: "all_flash",
};

const DEP_SHORT: Record<SynologyEcosystemDependency, string> = {
  shr_mixed_drives: "shr",
  synology_photos: "pho",
  active_backup: "abb",
  surveillance_station: "sur",
  hyper_backup: "hyp",
  plex_4k_hw_transcode: "plx",
  docker_files_only: "doc",
};
const SHORT_TO_DEP: Record<string, SynologyEcosystemDependency> = {
  shr: "shr_mixed_drives",
  pho: "synology_photos",
  abb: "active_backup",
  sur: "surveillance_station",
  hyp: "hyper_backup",
  plx: "plex_4k_hw_transcode",
  doc: "docker_files_only",
};

function toSearchParams(input: string | URLSearchParams): {
  readonly params: URLSearchParams;
  readonly malformed: boolean;
} {
  if (input instanceof URLSearchParams) {
    return { params: input, malformed: false };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { params: new URLSearchParams(), malformed: false };
  }
  const queryPart = trimmed.includes("?") ? trimmed.slice(trimmed.indexOf("?") + 1) : trimmed;
  // Detect truncated/malformed percent escapes like "%ZZ"
  if (/%(?![0-9a-fA-F]{2})/.test(queryPart)) {
    return { params: new URLSearchParams(), malformed: true };
  }
  return { params: new URLSearchParams(queryPart), malformed: false };
}

function parseBoolParam(params: URLSearchParams, key: string, fallback: boolean, invalidParams: string[]): boolean {
  const raw = params.get(key);
  if (raw === null) {
    return fallback;
  }
  if (raw === "1" || raw === "true") {
    return true;
  }
  if (raw === "0" || raw === "false") {
    return false;
  }
  invalidParams.push(key);
  return fallback;
}

function parseIntParam(
  params: URLSearchParams,
  key: string,
  min: number,
  max: number,
  fallback: number,
  invalidParams: string[],
): number {
  const raw = params.get(key);
  if (raw === null) {
    return fallback;
  }
  if (!/^-?\d+$/.test(raw)) {
    invalidParams.push(key);
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    invalidParams.push(key);
    return fallback;
  }
  return parsed;
}

function parseNumberParam(
  params: URLSearchParams,
  key: string,
  min: number,
  max: number,
  fallback: number,
  invalidParams: string[],
): number {
  const raw = params.get(key);
  if (raw === null) {
    return fallback;
  }
  const parsed = Number(raw);
  if (raw.trim().length === 0 || !Number.isFinite(parsed) || parsed < min || parsed > max) {
    invalidParams.push(key);
    return fallback;
  }
  return parsed;
}

function parseOptionalPositiveNumber(
  params: URLSearchParams,
  key: string,
  max: number,
  fallback: number | null,
  invalidParams: string[],
): number | null {
  const raw = params.get(key);
  if (raw === null || raw === "") {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > max) {
    invalidParams.push(key);
    return fallback;
  }
  return parsed;
}

function parseSlugParam(params: URLSearchParams, key: string, fallback: string, invalidParams: string[]): string {
  const raw = params.get(key);
  if (raw === null) {
    return fallback;
  }
  if (!SLUG_RE.test(raw) || raw.length > 120) {
    invalidParams.push(key);
    return fallback;
  }
  return raw;
}

function parseOptionalSlugParam(
  params: URLSearchParams,
  key: string,
  fallback: string | null,
  invalidParams: string[],
): string | null {
  const raw = params.get(key);
  if (raw === null) {
    return fallback;
  }
  if (raw === "" || raw === "none") {
    return null;
  }
  if (!SLUG_RE.test(raw) || raw.length > 120) {
    invalidParams.push(key);
    return fallback;
  }
  return raw;
}

function parseEnumParam<T extends string>(
  params: URLSearchParams,
  key: string,
  allowed: readonly T[],
  fallback: T,
  invalidParams: string[],
): T {
  const raw = params.get(key);
  if (raw === null) {
    return fallback;
  }
  if ((allowed as readonly string[]).includes(raw)) {
    return raw as T;
  }
  invalidParams.push(key);
  return fallback;
}

export function encodeScreenerState(state: ScreenerConstraints): string {
  const params = new URLSearchParams();
  params.set("s4k", String(Math.max(0, Math.min(16, Math.floor(state.required4kStreams)))));
  if (state.requiresSubtitleBurnIn === true) {
    params.set("sub", "1");
  }
  if (state.requiresAv1Decode === true) {
    params.set("av1", "1");
  }
  if (state.requiresHdrToneMapping === false) {
    params.set("hdr", "0");
  }
  if (state.requiresImmichAi === true) {
    params.set("imm", "1");
  }
  if (state.heavyDockerOrVm === true) {
    params.set("vm", "1");
  }
  if (state.minRamGb !== undefined && state.minRamGb > 0) {
    params.set("ram", String(state.minRamGb));
  }
  if (state.requireEccRam === true) {
    params.set("ecc", "1");
  }
  if (state.allowUnofficialRam === false) {
    params.set("uram", "0");
  }
  params.set("dl", DRIVE_FREEDOM_SHORT[state.driveFreedom]);
  if (state.allowDriveLockScript === true) {
    params.set("scr", "1");
  }
  params.set("net", NETWORK_SHORT[state.minNetwork]);
  params.set("noi", NOISE_SHORT[state.noisePreset ?? "unlimited"]);
  if (state.minBays !== undefined) {
    params.set("nb", String(state.minBays));
  }
  if (state.maxBays !== undefined) {
    params.set("xb", String(state.maxBays));
  }
  if (state.storageType !== undefined && state.storageType !== "any") {
    params.set("st", STORAGE_TYPE_SHORT[state.storageType]);
  }
  if (state.maxBudget !== undefined && state.maxBudget !== null) {
    params.set("bud", String(state.maxBudget));
  }
  if (state.budgetCurrency !== undefined) {
    params.set("cur", state.budgetCurrency);
  }
  return params.toString();
}

export function decodeScreenerState(query: string | URLSearchParams): DecodedShareState<ScreenerConstraints> {
  const { params, malformed } = toSearchParams(query);
  if (malformed) {
    return {
      state: DEFAULT_SCREENER_STATE,
      recoveredFromInvalid: true,
      invalidParams: ["query"],
    };
  }

  const invalidParams: string[] = [];
  const required4kStreams = parseIntParam(
    params,
    "s4k",
    0,
    16,
    DEFAULT_SCREENER_STATE.required4kStreams,
    invalidParams,
  );
  const requiresSubtitleBurnIn = parseBoolParam(params, "sub", false, invalidParams);
  const requiresAv1Decode = parseBoolParam(params, "av1", false, invalidParams);
  const requiresHdrToneMapping = parseBoolParam(params, "hdr", true, invalidParams);
  const requiresImmichAi = parseBoolParam(params, "imm", false, invalidParams);
  const heavyDockerOrVm = parseBoolParam(params, "vm", false, invalidParams);
  const minRamGb = parseIntParam(params, "ram", 0, 512, DEFAULT_SCREENER_STATE.minRamGb ?? 8, invalidParams);
  const requireEccRam = parseBoolParam(params, "ecc", false, invalidParams);
  const allowUnofficialRam = parseBoolParam(params, "uram", true, invalidParams);
  const allowDriveLockScript = parseBoolParam(params, "scr", false, invalidParams);

  const rawDl = params.get("dl");
  let driveFreedom: DriveFreedomPolicy = DEFAULT_SCREENER_STATE.driveFreedom;
  if (rawDl !== null) {
    const mapped = SHORT_TO_DRIVE_FREEDOM[rawDl];
    if (mapped !== undefined) {
      driveFreedom = mapped;
    } else {
      invalidParams.push("dl");
    }
  }

  const rawNet = params.get("net");
  let minNetwork: NetworkRequirement = DEFAULT_SCREENER_STATE.minNetwork;
  if (rawNet !== null) {
    const mapped = SHORT_TO_NETWORK[rawNet];
    if (mapped !== undefined) {
      minNetwork = mapped;
    } else {
      invalidParams.push("net");
    }
  }

  const rawNoi = params.get("noi");
  let noisePreset: NoisePreset = DEFAULT_SCREENER_STATE.noisePreset ?? "living_room";
  if (rawNoi !== null) {
    const mapped = SHORT_TO_NOISE[rawNoi];
    if (mapped !== undefined) {
      noisePreset = mapped;
    } else {
      invalidParams.push("noi");
    }
  }

  let minBays = parseIntParam(params, "nb", 0, 24, DEFAULT_SCREENER_STATE.minBays ?? 0, invalidParams);
  let maxBays = parseIntParam(params, "xb", 0, 24, DEFAULT_SCREENER_STATE.maxBays ?? 12, invalidParams);
  if (minBays > maxBays) {
    invalidParams.push("nb", "xb");
    minBays = DEFAULT_SCREENER_STATE.minBays ?? 0;
    maxBays = DEFAULT_SCREENER_STATE.maxBays ?? 12;
  }

  const rawSt = params.get("st");
  let storageType: StorageTypeFilter = DEFAULT_SCREENER_STATE.storageType ?? "any";
  if (rawSt !== null) {
    const mapped = SHORT_TO_STORAGE_TYPE[rawSt];
    if (mapped !== undefined) {
      storageType = mapped;
    } else {
      invalidParams.push("st");
    }
  }

  const maxBudget = parseOptionalPositiveNumber(params, "bud", 50000, null, invalidParams);
  const budgetCurrency = parseEnumParam<CurrencyCode>(params, "cur", CURRENCY_CODES, "USD", invalidParams);

  return {
    state: {
      required4kStreams,
      requiresSubtitleBurnIn,
      requiresAv1Decode,
      requiresHdrToneMapping,
      requiresImmichAi,
      heavyDockerOrVm,
      minRamGb,
      requireEccRam,
      allowUnofficialRam,
      driveFreedom,
      allowDriveLockScript,
      minNetwork,
      noisePreset,
      minBays,
      maxBays,
      storageType,
      maxBudget,
      budgetCurrency,
    },
    recoveredFromInvalid: invalidParams.length > 0,
    invalidParams,
  };
}

function encodeScenario(params: URLSearchParams, prefix: "a" | "b", scenario: TcoScenarioShareState): void {
  params.set(`${prefix}_nas`, scenario.nasId);
  params.set(`${prefix}_hdd`, scenario.hddId);
  params.set(`${prefix}_cnt`, String(scenario.driveCount));
  params.set(`${prefix}_raid`, scenario.raidMode);
  params.set(`${prefix}_fs`, scenario.filesystem);
  if (scenario.ramId !== null) {
    params.set(`${prefix}_ram`, scenario.ramId);
    params.set(`${prefix}_rq`, String(scenario.ramQty));
  } else {
    params.set(`${prefix}_ram`, "none");
  }
  if (scenario.nvmeCount > 0) {
    params.set(`${prefix}_nv`, String(scenario.nvmeCount));
    params.set(`${prefix}_nvp`, String(scenario.nvmeUnitUsd));
  }
  if (scenario.upsId !== null) {
    params.set(`${prefix}_ups`, scenario.upsId);
  } else {
    params.set(`${prefix}_ups`, "none");
  }
}

function decodeScenario(
  params: URLSearchParams,
  prefix: "a" | "b",
  fallback: TcoScenarioShareState,
  invalidParams: string[],
): TcoScenarioShareState {
  const nasId = parseSlugParam(params, `${prefix}_nas`, fallback.nasId, invalidParams);
  const hddId = parseSlugParam(params, `${prefix}_hdd`, fallback.hddId, invalidParams);
  const driveCount = parseIntParam(params, `${prefix}_cnt`, 1, 24, fallback.driveCount, invalidParams);
  const raidMode = parseEnumParam<RaidMode>(params, `${prefix}_raid`, RAID_MODES, fallback.raidMode, invalidParams);
  const filesystem = parseEnumParam<FilesystemType>(
    params,
    `${prefix}_fs`,
    FILESYSTEM_TYPES,
    fallback.filesystem,
    invalidParams,
  );
  const ramId = parseOptionalSlugParam(params, `${prefix}_ram`, fallback.ramId, invalidParams);
  const ramQty = ramId === null ? 0 : parseIntParam(params, `${prefix}_rq`, 0, 8, fallback.ramQty, invalidParams);
  const nvmeCount = parseIntParam(params, `${prefix}_nv`, 0, 8, fallback.nvmeCount, invalidParams);
  const nvmeUnitUsd =
    nvmeCount === 0 ? 0 : parseNumberParam(params, `${prefix}_nvp`, 0, 2000, fallback.nvmeUnitUsd, invalidParams);
  const upsId = parseOptionalSlugParam(params, `${prefix}_ups`, fallback.upsId, invalidParams);

  return {
    nasId,
    hddId,
    driveCount,
    raidMode,
    filesystem,
    ramId,
    ramQty,
    nvmeCount,
    nvmeUnitUsd,
    upsId,
  };
}

export function encodeTcoState(state: TcoShareState): string {
  const params = new URLSearchParams();
  params.set("reg", state.region);
  params.set("tm", state.tariffMode);
  if (state.flatRateOverride !== null) {
    params.set("er", String(state.flatRateOverride));
  }
  if (state.peakRateOverride !== null) {
    params.set("pk", String(state.peakRateOverride));
  }
  if (state.offPeakRateOverride !== null) {
    params.set("op", String(state.offPeakRateOverride));
  }
  if (state.peakHoursPerDay !== undefined && state.peakHoursPerDay !== 12) {
    params.set("ph", String(state.peakHoursPerDay));
  }
  if (state.extraUpsGearW !== undefined && state.extraUpsGearW > 0) {
    params.set("ew", String(state.extraUpsGearW));
  }
  params.set("ah", String(state.activeHours));
  params.set("ih", String(state.idleHours));
  params.set("sh", String(state.sleepHours));
  encodeScenario(params, "a", state.scenarioA);
  encodeScenario(params, "b", state.scenarioB);
  return params.toString();
}

export function decodeTcoState(query: string | URLSearchParams): DecodedShareState<TcoShareState> {
  const { params, malformed } = toSearchParams(query);
  if (malformed) {
    return {
      state: DEFAULT_TCO_STATE,
      recoveredFromInvalid: true,
      invalidParams: ["query"],
    };
  }

  const invalidParams: string[] = [];
  const region = parseEnumParam<MarketRegion>(params, "reg", MARKET_REGIONS, DEFAULT_TCO_STATE.region, invalidParams);
  const tariffMode = parseEnumParam<TariffMode>(
    params,
    "tm",
    ["flat", "tou"] as const,
    DEFAULT_TCO_STATE.tariffMode,
    invalidParams,
  );
  const flatRateOverride = parseOptionalPositiveNumber(params, "er", 500, null, invalidParams);
  const peakRateOverride = parseOptionalPositiveNumber(params, "pk", 500, null, invalidParams);
  const offPeakRateOverride = parseOptionalPositiveNumber(params, "op", 500, null, invalidParams);
  const peakHoursPerDay = parseNumberParam(params, "ph", 0, 24, DEFAULT_TCO_STATE.peakHoursPerDay ?? 12, invalidParams);
  const extraUpsGearW = parseNumberParam(params, "ew", 0, 1000, DEFAULT_TCO_STATE.extraUpsGearW ?? 0, invalidParams);

  let activeHours = parseNumberParam(params, "ah", 0, 24, DEFAULT_TCO_STATE.activeHours, invalidParams);
  let idleHours = parseNumberParam(params, "ih", 0, 24, DEFAULT_TCO_STATE.idleHours, invalidParams);
  let sleepHours = parseNumberParam(params, "sh", 0, 24, DEFAULT_TCO_STATE.sleepHours, invalidParams);
  if (Math.abs(activeHours + idleHours + sleepHours - 24) > 0.01) {
    invalidParams.push("ah", "ih", "sh");
    activeHours = DEFAULT_TCO_STATE.activeHours;
    idleHours = DEFAULT_TCO_STATE.idleHours;
    sleepHours = DEFAULT_TCO_STATE.sleepHours;
  }

  const scenarioA = decodeScenario(params, "a", DEFAULT_TCO_STATE.scenarioA, invalidParams);
  const scenarioB = decodeScenario(params, "b", DEFAULT_TCO_STATE.scenarioB, invalidParams);

  return {
    state: {
      region,
      tariffMode,
      flatRateOverride,
      peakRateOverride,
      offPeakRateOverride,
      peakHoursPerDay,
      extraUpsGearW,
      activeHours,
      idleHours,
      sleepHours,
      scenarioA,
      scenarioB,
    },
    recoveredFromInvalid: invalidParams.length > 0,
    invalidParams,
  };
}

export function encodeMigrationState(state: MigrationShareState): string {
  const params = new URLSearchParams();
  params.set("src", state.sourceNasId);
  if (state.candidateNasIds.length > 0) {
    params.set("tgt", state.candidateNasIds.join(","));
  }
  if (state.dependencies.length > 0) {
    params.set("dep", state.dependencies.map((d) => DEP_SHORT[d]).join(","));
  }
  params.set("tb", String(state.existingDataTb));
  params.set("sp", state.hasSpareBackupDrives ? "1" : "0");
  params.set("scr", state.willingToRunScript ? "1" : "0");
  params.set("reg", state.region);
  return params.toString();
}

export function decodeMigrationState(query: string | URLSearchParams): DecodedShareState<MigrationShareState> {
  const { params, malformed } = toSearchParams(query);
  if (malformed) {
    return {
      state: DEFAULT_MIGRATION_STATE,
      recoveredFromInvalid: true,
      invalidParams: ["query"],
    };
  }

  const invalidParams: string[] = [];
  const sourceNasId = parseSlugParam(params, "src", DEFAULT_MIGRATION_STATE.sourceNasId, invalidParams);

  const rawTgt = params.get("tgt");
  let candidateNasIds: readonly string[] = DEFAULT_MIGRATION_STATE.candidateNasIds;
  if (rawTgt !== null) {
    const tokens = rawTgt
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    const validTokens = tokens.filter((t) => SLUG_RE.test(t) && t.length <= 120);
    if (validTokens.length !== tokens.length || validTokens.length === 0) {
      invalidParams.push("tgt");
      candidateNasIds = validTokens.length > 0 ? validTokens : DEFAULT_MIGRATION_STATE.candidateNasIds;
    } else {
      candidateNasIds = validTokens;
    }
  }

  const rawDep = params.get("dep");
  let dependencies: readonly SynologyEcosystemDependency[] = DEFAULT_MIGRATION_STATE.dependencies;
  if (rawDep !== null) {
    if (rawDep.trim().length === 0) {
      dependencies = [];
    } else {
      const tokens = rawDep
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
      const parsedDeps: SynologyEcosystemDependency[] = [];
      let hadBadDep = false;
      for (const token of tokens) {
        const mapped = SHORT_TO_DEP[token];
        if (mapped !== undefined) {
          parsedDeps.push(mapped);
        } else if ((SYNOLOGY_ECOSYSTEM_DEPENDENCIES as readonly string[]).includes(token)) {
          parsedDeps.push(token as SynologyEcosystemDependency);
        } else {
          hadBadDep = true;
        }
      }
      if (hadBadDep) {
        invalidParams.push("dep");
      }
      dependencies = parsedDeps.length > 0 ? parsedDeps : DEFAULT_MIGRATION_STATE.dependencies;
    }
  }

  const existingDataTb = parseNumberParam(params, "tb", 0, 500, DEFAULT_MIGRATION_STATE.existingDataTb, invalidParams);
  const hasSpareBackupDrives = parseBoolParam(
    params,
    "sp",
    DEFAULT_MIGRATION_STATE.hasSpareBackupDrives,
    invalidParams,
  );
  const willingToRunScript = parseBoolParam(params, "scr", DEFAULT_MIGRATION_STATE.willingToRunScript, invalidParams);
  const region = parseEnumParam<MarketRegion>(
    params,
    "reg",
    MARKET_REGIONS,
    DEFAULT_MIGRATION_STATE.region,
    invalidParams,
  );

  return {
    state: {
      sourceNasId,
      candidateNasIds,
      dependencies,
      existingDataTb,
      hasSpareBackupDrives,
      willingToRunScript,
      region,
    },
    recoveredFromInvalid: invalidParams.length > 0,
    invalidParams,
  };
}
