import {
  formatCurrency,
  type CurrencyCode,
  type MarketRegion,
  type NasM2Slot,
  type NasModel,
  type RefHdd,
} from "@homenas/catalog";
import {
  calculatePowerAndElectricity3Yr,
  evaluateDriveLock,
  gradeTranscode,
  resolveRegionalPrice,
  type DriveLockEvalResult,
  type PowerEstimateResult,
  type TrafficLightStatus,
  type TranscodeGradeResult,
} from "@homenas/nas-core";
import { getCpuProfileById, getM2SlotsForNas, refHdds } from "@/lib/catalog-data";
import { getLocaleMeta, type Locale, type TranslatorFn } from "@/lib/i18n";

export const DEFAULT_COMPARE_IDS: readonly string[] = ["ugreen-dxp4800-plus", "synology-ds925-plus"];

export const MAX_COMPARE_MODELS = 4;

export interface NasEvaluationBundle {
  readonly nas: NasModel;
  readonly m2Slots: readonly NasM2Slot[];
  readonly transcode: TranscodeGradeResult | null;
  readonly driveLock: DriveLockEvalResult;
}

export function evaluateNasForComparison(nas: NasModel): NasEvaluationBundle {
  const cpu = getCpuProfileById(nas.cpu_id);
  const m2Slots = getM2SlotsForNas(nas.id);
  const transcode =
    cpu !== undefined
      ? gradeTranscode(cpu, {
          required4kStreams: 1,
          requiresHdrToneMapping: true,
        })
      : null;
  const driveLock = evaluateDriveLock(nas, m2Slots, {
    freedomPolicy: "require_open_sata",
    allowCommunityScript: false,
  });

  return { nas, m2Slots, transcode, driveLock };
}

export function formatLanPorts(nas: NasModel): string {
  return nas.lan_ports
    .map((port) => {
      const connector = port.connector === "sfp_plus" ? "SFP+" : "RJ45";
      return `${String(port.count)}× ${String(port.speed_gbps)}GbE ${connector}`;
    })
    .join(" + ");
}

export function formatPcieExpansionSlot(slot: NasModel["pcie_expansion_slot"]): string {
  switch (slot) {
    case "none":
      return "—";
    case "proprietary_mini_10g":
      return "Proprietary Mini 10GbE";
    case "pcie_gen3_x2_half":
      return "PCIe Gen3 ×2 (HH)";
    case "pcie_gen3_x4_half":
      return "PCIe Gen3 ×4 (HH)";
    case "pcie_gen3_x8_half":
      return "PCIe Gen3 ×8 (HH)";
    case "pcie_gen4_x4_half":
      return "PCIe Gen4 ×4 (HH)";
    case "pcie_gen4_x8_half":
      return "PCIe Gen4 ×8 (HH)";
  }
}

export function formatExpansionProtocol(protocol: NasModel["expansion_port_protocol"], t: TranslatorFn): string {
  switch (protocol) {
    case "none":
      return t("detail.expansionNone");
    case "esata_dx517":
      return t("detail.expansionEsataDx517");
    case "usbc_proprietary_dx525":
      return t("detail.expansionUsbcDx525");
    case "usb_generic":
      return t("detail.expansionUsbGeneric");
    case "sas_sff":
      return t("detail.expansionSasSff");
    case "pcie_external":
      return t("detail.expansionPcieExternal");
  }
}

export function formatM2AllowedUsage(usage: NasM2Slot["allowed_usage"], t: TranslatorFn): string {
  switch (usage) {
    case "cache_only":
      return t("detail.usageCacheOnly");
    case "hcl_pool":
      return t("detail.usageHclPool");
    case "open_pool":
      return t("detail.usageOpenPool");
    case "os_and_pool":
      return t("detail.usageOsAndPool");
  }
}

export function formatSataLockLabel(policy: NasModel["sata_drive_lock_policy"], t: TranslatorFn): string {
  switch (policy) {
    case "open":
      return t("status.open");
    case "warn_only":
      return t("status.caution");
    case "hcl_required_pool":
      return t("status.conditional");
    case "vendor_locked":
      return t("status.locked");
  }
}

export function formatM2LockLabel(policy: NasModel["m2_drive_lock_policy"], t: TranslatorFn): string {
  switch (policy) {
    case "open":
      return t("status.open");
    case "not_applicable":
      return t("missing.not_applicable");
    case "warn_only":
      return t("status.caution");
    case "hcl_required_pool":
    case "cache_only_hcl":
      return t("status.conditional");
    case "vendor_locked":
      return t("status.locked");
  }
}

export function formatBaysSummary(nas: NasModel): string {
  const parts: string[] = [];
  if (nas.bays_35_sata > 0) {
    parts.push(`${String(nas.bays_35_sata)}× 3.5" SATA`);
  }
  if (nas.bays_25_dedicated > 0) {
    parts.push(`${String(nas.bays_25_dedicated)}× 2.5"`);
  }
  if (parts.length === 0) {
    parts.push("All-Flash NVMe");
  }
  return parts.join(" + ");
}

export function formatRamHeadline(nas: NasModel): string {
  const comm =
    nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb
      ? ` / ${String(nas.ram_community_max_gb)} GB`
      : "";
  return `${String(nas.ram_official_max_gb)} GB${comm}`;
}

export function formatPowerTriplet(nas: NasModel, t: TranslatorFn): string {
  if (nas.power_idle_w === null && nas.power_load_w === null) {
    return nas.power_missing_reason !== null ? t(`missing.${nas.power_missing_reason}`) : t("status.unknown");
  }
  const sleep = nas.power_sleep_w !== null ? `${nas.power_sleep_w.toFixed(1)}` : "—";
  const idle = nas.power_idle_w !== null ? `${nas.power_idle_w.toFixed(1)}` : "—";
  const load = nas.power_load_w !== null ? `${nas.power_load_w.toFixed(1)}` : "—";
  return `${sleep} / ${idle} / ${load} W`;
}

export function formatNoisePair(nas: NasModel, t: TranslatorFn): string {
  if (nas.noise_idle_dba === null) {
    return nas.noise_missing_reason !== null ? t(`missing.${nas.noise_missing_reason}`) : t("status.unknown");
  }
  const idle = `${nas.noise_idle_dba.toFixed(1)} dBA`;
  const load = nas.noise_load_dba !== null ? ` / ${nas.noise_load_dba.toFixed(1)} dBA` : "";
  return `${idle}${load}`;
}

export function formatNasPrice(nas: NasModel, currency: CurrencyCode, locale: Locale): string {
  const amount = resolveRegionalPrice(nas, currency);
  if (amount <= 0) {
    return "—";
  }
  return formatCurrency(amount, currency, {
    locale: getLocaleMeta(locale).bcp47,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  });
}

export function formatM2SlotCompact(slot: NasM2Slot): string {
  if (slot.interface_type === "sata_m2") {
    return `Slot ${String(slot.slot_index)}: SATA M.2 (~${String(slot.effective_max_mbps)} MB/s)`;
  }
  const gen = slot.pcie_gen !== null ? `Gen${String(slot.pcie_gen)}` : "PCIe";
  const lanes = slot.pcie_lanes !== null ? `×${String(slot.pcie_lanes)}` : "";
  return `Slot ${String(slot.slot_index)}: PCIe ${gen} ${lanes} (~${String(slot.effective_max_mbps)} MB/s)`;
}

/**
 * Picks verified CMR WD Red Plus reference drives for companion kit recommendations.
 */
export function getRecommendedWdRedPlusHdds(): readonly RefHdd[] {
  const wdPlus = refHdds.filter(
    (hdd) =>
      hdd.recording_tech === "CMR" &&
      hdd.raid_safe &&
      hdd.affiliate_brand_key === "wd_cj" &&
      hdd.series.toLowerCase().includes("red plus"),
  );

  const preferredCapacities = [4, 8, 12];
  const selected: RefHdd[] = [];
  for (const cap of preferredCapacities) {
    const match = wdPlus.find((h) => h.capacity_tb === cap);
    if (match !== undefined) {
      selected.push(match);
    }
  }
  if (selected.length > 0) {
    return selected;
  }
  return wdPlus.slice(0, 3);
}

/**
 * Picks a standard 8TB CMR reference HDD for apples-to-apples 3-year power estimation.
 */
export function getReferencePowerHdd(): RefHdd | undefined {
  return (
    refHdds.find(
      (h) =>
        h.recording_tech === "CMR" && h.raid_safe && h.capacity_tb === 8 && h.series.toLowerCase().includes("red plus"),
    ) ?? refHdds.find((h) => h.recording_tech === "CMR" && h.raid_safe)
  );
}

export interface RegionalPowerComparison {
  readonly region: MarketRegion;
  readonly currency: CurrencyCode;
  readonly driveCount: number;
  readonly powerA: PowerEstimateResult;
  readonly powerB: PowerEstimateResult;
  readonly deltaCost: number;
  readonly lowerCostSide: "A" | "B" | "tie";
  readonly savingsAmount: number;
}

/**
 * Computes 3-year (26,280h) electricity estimates for NAS A vs NAS B under a specific region
 * (e.g., Germany €0.38/kWh or US $0.17/kWh) using @homenas/nas-core.
 */
export function computeVsElectricityEstimate(
  nasA: NasModel,
  nasB: NasModel,
  region: MarketRegion,
): RegionalPowerComparison | null {
  const hdd = getReferencePowerHdd();
  if (hdd === undefined) {
    return null;
  }

  const baysA = nasA.bays_35_sata;
  const baysB = nasB.bays_35_sata;
  const driveCount = baysA > 0 && baysB > 0 ? Math.min(baysA, baysB, 4) : Math.max(Math.min(baysA || baysB, 4), 0);

  const dutyCycle = { activeHours: 4, idleHours: 14, sleepHours: 6 } as const;
  const tariff = { region, mode: "flat" as const };

  const powerA = calculatePowerAndElectricity3Yr({
    nas: nasA,
    hdd,
    driveCount,
    nvmeCount: nasA.bays_35_sata === 0 ? 2 : 0,
    dutyCycle,
    tariff,
  });

  const powerB = calculatePowerAndElectricity3Yr({
    nas: nasB,
    hdd,
    driveCount,
    nvmeCount: nasB.bays_35_sata === 0 ? 2 : 0,
    dutyCycle,
    tariff,
  });

  const deltaCost = Number((powerA.threeYearElectricityCost - powerB.threeYearElectricityCost).toFixed(2));
  const savingsAmount = Math.abs(deltaCost);
  const lowerCostSide: "A" | "B" | "tie" = savingsAmount < 1 ? "tie" : deltaCost < 0 ? "A" : "B";

  return {
    region,
    currency: powerA.currency,
    driveCount,
    powerA,
    powerB,
    deltaCost,
    lowerCostSide,
    savingsAmount,
  };
}

export function getBrandDriveLockOverview(models: readonly NasModel[]): {
  readonly status: TrafficLightStatus;
  readonly openSataCount: number;
  readonly openM2Count: number;
  readonly restrictedCount: number;
} {
  let openSataCount = 0;
  let openM2Count = 0;
  let restrictedCount = 0;

  for (const model of models) {
    if (model.sata_drive_lock_policy === "open") {
      openSataCount += 1;
    }
    if (model.m2_drive_lock_policy === "open" || model.m2_drive_lock_policy === "not_applicable") {
      openM2Count += 1;
    }
    if (
      model.sata_drive_lock_policy !== "open" ||
      (model.m2_drive_lock_policy !== "open" && model.m2_drive_lock_policy !== "not_applicable")
    ) {
      restrictedCount += 1;
    }
  }

  const status: TrafficLightStatus = restrictedCount === 0 ? "safe" : openSataCount > 0 ? "caution" : "danger";

  return { status, openSataCount, openM2Count, restrictedCount };
}
