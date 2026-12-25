import type { ConfidenceTier, M2DriveLockPolicy, NasM2Slot, NasModel, SataDriveLockPolicy } from "@homenas/catalog";
import { DEFAULT_SYNOLOGY_M2_SCRIPT_URL, worstTrafficLight, type TrafficLightStatus } from "../common.js";

export const DRIVE_FREEDOM_POLICIES = ["allow_vendor_lock", "require_open_sata", "require_open_m2_no_script"] as const;
export type DriveFreedomPolicy = (typeof DRIVE_FREEDOM_POLICIES)[number];

export interface DriveLockEvalOptions {
  readonly freedomPolicy?: DriveFreedomPolicy;
  readonly allowCommunityScript?: boolean;
}

export interface SataDriveLockStatus {
  readonly policy: SataDriveLockPolicy;
  readonly status: TrafficLightStatus;
  readonly minOsVersion: string | null;
  readonly versionBadge: string | null;
  readonly note: string;
}

export interface M2DriveLockStatus {
  readonly policy: M2DriveLockPolicy;
  readonly status: TrafficLightStatus;
  readonly minOsVersion: string | null;
  readonly scriptWorkaroundAvailable: boolean;
  readonly scriptUrl: string | null;
  readonly note: string;
}

export interface M2SlotSummary {
  readonly slotIndex: number;
  readonly interfaceType: NasM2Slot["interface_type"];
  readonly pcieGen: NasM2Slot["pcie_gen"];
  readonly pcieLanes: NasM2Slot["pcie_lanes"];
  readonly effectiveMaxMbps: number;
  readonly allowedUsage: NasM2Slot["allowed_usage"];
  readonly label: string;
}

export interface M2SlotAnalysis {
  readonly slotCount: number;
  readonly slots: readonly M2SlotSummary[];
  readonly isAsymmetric: boolean;
  readonly hasPcie3x1Bottleneck: boolean;
  readonly minEffectiveMbps: number | null;
  readonly maxEffectiveMbps: number | null;
  readonly status: TrafficLightStatus;
  readonly warnings: readonly string[];
}

export interface DriveLockEvalResult {
  readonly nasId: string;
  readonly overallStatus: TrafficLightStatus;
  readonly sata: SataDriveLockStatus;
  readonly m2: M2DriveLockStatus;
  readonly m2SlotAnalysis: M2SlotAnalysis;
  readonly confidence: ConfidenceTier;
  readonly sourceUrl: string;
  readonly verifiedDate: string;
}

function formatSlotLaneLabel(slot: NasM2Slot): string {
  if (slot.interface_type === "sata_m2") {
    return `SATA M.2 (~${String(slot.effective_max_mbps)} MB/s)`;
  }
  const genStr = slot.pcie_gen !== null ? `Gen${String(slot.pcie_gen)}` : "PCIe";
  const laneStr = slot.pcie_lanes !== null ? `x${String(slot.pcie_lanes)}` : "";
  return `PCIe ${genStr} ${laneStr} (~${String(slot.effective_max_mbps)} MB/s)`.replace(/\s+/g, " ");
}

/**
 * Inspects per-slot M.2 wiring for asymmetric lane allocation (e.g. Gen4x4 vs Gen3x2)
 * and PCIe 3.0 x1 bandwidth bottlenecks (<1000 MB/s).
 */
export function evaluateM2Slots(nasId: string, allSlots: readonly NasM2Slot[]): M2SlotAnalysis {
  const modelSlots = allSlots
    .filter((slot) => slot.nas_id === nasId)
    .slice()
    .sort((a, b) => a.slot_index - b.slot_index);

  if (modelSlots.length === 0) {
    return {
      slotCount: 0,
      slots: [],
      isAsymmetric: false,
      hasPcie3x1Bottleneck: false,
      minEffectiveMbps: null,
      maxEffectiveMbps: null,
      status: "safe",
      warnings: [],
    };
  }

  const summaries: M2SlotSummary[] = modelSlots.map((slot) => ({
    slotIndex: slot.slot_index,
    interfaceType: slot.interface_type,
    pcieGen: slot.pcie_gen,
    pcieLanes: slot.pcie_lanes,
    effectiveMaxMbps: slot.effective_max_mbps,
    allowedUsage: slot.allowed_usage,
    label: formatSlotLaneLabel(slot),
  }));

  const pcieSignatures = new Set(
    modelSlots.map((slot) => `${slot.interface_type}:${String(slot.pcie_gen)}:${String(slot.pcie_lanes)}`),
  );
  const isAsymmetric = modelSlots.length >= 2 && pcieSignatures.size > 1;

  const hasPcie3x1Bottleneck = modelSlots.some(
    (slot) =>
      slot.interface_type !== "sata_m2" &&
      slot.pcie_gen !== null &&
      slot.pcie_lanes !== null &&
      slot.pcie_gen <= 3 &&
      slot.pcie_lanes === 1,
  );

  const throughputs = modelSlots.map((slot) => slot.effective_max_mbps);
  const minEffectiveMbps = Math.min(...throughputs);
  const maxEffectiveMbps = Math.max(...throughputs);

  const warnings: string[] = [];
  if (isAsymmetric) {
    const slotBreakdown = summaries.map((s) => `Slot ${String(s.slotIndex)}: ${s.label}`).join(" vs ");
    warnings.push(
      `Asymmetric M.2 PCIe lanes detected (${slotBreakdown}). A RAID 1 mirror across both slots operates at the slower slot's ceiling (~${String(minEffectiveMbps)} MB/s).`,
    );
  }
  if (hasPcie3x1Bottleneck) {
    warnings.push(
      `M.2 slot(s) capped at PCIe 3.0 x1 (~${String(minEffectiveMbps)} MB/s); paying extra for high-end PCIe Gen4/Gen5 NVMe drives yields no sequential speedup.`,
    );
  }

  const status: TrafficLightStatus = isAsymmetric || hasPcie3x1Bottleneck ? "caution" : "safe";

  return {
    slotCount: modelSlots.length,
    slots: summaries,
    isAsymmetric,
    hasPcie3x1Bottleneck,
    minEffectiveMbps,
    maxEffectiveMbps,
    status,
    warnings,
  };
}

function evaluateSataLock(
  nas: NasModel,
  freedomPolicy: DriveFreedomPolicy,
  allowCommunityScript: boolean,
): SataDriveLockStatus {
  const minOsVersion = nas.drive_lock_min_os_ver;

  switch (nas.sata_drive_lock_policy) {
    case "open": {
      const hasVersionNote = minOsVersion !== null && minOsVersion.trim().length > 0;
      return {
        policy: "open",
        status: "safe",
        minOsVersion,
        versionBadge: hasVersionNote ? minOsVersion : null,
        note: hasVersionNote
          ? `Main SATA bays accept third-party drives starting with ${minOsVersion}.`
          : "Main SATA bays accept third-party 3.5-inch and 2.5-inch drives without vendor lock.",
      };
    }
    case "warn_only":
      return {
        policy: "warn_only",
        status: freedomPolicy === "allow_vendor_lock" ? "safe" : "caution",
        minOsVersion,
        versionBadge: minOsVersion,
        note: "Third-party SATA drives can create pools with a non-blocking compatibility warning.",
      };
    case "hcl_required_pool":
    case "vendor_locked": {
      const status: TrafficLightStatus =
        freedomPolicy === "allow_vendor_lock"
          ? "caution"
          : allowCommunityScript && nas.drive_lock_script_workaround && freedomPolicy !== "require_open_m2_no_script"
            ? "caution"
            : "danger";
      return {
        policy: nas.sata_drive_lock_policy,
        status,
        minOsVersion,
        versionBadge: minOsVersion,
        note: `Main SATA bays enforce vendor HCL/first-party drive lock (${minOsVersion ?? nas.os_name}).`,
      };
    }
  }
}

function evaluateM2Lock(nas: NasModel, freedomPolicy: DriveFreedomPolicy): M2DriveLockStatus {
  const minOsVersion = nas.drive_lock_min_os_ver;
  const scriptAvailable = nas.drive_lock_script_workaround;
  const scriptUrl = scriptAvailable ? (nas.drive_lock_script_url ?? DEFAULT_SYNOLOGY_M2_SCRIPT_URL) : null;

  switch (nas.m2_drive_lock_policy) {
    case "open":
      return {
        policy: "open",
        status: "safe",
        minOsVersion,
        scriptWorkaroundAvailable: false,
        scriptUrl: null,
        note: "M.2 NVMe slots accept third-party SSDs for storage pools and caching without scripts.",
      };
    case "not_applicable":
      return {
        policy: "not_applicable",
        status: "safe",
        minOsVersion,
        scriptWorkaroundAvailable: false,
        scriptUrl: null,
        note: "No onboard M.2 NVMe slots on this chassis.",
      };
    case "warn_only":
      return {
        policy: "warn_only",
        status: "caution",
        minOsVersion,
        scriptWorkaroundAvailable: false,
        scriptUrl: null,
        note: "Third-party M.2 NVMe drives work with a non-blocking compatibility notice.",
      };
    case "hcl_required_pool":
    case "cache_only_hcl":
    case "vendor_locked": {
      const osTag = minOsVersion !== null ? ` (${minOsVersion})` : "";
      // Strict "no script" redline unconditionally blocks locked M.2 slots regardless of allowCommunityScript.
      if (freedomPolicy === "require_open_m2_no_script") {
        return {
          policy: nas.m2_drive_lock_policy,
          status: "danger",
          minOsVersion,
          scriptWorkaroundAvailable: scriptAvailable,
          scriptUrl,
          note: scriptAvailable
            ? `M.2 NVMe storage pools remain HCL-locked${osTag}; third-party NVMe pools require running the 007revad community script (${scriptUrl ?? DEFAULT_SYNOLOGY_M2_SCRIPT_URL}).`
            : `M.2 NVMe storage pools are locked to vendor-certified drives${osTag} with no community script workaround.`,
        };
      }

      if (scriptAvailable) {
        return {
          policy: nas.m2_drive_lock_policy,
          status: "caution",
          minOsVersion,
          scriptWorkaroundAvailable: true,
          scriptUrl,
          note: `M.2 NVMe storage pools require HCL drives officially${osTag}; third-party NVMe pools can be unlocked via the open-source 007revad script (${scriptUrl ?? DEFAULT_SYNOLOGY_M2_SCRIPT_URL}).`,
        };
      }

      return {
        policy: nas.m2_drive_lock_policy,
        status: freedomPolicy === "allow_vendor_lock" ? "caution" : "danger",
        minOsVersion,
        scriptWorkaroundAvailable: false,
        scriptUrl: null,
        note: `M.2 NVMe slots are restricted to vendor-certified drives${osTag}.`,
      };
    }
  }
}

/**
 * Evaluates separated SATA and M.2 drive lock policies alongside DSM/OS effective
 * versions, community script workarounds, and M.2 PCIe lane symmetry.
 */
export function evaluateDriveLock(
  nas: NasModel,
  m2Slots: readonly NasM2Slot[] = [],
  options: DriveLockEvalOptions = {},
): DriveLockEvalResult {
  const freedomPolicy = options.freedomPolicy ?? "require_open_sata";
  const allowCommunityScript = options.allowCommunityScript ?? false;

  const sata = evaluateSataLock(nas, freedomPolicy, allowCommunityScript);
  const m2 = evaluateM2Lock(nas, freedomPolicy);
  const m2SlotAnalysis = evaluateM2Slots(nas.id, m2Slots);
  const overallStatus = worstTrafficLight([sata.status, m2.status]);

  return {
    nasId: nas.id,
    overallStatus,
    sata,
    m2,
    m2SlotAnalysis,
    confidence: nas.confidence,
    sourceUrl: nas.source_urls[0] ?? nas.official_product_url,
    verifiedDate: nas.verified_date,
  };
}
