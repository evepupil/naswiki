import {
  ELECTRICITY_PRESETS,
  type CurrencyCode,
  type Locale,
  type MarketRegion,
  type NasModel,
  type RefHdd,
} from "@homenas/catalog";
import { DEFAULT_TCO_STATE, encodeTcoState, type DriveLockEvalResult, type TcoShareState } from "@homenas/nas-core";

export interface HomeRegionPill {
  readonly id: MarketRegion;
  readonly currency: CurrencyCode;
  readonly ratePerKwh: number;
  readonly label: string;
}

const CURRENCY_SYMBOL: Readonly<Record<CurrencyCode, string>> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  CNY: "¥",
};

/**
 * Region electricity pills derived directly from `@homenas/catalog`'s `ELECTRICITY_PRESETS`
 * so JP ¥35/kWh and all regional rates stay 100% synchronized across the site.
 */
export const HOME_REGION_PILLS: readonly HomeRegionPill[] = (["US", "DE", "EU", "UK", "JP"] as const).map((region) => {
  const preset = ELECTRICITY_PRESETS[region];
  const sym = CURRENCY_SYMBOL[preset.currency];
  const rateStr = preset.currency === "JPY" ? String(preset.ratePerKwh) : preset.ratePerKwh.toFixed(2);
  return {
    id: region,
    currency: preset.currency,
    ratePerKwh: preset.ratePerKwh,
    label: `${region} ${sym}${rateStr}`,
  };
});

interface LockCopy {
  readonly allOpen: string;
  readonly sataOpenM2Hcl: string;
  readonly sataOpenM2Warn: string;
  readonly sataWarnM2Open: string;
  readonly sataWarnM2Hcl: string;
  readonly sataLockedM2Hcl: string;
  readonly sataLockedM2Open: string;
}

const LOCK_COPY: Readonly<Record<Locale, LockCopy>> = {
  en: {
    allOpen: "All Open",
    sataOpenM2Hcl: "SATA Open · M.2 HCL",
    sataOpenM2Warn: "SATA Open · M.2 Notice",
    sataWarnM2Open: "SATA Notice · M.2 Open",
    sataWarnM2Hcl: "SATA Notice · M.2 HCL",
    sataLockedM2Hcl: "SATA & M.2 Locked",
    sataLockedM2Open: "SATA Locked · M.2 Open",
  },
  de: {
    allOpen: "Alles offen",
    sataOpenM2Hcl: "SATA offen · M.2 HCL",
    sataOpenM2Warn: "SATA offen · M.2 Hinweis",
    sataWarnM2Open: "SATA Hinweis · M.2 offen",
    sataWarnM2Hcl: "SATA Hinweis · M.2 HCL",
    sataLockedM2Hcl: "SATA & M.2 gesperrt",
    sataLockedM2Open: "SATA gesperrt · M.2 offen",
  },
  ja: {
    allOpen: "すべて開放",
    sataOpenM2Hcl: "SATA 開放・M.2 認証必須",
    sataOpenM2Warn: "SATA 開放・M.2 警告あり",
    sataWarnM2Open: "SATA 警告・M.2 開放",
    sataWarnM2Hcl: "SATA 警告・M.2 認証必須",
    sataLockedM2Hcl: "SATA / M.2 認証必須",
    sataLockedM2Open: "SATA 制限・M.2 開放",
  },
  fr: {
    allOpen: "Tout ouvert",
    sataOpenM2Hcl: "SATA libre · M.2 HCL",
    sataOpenM2Warn: "SATA libre · M.2 avis",
    sataWarnM2Open: "SATA avis · M.2 libre",
    sataWarnM2Hcl: "SATA avis · M.2 HCL",
    sataLockedM2Hcl: "SATA & M.2 verrouillés",
    sataLockedM2Open: "SATA verrouillé · M.2 libre",
  },
  es: {
    allOpen: "Todo libre",
    sataOpenM2Hcl: "SATA libre · M.2 HCL",
    sataOpenM2Warn: "SATA libre · M.2 aviso",
    sataWarnM2Open: "SATA aviso · M.2 libre",
    sataWarnM2Hcl: "SATA aviso · M.2 HCL",
    sataLockedM2Hcl: "SATA y M.2 bloqueados",
    sataLockedM2Open: "SATA bloqueado · M.2 libre",
  },
  zh: {
    allOpen: "全部开放",
    sataOpenM2Hcl: "SATA 开放 · M.2 需认证盘",
    sataOpenM2Warn: "SATA 开放 · M.2 兼容提示",
    sataWarnM2Open: "SATA 提示 · M.2 开放",
    sataWarnM2Hcl: "SATA 提示 · M.2 需认证盘",
    sataLockedM2Hcl: "SATA / M.2 需认证盘",
    sataLockedM2Open: "SATA 锁定 · M.2 开放",
  },
};

/**
 * Formats separated SATA and M.2 drive-lock policy status so models like DS925+
 * (SATA open under DSM 7.3+, M.2 HCL-locked) never collapse into a misleading "Open vs Open".
 */
export function formatHomeDriveLockSummary(lock: DriveLockEvalResult, locale: Locale): string {
  const copy = LOCK_COPY[locale];
  const sataPolicy = lock.sata.policy;
  const m2Policy = lock.m2.policy;

  const m2Open = m2Policy === "open" || m2Policy === "not_applicable";
  const m2Warn = m2Policy === "warn_only";

  if (sataPolicy === "open") {
    if (m2Open) {
      return copy.allOpen;
    }
    if (m2Warn) {
      return copy.sataOpenM2Warn;
    }
    return copy.sataOpenM2Hcl;
  }

  if (sataPolicy === "warn_only") {
    return m2Open ? copy.sataWarnM2Open : copy.sataWarnM2Hcl;
  }

  return m2Open ? copy.sataLockedM2Open : copy.sataLockedM2Hcl;
}

const DRIVES_LABEL_PREFIX: Readonly<Record<Locale, string>> = {
  en: "Drives",
  de: "Laufwerke",
  ja: "HDD本数",
  fr: "Disques",
  es: "Discos",
  zh: "硬盘数",
};

/**
 * Dynamically formats the drive-count label from the currently selected Plan A / Plan B HDDs
 * (e.g. `Drives (6TB SMR vs 8TB CMR)` when SMR Trap Demo is active instead of hardcoded `8TB CMR`).
 */
export function formatHomeDrivesLabel(
  hddA: Pick<RefHdd, "id" | "capacity_tb" | "recording_tech">,
  hddB: Pick<RefHdd, "id" | "capacity_tb" | "recording_tech">,
  locale: Locale,
): string {
  const prefix = DRIVES_LABEL_PREFIX[locale];
  const specA = `${String(hddA.capacity_tb)}TB ${hddA.recording_tech}`;
  const specB = `${String(hddB.capacity_tb)}TB ${hddB.recording_tech}`;
  const inner = hddA.id === hddB.id || specA === specB ? specA : `${specA} / ${specB}`;
  if (locale === "zh") {
    return `${prefix}（${inner}）`;
  }
  return `${prefix} (${inner})`;
}

export interface HomeToTcoParams {
  readonly nasA: Pick<NasModel, "id" | "brand_id">;
  readonly nasB: Pick<NasModel, "id" | "brand_id">;
  readonly hddAId: string;
  readonly hddBId: string;
  readonly driveCount: number;
  readonly region: MarketRegion;
  readonly currency?: CurrencyCode;
}

/**
 * Encodes the full homepage Quick TCO widget selections into `/tco-calculator/` query params
 * (including region, currency, driveCount, NAS A/B, and HDD A/B) so nothing is lost on navigation.
 */
export function buildHomeToTcoQuery(params: HomeToTcoParams): string {
  const raidA = params.nasA.brand_id === "synology" ? "shr1" : params.driveCount <= 2 ? "raid1" : "raid5";
  const raidB = params.nasB.brand_id === "synology" ? "shr1" : params.driveCount <= 2 ? "raid1" : "raid5";

  const shareState: TcoShareState = {
    ...DEFAULT_TCO_STATE,
    region: params.region,
    tariffMode: "flat",
    flatRateOverride: null,
    peakRateOverride: null,
    offPeakRateOverride: null,
    scenarioA: {
      ...DEFAULT_TCO_STATE.scenarioA,
      nasId: params.nasA.id,
      hddId: params.hddAId,
      driveCount: params.driveCount,
      raidMode: raidA,
      filesystem: "btrfs",
      ramId: null,
      ramQty: 0,
      nvmeCount: 0,
      nvmeUnitUsd: 0,
      upsId: null,
    },
    scenarioB: {
      ...DEFAULT_TCO_STATE.scenarioB,
      nasId: params.nasB.id,
      hddId: params.hddBId,
      driveCount: params.driveCount,
      raidMode: raidB,
      filesystem: "btrfs",
      ramId: null,
      ramQty: 0,
      nvmeCount: 0,
      nvmeUnitUsd: 0,
      upsId: null,
    },
  };

  const query = new URLSearchParams(encodeTcoState(shareState));
  const resolvedCurrency = params.currency ?? ELECTRICITY_PRESETS[params.region].currency;
  query.set("cur", resolvedCurrency);
  return query.toString();
}
