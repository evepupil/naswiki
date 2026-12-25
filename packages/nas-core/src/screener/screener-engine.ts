import type { ConfidenceTier, CpuProfile, CurrencyCode, NasM2Slot, NasModel } from "@homenas/catalog";
import { resolveRegionalPrice, roundTo, worstTrafficLight, type TrafficLightStatus } from "../common.js";
import { evaluateDriveLock, type DriveFreedomPolicy, type DriveLockEvalResult } from "./drive-lock-eval.js";
import { gradeTranscode, type MediaServerChoice, type TranscodeGradeResult } from "./transcode-grader.js";

export const NOISE_PRESETS = ["bedroom", "living_room", "unlimited"] as const;
export type NoisePreset = (typeof NOISE_PRESETS)[number];

export const NETWORK_REQUIREMENTS = ["1g", "2.5g", "10g_native", "10g_or_pcie"] as const;
export type NetworkRequirement = (typeof NETWORK_REQUIREMENTS)[number];

export const STORAGE_TYPE_FILTERS = ["any", "hdd", "all_flash"] as const;
export type StorageTypeFilter = (typeof STORAGE_TYPE_FILTERS)[number];

export const SCREENER_DIMENSIONS = ["transcode", "drive_lock", "memory", "network", "noise", "bays_budget"] as const;
export type ScreenerDimension = (typeof SCREENER_DIMENSIONS)[number];

export interface ScreenerConstraints {
  readonly required4kStreams: number;
  readonly requiresSubtitleBurnIn?: boolean;
  readonly requiresAv1Decode?: boolean;
  readonly requiresHdrToneMapping?: boolean;
  readonly mediaServer?: MediaServerChoice;
  readonly requiresImmichAi?: boolean;
  readonly heavyDockerOrVm?: boolean;
  readonly minRamGb?: number;
  readonly requireEccRam?: boolean;
  readonly allowUnofficialRam?: boolean;
  readonly driveFreedom: DriveFreedomPolicy;
  readonly allowDriveLockScript?: boolean;
  readonly minNetwork: NetworkRequirement;
  readonly noisePreset?: NoisePreset;
  readonly maxNoiseIdleDba?: number | null;
  readonly minBays?: number;
  readonly maxBays?: number;
  readonly storageType?: StorageTypeFilter;
  readonly maxBudget?: number | null;
  readonly budgetCurrency?: CurrencyCode;
  readonly includeDiscontinued?: boolean;
}

export interface ScreenerDimensionCell {
  readonly dimension: ScreenerDimension;
  readonly status: TrafficLightStatus;
  readonly summary: string;
  readonly detail: string;
  readonly confidence: ConfidenceTier;
  readonly sourceUrl: string;
  readonly verifiedDate: string;
}

export interface ScreenerRedFlag {
  readonly dimension: ScreenerDimension;
  readonly summary: string;
  readonly detail: string;
}

export interface ScreenerModelEvaluation {
  readonly nas: NasModel;
  readonly cpu: CpuProfile;
  readonly overallStatus: TrafficLightStatus;
  readonly score: number;
  readonly priceInBudgetCurrency: number;
  readonly budgetCurrency: CurrencyCode;
  readonly transcode: TranscodeGradeResult;
  readonly driveLock: DriveLockEvalResult;
  readonly cells: Readonly<Record<ScreenerDimension, ScreenerDimensionCell>>;
  readonly redFlags: readonly ScreenerRedFlag[];
  readonly cautionCount: number;
}

export interface ScreenerExclusion {
  readonly nas: NasModel;
  readonly cpu: CpuProfile;
  readonly redFlags: readonly ScreenerRedFlag[];
  readonly summaryLine: string;
  readonly evaluation: ScreenerModelEvaluation;
}

export interface ScreenerResult {
  readonly constraints: ScreenerConstraints;
  readonly recommended: readonly ScreenerModelEvaluation[];
  readonly top3: readonly ScreenerModelEvaluation[];
  readonly excludedModels: readonly ScreenerExclusion[];
  readonly totalEvaluated: number;
}

export interface ScreenerCatalogInput {
  readonly nasModels: readonly NasModel[];
  readonly cpuProfiles: readonly CpuProfile[];
  readonly nasM2Slots: readonly NasM2Slot[];
}

function resolveMaxNoiseDba(constraints: ScreenerConstraints): number | null {
  if (constraints.maxNoiseIdleDba !== undefined) {
    return constraints.maxNoiseIdleDba;
  }
  switch (constraints.noisePreset ?? "unlimited") {
    case "bedroom":
      return 21;
    case "living_room":
      return 24;
    case "unlimited":
      return null;
  }
}

function evaluateMemoryCell(nas: NasModel, constraints: ScreenerConstraints): ScreenerDimensionCell {
  const explicitMin = constraints.minRamGb ?? 0;
  const immichMin = constraints.requiresImmichAi === true ? 8 : 0;
  const dockerVmMin = constraints.heavyDockerOrVm === true ? 16 : 0;
  const targetRamGb = Math.max(explicitMin, immichMin, dockerVmMin);

  const officialMax = nas.ram_official_max_gb;
  const communityMax = nas.ram_community_max_gb ?? officialMax;
  const allowUnofficial = constraints.allowUnofficialRam ?? true;
  const requireEcc = constraints.requireEccRam ?? false;
  const slotInfo =
    nas.ram_form_factor === "soldered_only"
      ? `${String(nas.ram_soldered_gb)}GB soldered (0 upgrade slots)`
      : `${String(nas.ram_slots_total)} ${nas.ram_form_factor} slot(s), ${String(nas.ram_stock_gb)}GB stock`;

  const sourceUrl = nas.source_urls[0] ?? nas.official_product_url;

  if (requireEcc && !nas.ram_ecc_supported) {
    return {
      dimension: "memory",
      status: "danger",
      summary: "No ECC RAM support",
      detail: `${nas.model_name} uses non-ECC ${nas.ram_type} (${slotInfo}) and does not support ECC memory.`,
      confidence: nas.ram_confidence,
      sourceUrl,
      verifiedDate: nas.verified_date,
    };
  }

  if (targetRamGb > communityMax) {
    return {
      dimension: "memory",
      status: "danger",
      summary: `Max ${String(communityMax)}GB (${String(nas.ram_slots_total)} slot)`,
      detail: `${nas.model_name} has ${slotInfo} with an official ceiling of ${String(officialMax)}GB and community max of ${String(communityMax)}GB, below the ${String(targetRamGb)}GB target.`,
      confidence: nas.ram_confidence,
      sourceUrl,
      verifiedDate: nas.verified_date,
    };
  }

  if (targetRamGb > officialMax) {
    if (!allowUnofficial) {
      return {
        dimension: "memory",
        status: "danger",
        summary: `Official max ${String(officialMax)}GB`,
        detail: `${nas.model_name} officially caps at ${String(officialMax)}GB (${slotInfo}); reaching ${String(targetRamGb)}GB requires unofficial RAM (${String(communityMax)}GB community-tested).`,
        confidence: nas.ram_confidence,
        sourceUrl,
        verifiedDate: nas.verified_date,
      };
    }
    return {
      dimension: "memory",
      status: "caution",
      summary: `${String(officialMax)}GB official / ${String(communityMax)}GB community`,
      detail: `${nas.model_name} reaches ${String(targetRamGb)}GB via community-verified unofficial RAM (${slotInfo}; official max ${String(officialMax)}GB, community max ${String(communityMax)}GB).`,
      confidence: nas.ram_confidence,
      sourceUrl,
      verifiedDate: nas.verified_date,
    };
  }

  const upgradeNote =
    targetRamGb > nas.ram_stock_gb
      ? `Upgrade needed from ${String(nas.ram_stock_gb)}GB stock to ${String(targetRamGb)}GB`
      : `${String(nas.ram_stock_gb)}GB stock meets target`;
  const capacityLabel =
    communityMax > officialMax
      ? `${String(officialMax)}GB official / ${String(communityMax)}GB community`
      : `Up to ${String(officialMax)}GB`;

  return {
    dimension: "memory",
    status: "safe",
    summary: `${capacityLabel} (${String(nas.ram_slots_total)} slot)`,
    detail: `${upgradeNote} (${slotInfo}; ${nas.ram_type}${nas.ram_ecc_supported ? " ECC" : ""}).`,
    confidence: nas.ram_confidence,
    sourceUrl,
    verifiedDate: nas.verified_date,
  };
}

function evaluateNetworkCell(nas: NasModel, minNetwork: NetworkRequirement): ScreenerDimensionCell {
  const sourceUrl = nas.source_urls[0] ?? nas.official_product_url;
  const nativeLan = nas.max_native_lan_gbps;
  const hasPcie = nas.pcie_expansion_slot !== "none";
  const lanDesc = nas.lan_ports.map((p) => `${String(p.count)}x ${String(p.speed_gbps)}GbE`).join(" + ");

  switch (minNetwork) {
    case "1g":
      return {
        dimension: "network",
        status: "safe",
        summary: lanDesc,
        detail: `Native ${lanDesc} meets 1GbE baseline.`,
        confidence: nas.confidence,
        sourceUrl,
        verifiedDate: nas.verified_date,
      };
    case "2.5g":
      if (nativeLan >= 2.5) {
        return {
          dimension: "network",
          status: "safe",
          summary: lanDesc,
          detail: `Native ${lanDesc} satisfies >=2.5GbE requirement.`,
          confidence: nas.confidence,
          sourceUrl,
          verifiedDate: nas.verified_date,
        };
      }
      if (hasPcie) {
        return {
          dimension: "network",
          status: "caution",
          summary: `${lanDesc} (+PCIe slot)`,
          detail: `Native networking is ${lanDesc}; upgrading above 1GbE requires an add-in card in ${nas.pcie_expansion_slot}.`,
          confidence: nas.confidence,
          sourceUrl,
          verifiedDate: nas.verified_date,
        };
      }
      return {
        dimension: "network",
        status: "danger",
        summary: `${lanDesc} only`,
        detail: `${nas.model_name} is limited to ${lanDesc} with no internal PCIe network expansion slot.`,
        confidence: nas.confidence,
        sourceUrl,
        verifiedDate: nas.verified_date,
      };
    case "10g_native":
      if (nativeLan >= 10) {
        return {
          dimension: "network",
          status: "safe",
          summary: lanDesc,
          detail: `Native ${lanDesc} delivers out-of-the-box 10GbE throughput.`,
          confidence: nas.confidence,
          sourceUrl,
          verifiedDate: nas.verified_date,
        };
      }
      return {
        dimension: "network",
        status: "danger",
        summary: `${lanDesc} (no native 10G)`,
        detail: `${nas.model_name} tops out at ${String(nativeLan)}GbE natively and lacks built-in 10GbE.`,
        confidence: nas.confidence,
        sourceUrl,
        verifiedDate: nas.verified_date,
      };
    case "10g_or_pcie":
      if (nativeLan >= 10) {
        return {
          dimension: "network",
          status: "safe",
          summary: lanDesc,
          detail: `Native ${lanDesc} meets 10GbE target without an add-in card.`,
          confidence: nas.confidence,
          sourceUrl,
          verifiedDate: nas.verified_date,
        };
      }
      if (hasPcie) {
        return {
          dimension: "network",
          status: "caution",
          summary: `${lanDesc} + ${nas.pcie_expansion_slot}`,
          detail: `Supports 10GbE upgrade via ${nas.pcie_expansion_slot} add-in module (${nas.pcie_expansion_notes ?? "sold separately"}).`,
          confidence: nas.confidence,
          sourceUrl,
          verifiedDate: nas.verified_date,
        };
      }
      return {
        dimension: "network",
        status: "danger",
        summary: `${lanDesc} (no 10G/PCIe)`,
        detail: `${nas.model_name} has ${lanDesc} and no PCIe or Mini 10GbE expansion slot.`,
        confidence: nas.confidence,
        sourceUrl,
        verifiedDate: nas.verified_date,
      };
  }
}

function evaluateNoiseCell(nas: NasModel, maxNoiseDba: number | null): ScreenerDimensionCell {
  const sourceUrl = nas.source_urls[0] ?? nas.official_product_url;
  if (maxNoiseDba === null) {
    return {
      dimension: "noise",
      status: "safe",
      summary: nas.noise_idle_dba !== null ? `${String(nas.noise_idle_dba)} dBA idle` : "Undisclosed",
      detail: "No acoustic ceiling set by user.",
      confidence: nas.confidence,
      sourceUrl,
      verifiedDate: nas.verified_date,
    };
  }
  if (nas.noise_idle_dba === null) {
    return {
      dimension: "noise",
      status: "caution",
      summary: "Undisclosed dBA",
      detail: `Idle acoustics are undisclosed (${nas.noise_missing_reason ?? "undisclosed"}); cannot confirm <=${String(maxNoiseDba)} dBA target.`,
      confidence: nas.confidence,
      sourceUrl,
      verifiedDate: nas.verified_date,
    };
  }
  if (nas.noise_idle_dba <= maxNoiseDba) {
    return {
      dimension: "noise",
      status: "safe",
      summary: `${String(nas.noise_idle_dba)} dBA idle`,
      detail: `Rated at ${String(nas.noise_idle_dba)} dBA idle, within the <=${String(maxNoiseDba)} dBA quiet target.`,
      confidence: nas.confidence,
      sourceUrl,
      verifiedDate: nas.verified_date,
    };
  }
  if (nas.noise_idle_dba <= maxNoiseDba + 2) {
    return {
      dimension: "noise",
      status: "caution",
      summary: `${String(nas.noise_idle_dba)} dBA (borderline)`,
      detail: `Rated at ${String(nas.noise_idle_dba)} dBA idle, slightly above the ${String(maxNoiseDba)} dBA target.`,
      confidence: nas.confidence,
      sourceUrl,
      verifiedDate: nas.verified_date,
    };
  }
  return {
    dimension: "noise",
    status: "danger",
    summary: `${String(nas.noise_idle_dba)} dBA (too loud)`,
    detail: `Rated at ${String(nas.noise_idle_dba)} dBA idle, exceeding the <=${String(maxNoiseDba)} dBA ceiling.`,
    confidence: nas.confidence,
    sourceUrl,
    verifiedDate: nas.verified_date,
  };
}

function evaluateBaysAndBudgetCell(
  nas: NasModel,
  m2SlotCount: number,
  constraints: ScreenerConstraints,
  priceInBudgetCurrency: number,
  currency: CurrencyCode,
): ScreenerDimensionCell {
  const sourceUrl = nas.source_urls[0] ?? nas.official_product_url;
  const sataBays = nas.bays_35_sata + nas.bays_25_dedicated;
  const isAllFlash = sataBays === 0 && (nas.form_factor === "all_flash" || m2SlotCount > 0);
  const effectiveBays = isAllFlash ? m2SlotCount : sataBays;
  const storageType = constraints.storageType ?? "any";
  const minBays = constraints.minBays ?? 0;
  const maxBays = constraints.maxBays ?? 64;
  const maxBudget = constraints.maxBudget ?? null;

  const issues: string[] = [];
  let status: TrafficLightStatus = "safe";

  if (storageType === "all_flash" && !isAllFlash) {
    status = "danger";
    issues.push(`Chassis has ${String(sataBays)} SATA bay(s) and is not a pure all-flash NVMe NAS.`);
  } else if (storageType === "hdd" && sataBays === 0) {
    status = "danger";
    issues.push(`All-flash NVMe chassis (${String(m2SlotCount)}x M.2) has no 3.5"/2.5" SATA HDD bays.`);
  } else if (effectiveBays < minBays || effectiveBays > maxBays) {
    status = "danger";
    const bayKind = isAllFlash ? "M.2 NVMe" : "internal SATA";
    issues.push(
      `Chassis provides ${String(effectiveBays)} ${bayKind} bay(s), outside the requested ${String(minBays)}-${String(maxBays)} bay range.`,
    );
  }

  if (maxBudget !== null && priceInBudgetCurrency > 0) {
    if (priceInBudgetCurrency > maxBudget * 1.1) {
      status = "danger";
      issues.push(
        `Chassis MSRP (${String(priceInBudgetCurrency)} ${currency}) exceeds budget ceiling (${String(maxBudget)} ${currency}) by more than 10%.`,
      );
    } else if (priceInBudgetCurrency > maxBudget) {
      status = worstTrafficLight([status, "caution"]);
      issues.push(
        `Chassis MSRP (${String(priceInBudgetCurrency)} ${currency}) is slightly above budget (${String(maxBudget)} ${currency}).`,
      );
    }
  }

  const priceLabel = priceInBudgetCurrency > 0 ? `${String(priceInBudgetCurrency)} ${currency}` : "Price TBD";
  const baySummary = isAllFlash ? `${String(m2SlotCount)}-bay NVMe` : `${String(sataBays)}-bay`;

  return {
    dimension: "bays_budget",
    status,
    summary: `${baySummary} · ${priceLabel}`,
    detail: issues.length > 0 ? issues.join(" ") : `${baySummary} and ${priceLabel} fit target range.`,
    confidence: nas.confidence,
    sourceUrl,
    verifiedDate: nas.verified_date,
  };
}

function computeMatchScore(
  nas: NasModel,
  cpu: CpuProfile,
  cells: Readonly<Record<ScreenerDimension, ScreenerDimensionCell>>,
  driveLock: DriveLockEvalResult,
): number {
  let score = 100;
  for (const dim of SCREENER_DIMENSIONS) {
    const cell = cells[dim];
    if (cell.status === "danger") {
      score -= 35;
    } else if (cell.status === "caution") {
      score -= 10;
    }
  }

  // Headroom bonuses for ranking among passing candidates
  score += Math.min(10, cpu.est_4k_streams * 1.2);
  if (nas.sata_drive_lock_policy === "open" && nas.m2_drive_lock_policy === "open") {
    score += 6;
  }
  if (nas.max_native_lan_gbps >= 10) {
    score += 5;
  } else if (nas.max_native_lan_gbps >= 2.5) {
    score += 2.5;
  }
  if (nas.supports_third_party_os) {
    score += 3;
  }
  if (driveLock.m2SlotAnalysis.isAsymmetric) {
    score -= 2;
  }

  return roundTo(Math.max(0, Math.min(100, score)), 1);
}

/**
 * Runs deterministic multi-constraint traffic-light evaluation across all catalog NAS
 * models, producing a ranked Top 3 shortlist plus an explicit "Why not X" exclusion list.
 */
export function runNasScreener(constraints: ScreenerConstraints, catalog: ScreenerCatalogInput): ScreenerResult {
  const cpuById = new Map(catalog.cpuProfiles.map((cpu) => [cpu.id, cpu]));
  const budgetCurrency = constraints.budgetCurrency ?? "USD";
  const maxNoiseDba = resolveMaxNoiseDba(constraints);
  const includeDiscontinued = constraints.includeDiscontinued ?? false;

  const recommended: ScreenerModelEvaluation[] = [];
  const excludedModels: ScreenerExclusion[] = [];

  for (const nas of catalog.nasModels) {
    if (!includeDiscontinued && nas.status === "discontinued") {
      continue;
    }
    const cpu = cpuById.get(nas.cpu_id);
    if (cpu === undefined) {
      continue;
    }

    const transcodeReq: {
      required4kStreams: number;
      requiresSubtitleBurnIn?: boolean;
      requiresAv1Decode?: boolean;
      requiresHdrToneMapping?: boolean;
      mediaServer?: MediaServerChoice;
      requiresImmichAi?: boolean;
    } = {
      required4kStreams: constraints.required4kStreams,
    };
    if (constraints.requiresSubtitleBurnIn !== undefined) {
      transcodeReq.requiresSubtitleBurnIn = constraints.requiresSubtitleBurnIn;
    }
    if (constraints.requiresAv1Decode !== undefined) {
      transcodeReq.requiresAv1Decode = constraints.requiresAv1Decode;
    }
    if (constraints.requiresHdrToneMapping !== undefined) {
      transcodeReq.requiresHdrToneMapping = constraints.requiresHdrToneMapping;
    }
    if (constraints.mediaServer !== undefined) {
      transcodeReq.mediaServer = constraints.mediaServer;
    }
    if (constraints.requiresImmichAi !== undefined) {
      transcodeReq.requiresImmichAi = constraints.requiresImmichAi;
    }

    const transcode = gradeTranscode(cpu, transcodeReq);
    const driveLock = evaluateDriveLock(nas, catalog.nasM2Slots, {
      freedomPolicy: constraints.driveFreedom,
      allowCommunityScript: constraints.allowDriveLockScript ?? false,
    });

    const priceInBudgetCurrency = resolveRegionalPrice(nas, budgetCurrency);

    const transcodeCell: ScreenerDimensionCell = {
      dimension: "transcode",
      status: transcode.status,
      summary: transcode.hasIgpu
        ? `~${String(transcode.est4kStreams)}x 4K (${transcode.igpuName ?? "iGPU"})`
        : "No iGPU (Direct Play only)",
      detail: [...transcode.reasons, ...transcode.warnings].join(" "),
      confidence: transcode.confidence,
      sourceUrl: transcode.sourceUrl,
      verifiedDate: transcode.verifiedDate,
    };

    const sataBadge = driveLock.sata.versionBadge !== null ? ` (${driveLock.sata.versionBadge})` : "";
    const driveLockCell: ScreenerDimensionCell = {
      dimension: "drive_lock",
      status: driveLock.overallStatus,
      summary: `SATA: ${driveLock.sata.status}${sataBadge} · M.2: ${driveLock.m2.status}`,
      detail: [driveLock.sata.note, driveLock.m2.note, ...driveLock.m2SlotAnalysis.warnings].join(" "),
      confidence: driveLock.confidence,
      sourceUrl: driveLock.sourceUrl,
      verifiedDate: driveLock.verifiedDate,
    };

    const memoryCell = evaluateMemoryCell(nas, constraints);
    const networkCell = evaluateNetworkCell(nas, constraints.minNetwork);
    const noiseCell = evaluateNoiseCell(nas, maxNoiseDba);
    const baysBudgetCell = evaluateBaysAndBudgetCell(
      nas,
      driveLock.m2SlotAnalysis.slotCount,
      constraints,
      priceInBudgetCurrency,
      budgetCurrency,
    );

    const cells: Record<ScreenerDimension, ScreenerDimensionCell> = {
      transcode: transcodeCell,
      drive_lock: driveLockCell,
      memory: memoryCell,
      network: networkCell,
      noise: noiseCell,
      bays_budget: baysBudgetCell,
    };

    const redFlags: ScreenerRedFlag[] = [];
    let cautionCount = 0;
    for (const dim of SCREENER_DIMENSIONS) {
      const cell = cells[dim];
      if (cell.status === "danger") {
        redFlags.push({
          dimension: dim,
          summary: cell.summary,
          detail: cell.detail,
        });
      } else if (cell.status === "caution") {
        cautionCount += 1;
      }
    }

    const overallStatus = worstTrafficLight(SCREENER_DIMENSIONS.map((d) => cells[d].status));
    const score = computeMatchScore(nas, cpu, cells, driveLock);

    const evaluation: ScreenerModelEvaluation = {
      nas,
      cpu,
      overallStatus,
      score,
      priceInBudgetCurrency,
      budgetCurrency,
      transcode,
      driveLock,
      cells,
      redFlags,
      cautionCount,
    };

    if (redFlags.length > 0) {
      excludedModels.push({
        nas,
        cpu,
        redFlags,
        summaryLine: `${nas.full_name} excluded: ${redFlags.map((f) => `${f.dimension} (${f.summary})`).join("; ")}`,
        evaluation,
      });
    } else {
      recommended.push(evaluation);
    }
  }

  recommended.sort((a, b) => {
    if (a.cautionCount !== b.cautionCount) {
      return a.cautionCount - b.cautionCount;
    }
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.nas.id.localeCompare(b.nas.id);
  });

  excludedModels.sort((a, b) => {
    if (a.redFlags.length !== b.redFlags.length) {
      return a.redFlags.length - b.redFlags.length;
    }
    return a.nas.id.localeCompare(b.nas.id);
  });

  return {
    constraints,
    recommended,
    top3: recommended.slice(0, 3),
    excludedModels,
    totalEvaluated: recommended.length + excludedModels.length,
  };
}
