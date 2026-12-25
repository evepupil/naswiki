import {
  convertCurrency,
  type ConfidenceTier,
  type CpuProfile,
  type CurrencyCode,
  type MarketRegion,
  type NasM2Slot,
  type NasModel,
  type RefHdd,
} from "@homenas/catalog";
import {
  DEFAULT_SYNOLOGY_M2_SCRIPT_URL,
  getRegionDefaultCurrency,
  resolveRegionalPrice,
  roundTo,
  sanitizeNonNegative,
  worstTrafficLight,
  type TrafficLightStatus,
} from "../common.js";
import { evaluateDriveLock, type DriveLockEvalResult } from "../screener/drive-lock-eval.js";
import { classifyDriveRecordingRisk, TB_TO_TIB } from "../tco/capacity-tib.js";

export const SYNOLOGY_ECOSYSTEM_DEPENDENCIES = [
  "shr_mixed_drives",
  "synology_photos",
  "active_backup",
  "surveillance_station",
  "hyper_backup",
  "plex_4k_hw_transcode",
  "docker_files_only",
] as const;
export type SynologyEcosystemDependency = (typeof SYNOLOGY_ECOSYSTEM_DEPENDENCIES)[number];

export type ReverseDowngradeCode =
  | "igpu_transcode_loss"
  | "ten_gbe_slot_loss"
  | "expansion_unit_incompatible"
  | "bay_count_loss"
  | "ecc_ram_loss"
  | "smr_drive_migration_risk";

export interface ReverseDowngradeAlert {
  readonly code: ReverseDowngradeCode;
  readonly severity: "caution" | "danger";
  readonly title: string;
  readonly detail: string;
}

export interface EcosystemFrictionItem {
  readonly dependency: SynologyEcosystemDependency;
  readonly friction: "none" | "low" | "medium" | "high";
  readonly replacementStack: string;
  readonly detail: string;
}

export interface RamSpecSnapshot {
  readonly stockGb: number;
  readonly officialMaxGb: number;
  readonly communityMaxGb: number | null;
  readonly slotsTotal: number;
  readonly solderedGb: number;
  readonly ramType: NasModel["ram_type"];
  readonly eccSupported: boolean;
  readonly confidence: ConfidenceTier;
  readonly notes: string | null;
}

export interface MigrationCostBreakdown {
  readonly currency: CurrencyCode;
  readonly chassisCost: number;
  readonly stagingBackupRequired: boolean;
  readonly stagingBackupDriveCount: number;
  readonly stagingDriveUnitTb: number;
  readonly stagingBackupCost: number;
  readonly estimatedTotalMigrationCost: number;
  readonly estimatedDowntimeHours: number;
}

export interface MigrationChecklistStep {
  readonly id: string;
  readonly phase: "pre_flight" | "backup" | "hardware" | "cutover" | "verify";
  readonly title: string;
  readonly detail: string;
  readonly required: boolean;
  readonly checked: false;
}

export interface MigrationCandidateCard {
  readonly targetNas: NasModel;
  readonly targetCpu: CpuProfile;
  readonly isSameBrand: boolean;
  readonly migrationType: "in_place_drive_swap" | "cold_backup_and_rebuild";
  readonly overallStatus: TrafficLightStatus;
  readonly score: number;
  readonly reverseDowngradeDanger: boolean;
  readonly reverseDowngrades: readonly ReverseDowngradeAlert[];
  readonly driveLock: DriveLockEvalResult;
  readonly ramComparison: {
    readonly source: RamSpecSnapshot;
    readonly target: RamSpecSnapshot;
  };
  readonly migrationCost: MigrationCostBreakdown;
  readonly ecosystemFriction: readonly EcosystemFrictionItem[];
  readonly checklist: readonly MigrationChecklistStep[];
}

export interface MigrationInput {
  readonly sourceNasId: string;
  readonly candidateNasIds?: readonly string[];
  readonly dependencies: readonly SynologyEcosystemDependency[];
  readonly existingDataTb: number;
  readonly existingHdd?: RefHdd | null;
  readonly existingDrivesAreSmr?: boolean;
  readonly hasSpareBackupDrives: boolean;
  readonly willingToRunScript: boolean;
  readonly region?: MarketRegion;
  readonly currency?: CurrencyCode;
}

export interface MigrationCatalogInput {
  readonly nasModels: readonly NasModel[];
  readonly cpuProfiles: readonly CpuProfile[];
  readonly nasM2Slots: readonly NasM2Slot[];
}

export interface MigrationAnalysisResult {
  readonly sourceNas: NasModel;
  readonly sourceCpu: CpuProfile;
  readonly input: MigrationInput;
  readonly currency: CurrencyCode;
  readonly sameBrandCandidates: readonly MigrationCandidateCard[];
  readonly crossBrandCandidates: readonly MigrationCandidateCard[];
  readonly allCandidates: readonly MigrationCandidateCard[];
}

function buildRamSnapshot(nas: NasModel): RamSpecSnapshot {
  return {
    stockGb: nas.ram_stock_gb,
    officialMaxGb: nas.ram_official_max_gb,
    communityMaxGb: nas.ram_community_max_gb,
    slotsTotal: nas.ram_slots_total,
    solderedGb: nas.ram_soldered_gb,
    ramType: nas.ram_type,
    eccSupported: nas.ram_ecc_supported,
    confidence: nas.ram_confidence,
    notes: nas.ram_notes,
  };
}

function formatHumanExpansionProtocol(protocol: NasModel["expansion_port_protocol"]): string {
  switch (protocol) {
    case "esata_dx517":
      return "eSATA";
    case "usbc_proprietary_dx525":
      return "Proprietary USB-C";
    case "usb_generic":
      return "USB";
    case "sas_sff":
      return "SAS SFF";
    case "pcie_external":
      return "External PCIe";
    case "none":
      return "None";
  }
}

function formatHumanPcieSlot(slot: NasModel["pcie_expansion_slot"]): string {
  switch (slot) {
    case "proprietary_mini_10g":
      return "Proprietary Mini 10GbE slot";
    case "pcie_gen3_x2_half":
      return "PCIe Gen3 x2 slot";
    case "pcie_gen3_x4_half":
      return "PCIe Gen3 x4 slot";
    case "pcie_gen3_x8_half":
      return "PCIe Gen3 x8 slot";
    case "pcie_gen4_x4_half":
      return "PCIe Gen4 x4 slot";
    case "pcie_gen4_x8_half":
      return "PCIe Gen4 x8 slot";
    case "none":
      return "None";
  }
}

function formatHumanRamType(ramType: NasModel["ram_type"]): string {
  return ramType.replace(/_/g, " ");
}

function detectReverseDowngrades(
  sourceNas: NasModel,
  sourceCpu: CpuProfile,
  targetNas: NasModel,
  targetCpu: CpuProfile,
  dependencies: readonly SynologyEcosystemDependency[],
): ReverseDowngradeAlert[] {
  const alerts: ReverseDowngradeAlert[] = [];
  const needs4kTranscode = dependencies.includes("plex_4k_hw_transcode");

  if (sourceCpu.has_igpu && !targetCpu.has_igpu) {
    alerts.push({
      code: "igpu_transcode_loss",
      severity: needs4kTranscode ? "danger" : "caution",
      title: `Reverse Downgrade: Loses Integrated GPU (${sourceCpu.igpu_name ?? sourceCpu.name} -> ${targetCpu.name})`,
      detail: needs4kTranscode
        ? `${sourceNas.model_name} has ${sourceCpu.igpu_name ?? "Intel QuickSync"} for 4K hardware transcoding, whereas ${targetNas.model_name} (${targetCpu.name}) has no iGPU and breaks real-time Plex/Jellyfin 4K transcoding.`
        : `${targetNas.model_name} (${targetCpu.name}) removes the integrated GPU present on ${sourceNas.model_name}; future hardware transcoding or OpenVINO photo acceleration will be unavailable.`,
    });
  }

  const sourceHas10gPath = sourceNas.max_native_lan_gbps >= 10 || sourceNas.pcie_expansion_slot !== "none";
  const targetHas10gPath = targetNas.max_native_lan_gbps >= 10 || targetNas.pcie_expansion_slot !== "none";
  if (sourceHas10gPath && !targetHas10gPath) {
    alerts.push({
      code: "ten_gbe_slot_loss",
      severity: sourceNas.max_native_lan_gbps >= 10 ? "danger" : "caution",
      title: "Reverse Downgrade: Loses 10GbE / Mini PCIe Upgrade Slot",
      detail: `${sourceNas.model_name} provides ${sourceNas.max_native_lan_gbps >= 10 ? "native 10GbE" : formatHumanPcieSlot(sourceNas.pcie_expansion_slot)}, while ${targetNas.model_name} caps at ${String(targetNas.max_native_lan_gbps)}GbE with no PCIe/Mini 10GbE expansion slot.`,
    });
  }

  if (
    sourceNas.brand_id === targetNas.brand_id &&
    sourceNas.expansion_port_protocol !== "none" &&
    sourceNas.expansion_port_protocol !== targetNas.expansion_port_protocol
  ) {
    const targetExpText =
      targetNas.expansion_port_protocol === "none"
        ? "has no expansion unit port"
        : `requires ${formatHumanExpansionProtocol(targetNas.expansion_port_protocol)} (${targetNas.expansion_unit_models.join(", ") || "new proprietary unit"})`;
    alerts.push({
      code: "expansion_unit_incompatible",
      severity: "caution",
      title:
        targetNas.expansion_port_protocol === "none" ? "Expansion Port Removed" : "Expansion Unit Protocol Changed",
      detail: `${sourceNas.model_name} uses ${formatHumanExpansionProtocol(sourceNas.expansion_port_protocol)} (${sourceNas.expansion_unit_models.join(", ") || "legacy unit"}), while ${targetNas.model_name} ${targetExpText}; older expansion enclosures cannot attach.`,
    });
  }

  const sourceBays = sourceNas.bays_35_sata + sourceNas.bays_25_dedicated;
  const targetBays = targetNas.bays_35_sata + targetNas.bays_25_dedicated;
  if (targetBays < sourceBays) {
    alerts.push({
      code: "bay_count_loss",
      severity: "caution",
      title: `Fewer Internal Drive Bays (${String(sourceBays)} -> ${String(targetBays)})`,
      detail: `${targetNas.model_name} has fewer internal SATA bays than ${sourceNas.model_name}; existing multi-drive arrays will not fit directly.`,
    });
  }

  if (sourceNas.ram_ecc_supported && !targetNas.ram_ecc_supported) {
    alerts.push({
      code: "ecc_ram_loss",
      severity: "caution",
      title: "Loses ECC Memory Support",
      detail: `${sourceNas.model_name} supports ECC memory, whereas ${targetNas.model_name} uses non-ECC ${formatHumanRamType(targetNas.ram_type)}.`,
    });
  }

  return alerts;
}

function estimateStagingBackupCost(
  existingDataTib: number,
  isSameBrand: boolean,
  hasSpareBackupDrives: boolean,
  currency: CurrencyCode,
): { readonly driveCount: number; readonly unitTb: number; readonly cost: number } {
  const safeDataTib = sanitizeNonNegative(existingDataTib, 0);
  if (isSameBrand || hasSpareBackupDrives || safeDataTib <= 0) {
    return { driveCount: 0, unitTb: 0, cost: 0 };
  }
  const decimals = currency === "JPY" ? 0 : 2;
  // External drive usable binary capacity accounts for TB->TiB (~0.9095) and ~2% filesystem overhead.
  const usable8TbInTib = 8 * TB_TO_TIB * 0.98; // ~7.13 TiB
  const usable16TbInTib = 16 * TB_TO_TIB * 0.98; // ~14.26 TiB

  if (safeDataTib <= usable8TbInTib) {
    return {
      driveCount: 1,
      unitTb: 8,
      cost: roundTo(convertCurrency(169, "USD", currency), decimals),
    };
  }
  const driveCount = Math.ceil(safeDataTib / usable16TbInTib);
  const unitUsd = 289;
  return {
    driveCount,
    unitTb: 16,
    cost: roundTo(convertCurrency(unitUsd * driveCount, "USD", currency), decimals),
  };
}

function evaluateEcosystemFriction(
  dependencies: readonly SynologyEcosystemDependency[],
  isSameBrand: boolean,
  targetNas: NasModel,
  targetCpu: CpuProfile,
): EcosystemFrictionItem[] {
  return dependencies.map((dep): EcosystemFrictionItem => {
    if (isSameBrand) {
      if (dep === "plex_4k_hw_transcode" && !targetCpu.has_igpu) {
        return {
          dependency: dep,
          friction: "high",
          replacementStack: "External N100 mini PC transcode companion or Direct Play client",
          detail: `${targetNas.model_name} (${targetCpu.name}) has no iGPU; Plex/Jellyfin 4K hardware transcoding fails natively.`,
        };
      }
      return {
        dependency: dep,
        friction: "none",
        replacementStack: `Native ${targetNas.os_name}`,
        detail: `Preserved natively when migrating inside the ${targetNas.os_name} ecosystem.`,
      };
    }

    switch (dep) {
      case "shr_mixed_drives":
        return {
          dependency: dep,
          friction: "high",
          replacementStack: targetNas.supports_third_party_os
            ? "Unraid (mixed drive sizes) or matching-size RAID5/ZFS"
            : "Matching-capacity RAID 5 / RAID 6",
          detail:
            "Synology SHR mixed-capacity pooling is proprietary; moving to standard RAID 5/ZFS caps all drives to the smallest disk unless running Unraid.",
        };
      case "synology_photos":
        return {
          dependency: dep,
          friction: "medium",
          replacementStack: "Immich (Docker)",
          detail:
            targetCpu.immich_accel === "openvino_igpu"
              ? "Immich replaces Synology Photos with stronger AI search and OpenVINO iGPU acceleration; requires one-time library re-indexing and mobile app switch."
              : "Immich replaces Synology Photos in Docker; requires one-time migration and mobile app switch.",
        };
      case "active_backup":
        return {
          dependency: dep,
          friction: "high",
          replacementStack: "Veeam Agent + SMB, Proxmox Backup Server, or UrBackup",
          detail:
            "Active Backup for Business has no turnkey 1:1 equivalent in UGOS/TOS/QTS; bare-metal PC/VM backups need Veeam or PBS reconfiguration.",
        };
      case "surveillance_station":
        return {
          dependency: dep,
          friction: "high",
          replacementStack: "Frigate NVR (Docker) or Scrypted NVR",
          detail:
            "Existing Synology camera licenses do not transfer across brands; Frigate NVR with Intel OpenVINO or Coral TPU is the primary self-hosted replacement.",
        };
      case "hyper_backup":
        return {
          dependency: dep,
          friction: "medium",
          replacementStack: "Restic / BorgBackup / Kopia / rclone",
          detail:
            "Encrypted `.hbk` Hyper Backup archives remain readable via Hyper Backup Explorer, while ongoing scheduled backups move to Restic, Borg, or Kopia.",
        };
      case "plex_4k_hw_transcode":
        return {
          dependency: dep,
          friction: targetCpu.has_igpu ? "low" : "high",
          replacementStack: "Plex (Plex Pass) or Jellyfin (free QuickSync) in Docker",
          detail: targetCpu.has_igpu
            ? `${targetCpu.name} (${targetCpu.igpu_name ?? "iGPU"}) handles ~${String(targetCpu.est_4k_streams)} concurrent 4K hardware streams cleanly via Docker.`
            : `${targetCpu.name} lacks an iGPU and cannot hardware-transcode 4K streams.`,
        };
      case "docker_files_only":
        return {
          dependency: dep,
          friction: "low",
          replacementStack: "Docker Compose + standard SMB/NFS shares",
          detail:
            "Cleanest cross-brand migration profile: copy Compose stacks, volumes, and SMB shares after initializing the new pool.",
        };
    }
  });
}

function buildMigrationChecklist(params: {
  readonly sourceNas: NasModel;
  readonly targetNas: NasModel;
  readonly isSameBrand: boolean;
  readonly existingDataTb: number;
  readonly stagingDrivesNeeded: number;
  readonly dependencies: readonly SynologyEcosystemDependency[];
  readonly driveLock: DriveLockEvalResult;
  readonly willingToRunScript: boolean;
}): MigrationChecklistStep[] {
  const steps: MigrationChecklistStep[] = [
    {
      id: "verify-321-backup",
      phase: "pre_flight",
      title: "Verify 3-2-1 off-box backup before touching any drives",
      detail: `Confirm critical data from ${params.sourceNas.model_name} (~${String(params.existingDataTb)} TB) has a tested independent copy.`,
      required: true,
      checked: false,
    },
    {
      id: "export-docker-config",
      phase: "pre_flight",
      title: "Export Docker Compose files, app configs, and system settings",
      detail: "Back up Compose YAML files, `.env` secrets, bind-mount paths, and user/UID mappings.",
      required: true,
      checked: false,
    },
  ];

  if (params.isSameBrand) {
    steps.push(
      {
        id: "check-dsm-min-version",
        phase: "pre_flight",
        title: `Update target firmware (${params.targetNas.drive_lock_min_os_ver ?? params.targetNas.os_name})`,
        detail:
          params.targetNas.drive_lock_min_os_ver !== null
            ? `Ensure ${params.targetNas.model_name} runs ${params.targetNas.drive_lock_min_os_ver} so third-party SATA drives remain unrestricted.`
            : `Ensure target ${params.targetNas.os_name} version is at or newer than source OS.`,
        required: true,
        checked: false,
      },
      {
        id: "label-drive-bay-order",
        phase: "hardware",
        title: "Power down cleanly and label every drive tray with its bay number",
        detail: "Move SATA drives into the matching bay order on the new chassis for in-place HDD migration.",
        required: true,
        checked: false,
      },
    );
  } else {
    steps.push(
      {
        id: "stage-cold-backup",
        phase: "backup",
        title:
          params.stagingDrivesNeeded > 0
            ? `Provision ${String(params.stagingDrivesNeeded)} external cold-backup drive(s) and mirror ${String(params.existingDataTb)} TB`
            : `Mirror ${String(params.existingDataTb)} TB to existing spare cold-backup drives`,
        detail:
          "Cross-brand migration requires wiping and rebuilding disks in the new NAS filesystem; never move populated drives directly without a verified copy.",
        required: true,
        checked: false,
      },
      {
        id: "init-target-pool",
        phase: "hardware",
        title: `Initialize storage pool on ${params.targetNas.model_name} (${params.targetNas.os_name})`,
        detail: "Create RAID/ZFS pool with CMR drives, verify SMART health, and configure SMB/NFS shares.",
        required: true,
        checked: false,
      },
      {
        id: "restore-and-checksum",
        phase: "cutover",
        title: "Restore data via rsync/SMB and verify checksums",
        detail: "Use `rsync -avh --checksum` or snapshot verification before repurposing staging backup drives.",
        required: true,
        checked: false,
      },
    );
  }

  if (
    params.driveLock.m2.scriptWorkaroundAvailable &&
    params.driveLock.m2.policy !== "open" &&
    params.driveLock.m2.policy !== "not_applicable"
  ) {
    steps.push({
      id: "m2-script-check",
      phase: "cutover",
      title: params.willingToRunScript
        ? "Run 007revad M.2 unlock script before creating third-party NVMe pool"
        : "Use vendor-certified HCL NVMe SSDs or keep M.2 slots unpopulated",
      detail: `Reference: ${params.driveLock.m2.scriptUrl ?? DEFAULT_SYNOLOGY_M2_SCRIPT_URL}. Re-run via Task Scheduler after major OS updates if using script unlock.`,
      required: false,
      checked: false,
    });
  }

  if (!params.isSameBrand && params.dependencies.includes("synology_photos")) {
    steps.push({
      id: "migrate-photos-immich",
      phase: "cutover",
      title: "Import photo library into Immich and enable hardware ML acceleration",
      detail:
        "Point Immich external library or CLI import at your copied photo folders and verify mobile background sync.",
      required: false,
      checked: false,
    });
  }

  steps.push({
    id: "post-migration-scrub",
    phase: "verify",
    title: "Run initial data scrub, SMART extended test, and UPS USB shutdown test",
    detail: "Confirm zero read/checksum errors and verify automatic safe shutdown on simulated power loss.",
    required: true,
    checked: false,
  });

  return steps;
}

/**
 * Evaluates staying on Synology vs migrating cross-brand from an existing Synology NAS,
 * flagging reverse hardware downgrades, real staging backup costs, ecosystem friction,
 * official vs unofficial RAM ceilings, and a dynamic checkable migration checklist.
 */
export function evaluateSynologyMigration(
  input: MigrationInput,
  catalog: MigrationCatalogInput,
): MigrationAnalysisResult {
  const nasById = new Map(catalog.nasModels.map((n) => [n.id, n]));
  const cpuById = new Map(catalog.cpuProfiles.map((c) => [c.id, c]));

  const sourceNas = nasById.get(input.sourceNasId);
  if (sourceNas === undefined) {
    throw new Error(`Unknown sourceNasId: '${input.sourceNasId}'`);
  }
  const sourceCpu = cpuById.get(sourceNas.cpu_id);
  if (sourceCpu === undefined) {
    throw new Error(`Unknown CPU profile '${sourceNas.cpu_id}' for source NAS '${sourceNas.id}'`);
  }

  const region = input.region ?? "US";
  const currency = input.currency ?? getRegionDefaultCurrency(region);
  const decimals = currency === "JPY" ? 0 : 2;
  const existingDataTb = sanitizeNonNegative(input.existingDataTb, 0);
  const existingHddRisk =
    input.existingHdd !== undefined && input.existingHdd !== null
      ? classifyDriveRecordingRisk(input.existingHdd)
      : null;
  const hasSmrOldDrives = input.existingDrivesAreSmr === true || existingHddRisk?.isSmr === true;

  const candidateModels =
    input.candidateNasIds !== undefined && input.candidateNasIds.length > 0
      ? input.candidateNasIds
          .map((id) => nasById.get(id))
          .filter((n): n is NasModel => n !== undefined && n.id !== sourceNas.id)
      : catalog.nasModels.filter((n) => n.id !== sourceNas.id && n.status !== "discontinued");

  const allCandidates: MigrationCandidateCard[] = [];

  for (const targetNas of candidateModels) {
    const targetCpu = cpuById.get(targetNas.cpu_id);
    if (targetCpu === undefined) {
      continue;
    }

    const isSameBrand = targetNas.brand_id === sourceNas.brand_id;
    const migrationType = isSameBrand ? "in_place_drive_swap" : "cold_backup_and_rebuild";

    const reverseDowngrades = detectReverseDowngrades(sourceNas, sourceCpu, targetNas, targetCpu, input.dependencies);
    if (hasSmrOldDrives) {
      reverseDowngrades.push({
        code: "smr_drive_migration_risk",
        severity: "danger",
        title: "Existing SMR Drives Detected — Do Not Rebuild Multi-Bay RAID",
        detail:
          existingHddRisk?.reason ??
          "Existing shingled (SMR) drives risk stalling and dropping out during array rebuild or migration; replace with CMR NAS drives before migrating.",
      });
    }
    const reverseDowngradeDanger = reverseDowngrades.some((alert) => alert.severity === "danger");

    const driveLock = evaluateDriveLock(targetNas, catalog.nasM2Slots, {
      freedomPolicy: input.willingToRunScript ? "require_open_sata" : "require_open_m2_no_script",
      allowCommunityScript: input.willingToRunScript,
    });

    const chassisCost = roundTo(resolveRegionalPrice(targetNas, currency), decimals);
    const staging = estimateStagingBackupCost(existingDataTb, isSameBrand, input.hasSpareBackupDrives, currency);
    const estimatedTotalMigrationCost = roundTo(chassisCost + staging.cost, decimals);
    const estimatedDowntimeHours = isSameBrand ? 2 : Math.max(4, Math.ceil(existingDataTb * 3.5));

    const ecosystemFriction = evaluateEcosystemFriction(input.dependencies, isSameBrand, targetNas, targetCpu);

    const checklist = buildMigrationChecklist({
      sourceNas,
      targetNas,
      isSameBrand,
      existingDataTb,
      stagingDrivesNeeded: staging.driveCount,
      dependencies: input.dependencies,
      driveLock,
      willingToRunScript: input.willingToRunScript,
    });

    const statuses: TrafficLightStatus[] = [...reverseDowngrades.map((a) => a.severity), driveLock.overallStatus];
    if (ecosystemFriction.some((f) => f.friction === "high")) {
      statuses.push("caution");
    }
    const overallStatus = worstTrafficLight(statuses);

    let score = 100;
    for (const alert of reverseDowngrades) {
      score -= alert.severity === "danger" ? 40 : 12;
    }
    if (driveLock.overallStatus === "danger") {
      score -= 20;
    } else if (driveLock.overallStatus === "caution") {
      score -= 8;
    }
    for (const item of ecosystemFriction) {
      if (item.friction === "high") {
        score -= 10;
      } else if (item.friction === "medium") {
        score -= 5;
      }
    }
    if (staging.cost > 0) {
      score -= 6;
    }
    if (targetCpu.has_igpu && targetCpu.est_4k_streams > sourceCpu.est_4k_streams) {
      score += 8;
    }
    if (targetNas.max_native_lan_gbps > sourceNas.max_native_lan_gbps) {
      score += 5;
    }

    allCandidates.push({
      targetNas,
      targetCpu,
      isSameBrand,
      migrationType,
      overallStatus,
      score: roundTo(Math.max(0, Math.min(100, score)), 1),
      reverseDowngradeDanger,
      reverseDowngrades,
      driveLock,
      ramComparison: {
        source: buildRamSnapshot(sourceNas),
        target: buildRamSnapshot(targetNas),
      },
      migrationCost: {
        currency,
        chassisCost,
        stagingBackupRequired: !isSameBrand,
        stagingBackupDriveCount: staging.driveCount,
        stagingDriveUnitTb: staging.unitTb,
        stagingBackupCost: staging.cost,
        estimatedTotalMigrationCost,
        estimatedDowntimeHours,
      },
      ecosystemFriction,
      checklist,
    });
  }

  allCandidates.sort((a, b) => {
    if (a.reverseDowngradeDanger !== b.reverseDowngradeDanger) {
      return a.reverseDowngradeDanger ? 1 : -1;
    }
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.targetNas.id.localeCompare(b.targetNas.id);
  });

  return {
    sourceNas,
    sourceCpu,
    input,
    currency,
    sameBrandCandidates: allCandidates.filter((c) => c.isSameBrand),
    crossBrandCandidates: allCandidates.filter((c) => !c.isSameBrand),
    allCandidates,
  };
}
