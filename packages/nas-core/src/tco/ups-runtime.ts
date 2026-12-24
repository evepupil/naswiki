import type { RefUpsTier } from "@homenas/catalog";
import { roundTo, worstTrafficLight, type TrafficLightStatus } from "../common.js";

export const DEFAULT_HDD_STARTUP_SURGE_W = 12;
export const DEFAULT_HDD_RUNNING_LOAD_W = 6;
export const DEFAULT_UPS_NVME_LOAD_W = 3.5;
export const DEFAULT_PEUKERT_EXPONENT = 1.15;
export const DEFAULT_NOMINAL_DISCHARGE_HOURS = 20;

export interface UpsRuntimeInput {
  readonly ups: RefUpsTier;
  readonly nasLoadW: number;
  readonly driveCount: number;
  readonly hddLoadW?: number;
  readonly hddStartupSurgeW?: number;
  readonly nvmeCount?: number;
  readonly nvmeLoadW?: number;
  readonly extraGearW?: number;
  readonly peukertExponent?: number;
  readonly nominalDischargeHours?: number;
}

export interface UpsRuntimeResult {
  readonly upsId: string;
  readonly upsLabel: string;
  readonly upsWattRating: number;
  readonly batteryWh: number;
  readonly usableBatteryWh: number;
  readonly runningLoadW: number;
  readonly peakStartupLoadW: number;
  readonly loadPct: number;
  readonly loadStatus: TrafficLightStatus;
  readonly linearRuntimeMinutes: number;
  readonly peukertDeratingFactor: number;
  readonly estimatedRuntimeMinutes: number;
  readonly runtimeStatus: TrafficLightStatus;
  readonly overallStatus: TrafficLightStatus;
  readonly warnings: readonly string[];
}

/**
 * Evaluates UPS peak startup load ratio (>80% caution, >100% danger) and
 * Peukert-adjusted battery runtime for safe NAS shutdown (>=15m safe, 8-15m caution, <8m danger).
 */
export function calculateUpsRuntime(input: UpsRuntimeInput): UpsRuntimeResult {
  const driveCount = Math.max(0, Math.floor(input.driveCount));
  const nvmeCount = Math.max(0, Math.floor(input.nvmeCount ?? 0));
  const nasLoadW = Math.max(0, input.nasLoadW);
  const hddLoadW = Math.max(0, input.hddLoadW ?? DEFAULT_HDD_RUNNING_LOAD_W);
  const hddStartupSurgeW = Math.max(hddLoadW, input.hddStartupSurgeW ?? DEFAULT_HDD_STARTUP_SURGE_W);
  const nvmeLoadW = Math.max(0, input.nvmeLoadW ?? DEFAULT_UPS_NVME_LOAD_W);
  const extraGearW = Math.max(0, input.extraGearW ?? 0);
  const peukertExponent = Math.max(1.0, input.peukertExponent ?? DEFAULT_PEUKERT_EXPONENT);
  const nominalHours = Math.max(1, input.nominalDischargeHours ?? DEFAULT_NOMINAL_DISCHARGE_HOURS);

  const runningLoadW = nasLoadW + driveCount * hddLoadW + nvmeCount * nvmeLoadW + extraGearW;
  const peakStartupLoadW = nasLoadW + driveCount * hddStartupSurgeW + nvmeCount * nvmeLoadW + extraGearW;

  const loadPct = (peakStartupLoadW / input.ups.watt_rating) * 100;
  let loadStatus: TrafficLightStatus = "safe";
  if (loadPct > 100) {
    loadStatus = "danger";
  } else if (loadPct > 80) {
    loadStatus = "caution";
  }

  const usableBatteryWh = input.ups.battery_wh * input.ups.usable_efficiency;
  let linearRuntimeMinutes = 0;
  let estimatedRuntimeMinutes = 0;
  let peukertDeratingFactor = 1;

  if (runningLoadW > 0) {
    const linearHours = usableBatteryWh / runningLoadW;
    linearRuntimeMinutes = linearHours * 60;

    if (linearHours < nominalHours && peukertExponent > 1) {
      const peukertHours = nominalHours * (linearHours / nominalHours) ** peukertExponent;
      peukertDeratingFactor = peukertHours / linearHours;
      estimatedRuntimeMinutes = peukertHours * 60;
    } else {
      estimatedRuntimeMinutes = linearRuntimeMinutes;
    }
  } else {
    linearRuntimeMinutes = 999;
    estimatedRuntimeMinutes = 999;
  }

  let runtimeStatus: TrafficLightStatus = "safe";
  if (estimatedRuntimeMinutes < 8) {
    runtimeStatus = "danger";
  } else if (estimatedRuntimeMinutes < 15) {
    runtimeStatus = "caution";
  }

  const warnings: string[] = [];
  if (loadStatus === "danger") {
    warnings.push(
      `Peak startup draw (${String(roundTo(peakStartupLoadW, 1))}W) exceeds UPS rated capacity (${String(input.ups.watt_rating)}W, ${String(roundTo(loadPct, 1))}%). UPS overload protection may trip during drive spin-up.`,
    );
  } else if (loadStatus === "caution") {
    warnings.push(
      `Peak startup draw (${String(roundTo(peakStartupLoadW, 1))}W) reaches ${String(roundTo(loadPct, 1))}% of UPS rating (>80% threshold); leave extra headroom for battery aging.`,
    );
  }

  if (runtimeStatus === "danger") {
    warnings.push(
      `Estimated battery runtime (${String(roundTo(estimatedRuntimeMinutes, 1))} min) is below the 8-minute minimum needed to cleanly stop Docker containers, flush caches, and power down safely.`,
    );
  } else if (runtimeStatus === "caution") {
    warnings.push(
      `Estimated runtime (${String(roundTo(estimatedRuntimeMinutes, 1))} min) falls in the 8-15 minute caution band; configure immediate auto-shutdown at 2-3 minutes on battery.`,
    );
  }

  if (!input.ups.has_usb_hid_nut) {
    warnings.push("Selected UPS lacks USB HID/NUT signaling; automatic graceful NAS shutdown is unavailable.");
  }
  if (input.ups.waveform === "simulated_sine") {
    warnings.push(
      "Simulated sine wave output may cause compatibility issues with high-wattage Active-PFC power supplies; verify against your NAS PSU.",
    );
  }

  return {
    upsId: input.ups.id,
    upsLabel: `${input.ups.tier_label} (${input.ups.representative_model})`,
    upsWattRating: input.ups.watt_rating,
    batteryWh: input.ups.battery_wh,
    usableBatteryWh: roundTo(usableBatteryWh, 2),
    runningLoadW: roundTo(runningLoadW, 2),
    peakStartupLoadW: roundTo(peakStartupLoadW, 2),
    loadPct: roundTo(loadPct, 1),
    loadStatus,
    linearRuntimeMinutes: roundTo(linearRuntimeMinutes, 1),
    peukertDeratingFactor: roundTo(peukertDeratingFactor, 3),
    estimatedRuntimeMinutes: roundTo(estimatedRuntimeMinutes, 1),
    runtimeStatus,
    overallStatus: worstTrafficLight([loadStatus, runtimeStatus]),
    warnings,
  };
}
