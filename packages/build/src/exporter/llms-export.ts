import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type {
  CatalogCoreBundle,
  CompatibilityReport,
  CpuProfile,
  NasM2Slot,
  NasModel,
  SiteConfig,
} from "@homenas/catalog";

export interface LlmsExportOptions {
  readonly bundle: CatalogCoreBundle;
  readonly publicDir: string;
  readonly siteConfig?: Pick<SiteConfig, "siteName" | "siteUrl">;
}

export interface LlmsExportResult {
  readonly llmsTxtPath: string;
  readonly llmsFullTxtPath: string;
  readonly modelMarkdownPaths: readonly string[];
}

function formatLanPorts(nas: NasModel): string {
  return nas.lan_ports.map((p) => `${String(p.count)}x ${String(p.speed_gbps)}GbE (${p.connector})`).join(", ");
}

function formatM2SlotLine(slot: NasM2Slot): string {
  const laneText =
    slot.pcie_gen !== null && slot.pcie_lanes !== null
      ? `PCIe Gen${String(slot.pcie_gen)} x${String(slot.pcie_lanes)}`
      : slot.interface_type;
  const clearance = slot.heatsink_clearance_mm !== null ? `, clearance ${String(slot.heatsink_clearance_mm)}mm` : "";
  return `- Slot ${String(slot.slot_index)}: ${laneText} (max ~${String(slot.effective_max_mbps)} MB/s), usage: \`${slot.allowed_usage}\`${clearance}`;
}

function renderSingleNasMarkdown(
  nas: NasModel,
  brandName: string,
  cpu: CpuProfile | undefined,
  slots: readonly NasM2Slot[],
  compatReports: readonly CompatibilityReport[],
  siteUrl: string,
): string {
  const lines: string[] = [
    `# ${nas.full_name}`,
    "",
    `- **Canonical URL**: ${siteUrl}/nas/${nas.id}/`,
    `- **Brand**: ${brandName} (\`${nas.brand_id}\`)`,
    `- **Status / Year**: ${nas.status} (${String(nas.release_year)})`,
    `- **Form Factor / Bays**: ${nas.form_factor} — ${String(nas.bays_35_sata)}x 3.5"/2.5" SATA${nas.bays_25_dedicated > 0 ? ` + ${String(nas.bays_25_dedicated)}x 2.5"` : ""} (max ${String(nas.max_bays_with_expansion)} bays via \`${nas.expansion_port_protocol}\`)`,
    `- **Operating System**: ${nas.os_name} (Third-party OS bootable: ${nas.supports_third_party_os ? "Yes" : "No"})`,
    `- **Verification**: \`${nas.confidence}\` (verified ${nas.verified_date})`,
    "",
    "## CPU & 4K Hardware Transcoding",
  ];

  if (cpu !== undefined) {
    lines.push(
      `- **CPU**: ${cpu.name} (${String(cpu.cores)}C/${String(cpu.threads)}T, ${cpu.architecture})`,
      `- **Integrated GPU**: ${cpu.has_igpu ? `Yes (${cpu.igpu_name ?? "integrated"})` : "No iGPU — cannot hardware-transcode 4K Plex/Jellyfin"}`,
      `- **Estimated 4K HDR Hardware Streams**: ${String(cpu.est_4k_streams)} (tier: \`${cpu.hdr_tone_mapping_tier}\`)`,
      `- **Codecs**: H.264=${String(cpu.codec_h264)}, HEVC 10-bit=${String(cpu.codec_hevc_10bit)}, AV1 Decode=${String(cpu.codec_av1_decode)}, AV1 Encode=${String(cpu.codec_av1_encode)}`,
      `- **Immich AI Acceleration**: \`${cpu.immich_accel}\``,
    );
  } else {
    lines.push(`- **CPU ID**: \`${nas.cpu_id}\``);
  }

  lines.push(
    "",
    "## Drive Lock & Compatibility Policy",
    `- **SATA Drive Lock Policy**: \`${nas.sata_drive_lock_policy}\``,
    `- **M.2 NVMe Lock Policy**: \`${nas.m2_drive_lock_policy}\``,
    `- **Minimum OS Version for Policy**: ${nas.drive_lock_min_os_ver ?? "N/A"}`,
    `- **Community Script Workaround**: ${nas.drive_lock_script_workaround ? `Available (${nas.drive_lock_script_url ?? "community script"})` : "Not required / None"}`,
  );
  if (nas.drive_lock_notes !== null) {
    lines.push(`- **Policy Notes**: ${nas.drive_lock_notes}`);
  }

  lines.push(
    "",
    "## Memory (Official vs Community Unofficial Ceiling)",
    `- **Stock RAM**: ${String(nas.ram_stock_gb)} GB (${nas.ram_type}, ${nas.ram_form_factor})`,
    `- **Physical Slots**: ${String(nas.ram_slots_total)} slot(s) (${String(nas.ram_soldered_gb)} GB soldered onboard)`,
    `- **Official Max RAM**: ${String(nas.ram_official_max_gb)} GB`,
    `- **Community Verified Max RAM**: ${nas.ram_community_max_gb !== null ? `${String(nas.ram_community_max_gb)} GB` : "Same as official / unverified"}`,
    `- **ECC Support**: ${nas.ram_ecc_supported ? "Yes" : "No"} (confidence: \`${nas.ram_confidence}\`)`,
  );
  if (nas.ram_notes !== null) {
    lines.push(`- **RAM Notes**: ${nas.ram_notes}`);
  }

  lines.push("", "## M.2 NVMe Slots (Per-Slot PCIe Lanes)");
  if (slots.length === 0) {
    lines.push("- No onboard M.2 slots.");
  } else {
    const sortedSlots = [...slots].sort((a, b) => a.slot_index - b.slot_index);
    for (const slot of sortedSlots) {
      lines.push(formatM2SlotLine(slot));
    }
  }

  lines.push(
    "",
    "## Networking, Expansion, Power & Acoustics",
    `- **LAN Ports**: ${formatLanPorts(nas)} (max native ${String(nas.max_native_lan_gbps)} GbE)`,
    `- **PCIe Expansion**: \`${nas.pcie_expansion_slot}\`${nas.pcie_expansion_notes !== null ? ` — ${nas.pcie_expansion_notes}` : ""}`,
    `- **Power (Sleep / Idle / Load)**: ${nas.power_sleep_w !== null ? `${String(nas.power_sleep_w)}W` : "N/A"} / ${nas.power_idle_w !== null ? `${String(nas.power_idle_w)}W` : "N/A"} / ${nas.power_load_w !== null ? `${String(nas.power_load_w)}W` : "N/A"} (confidence: \`${nas.power_confidence}\`)`,
    `- **Noise (Idle / Load)**: ${nas.noise_idle_dba !== null ? `${String(nas.noise_idle_dba)} dBA` : "N/A"} / ${nas.noise_load_dba !== null ? `${String(nas.noise_load_dba)} dBA` : "N/A"}`,
  );

  if (compatReports.length > 0) {
    lines.push("", "## Verified Compatibility Notes");
    for (const report of compatReports) {
      lines.push(
        `- **${report.part_label}** (\`${report.part_category}\`): official=\`${report.official_status}\`, community=\`${report.community_status}\`${report.min_os_ver !== null ? ` (${report.min_os_ver})` : ""}${report.notes !== null ? ` — ${report.notes}` : ""}`,
      );
    }
  }

  if (nas.notes !== null) {
    lines.push("", "## Engineering Notes", nas.notes);
  }

  lines.push("", "## Sources");
  for (const src of nas.source_urls) {
    lines.push(`- ${src}`);
  }
  lines.push("");

  return lines.join("\n");
}

/**
 * Generates `llms.txt`, `llms-full.txt`, and per-model Markdown sheets under `apps/site/public/md/nas/<slug>.md`.
 */
export function exportLlmsFiles(options: LlmsExportOptions): LlmsExportResult {
  const publicDir = resolve(options.publicDir);
  const mdNasDir = join(publicDir, "md", "nas");
  const siteName = options.siteConfig?.siteName ?? "HomeNASWiki";
  const siteUrl = (options.siteConfig?.siteUrl ?? "https://homenaswiki.com").replace(/\/+$/, "");

  mkdirSync(publicDir, { recursive: true });
  mkdirSync(mdNasDir, { recursive: true });

  const brandNameById = new Map(options.bundle.brands.map((b) => [b.id, b.name]));
  const cpuById = new Map(options.bundle.cpu_profiles.map((c) => [c.id, c]));
  const slotsByNasId = new Map<string, NasM2Slot[]>();
  for (const slot of options.bundle.nas_m2_slots) {
    const existing = slotsByNasId.get(slot.nas_id) ?? [];
    existing.push(slot);
    slotsByNasId.set(slot.nas_id, existing);
  }
  const compatByNasId = new Map<string, CompatibilityReport[]>();
  for (const report of options.bundle.compatibility_reports) {
    const existing = compatByNasId.get(report.nas_id) ?? [];
    existing.push(report);
    compatByNasId.set(report.nas_id, existing);
  }

  // Write individual model Markdown fact sheets
  const modelMarkdownPaths: string[] = [];
  const sortedModels = [...options.bundle.nas_models].sort((a, b) => a.id.localeCompare(b.id));
  for (const nas of sortedModels) {
    const md = renderSingleNasMarkdown(
      nas,
      brandNameById.get(nas.brand_id) ?? nas.brand_id,
      cpuById.get(nas.cpu_id),
      slotsByNasId.get(nas.id) ?? [],
      compatByNasId.get(nas.id) ?? [],
      siteUrl,
    );
    const outPath = join(mdNasDir, `${nas.id}.md`);
    writeFileSync(outPath, md, "utf8");
    modelMarkdownPaths.push(outPath);
  }

  // Write concise llms.txt index
  const llmsTxtLines: string[] = [
    `# ${siteName}`,
    "",
    "> Engineering-verified Home & SMB NAS encyclopedia covering 4K HDR transcoding, Synology DSM 7.3 drive-lock policies, physical RAM slots & unofficial memory ceilings, asymmetric M.2 PCIe lanes, CMR vs SMR drive safety, and 3-year electricity TCO.",
    "",
    "## Core Interactive Tools (Zero Affiliate Links)",
    `- [NAS Scenario Screener](${siteUrl}/screener/): Filter NAS units by 4K transcoding, drive-lock freedom, unofficial RAM ceilings, noise, and 10GbE.`,
    `- [3-Year NAS TCO Calculator](${siteUrl}/tco-calculator/): True TiB usable capacity, SMR RAID danger blocking, regional electricity rates (US/DE/EU/UK/JP), and UPS runtime.`,
    `- [Synology Migration Workbench](${siteUrl}/migration/): Compare staying on DSM 7.3+ vs migrating to UGREEN, TerraMaster, QNAP, or ASUSTOR with reverse-downgrade detection.`,
    "",
    "## Open Dataset (open-nas-specs — MIT / CC-BY-4.0, Commercial-Free)",
    `- [Dataset Manifest](${siteUrl}/data/manifest.json)`,
    `- [NAS Models JSON](${siteUrl}/data/models.json) & [CSV](${siteUrl}/data/models.csv)`,
    `- [CPU Transcoding Profiles](${siteUrl}/data/cpu-profiles.json)`,
    `- [Per-Slot M.2 PCIe Lanes](${siteUrl}/data/m2-slots.json)`,
    `- [Vendor Drive-Lock Policy Timeline](${siteUrl}/data/drive-lock-history.json)`,
    `- [CMR vs SMR HDD Safety Index](${siteUrl}/data/hdd-cmr-smr.json)`,
    "",
    "## Full Context & Per-Model Markdown Sheets",
    `- [Complete Hardware & Pitfall Fact Dump](${siteUrl}/llms-full.txt)`,
  ];

  for (const nas of sortedModels) {
    llmsTxtLines.push(`- [${nas.full_name}](${siteUrl}/md/nas/${nas.id}.md)`);
  }
  llmsTxtLines.push("");

  const llmsTxtPath = join(publicDir, "llms.txt");
  writeFileSync(llmsTxtPath, llmsTxtLines.join("\n"), "utf8");

  // Write comprehensive llms-full.txt
  const smrDrives = options.bundle.ref_hdds.filter((h) => h.recording_tech === "SMR" || !h.raid_safe);
  const fullLines: string[] = [
    `# ${siteName} — Full Engineering Fact Reference`,
    "",
    `Generated: ${options.bundle.generated_at}`,
    `Coverage: ${String(options.bundle.brands.length)} brands, ${String(sortedModels.length)} NAS models, ${String(options.bundle.cpu_profiles.length)} CPU profiles, ${String(options.bundle.nas_m2_slots.length)} M.2 slot records, ${String(options.bundle.ref_hdds.length)} HDD records.`,
    "",
    "## Six Core Home NAS Hardware Pitfalls",
    "1. **4K HDR Hardware Transcoding Trap (No-iGPU CPUs)**: AMD Ryzen Embedded V1500B / R1600 models (e.g., Synology DS923+, DS925+) lack integrated GPUs (`has_igpu: false`, `est_4k_streams: 0`) and cannot hardware-transcode 4K Plex/Jellyfin streams; Intel QuickSync chips (J4125, N100, i3-N305, Pentium Gold 8505, i5-1235U) handle multi-stream 4K HDR.",
    '2. **Synology DSM 7.3 Drive-Lock Reversal (SATA Open vs M.2 Still Locked)**: Synology\'s 2025 Plus models launched locked on DSM 7.2.2; DSM 7.3 (2025-10-08) reopened third-party 3.5"/2.5" SATA storage pools while keeping M.2 NVMe pools/cache restricted to HCL drives unless unlocked via community scripts (`007revad`).',
    "3. **Physical RAM Slots & Official vs Unofficial RAM Ceilings**: Official spec sheets often understate stable RAM capacity (e.g., Synology DS423+ rated 6GB officially vs 18GB community-verified; DS923+/DS925+ 32GB official vs 64GB ECC community-verified) or omit single-slot constraints (e.g., TerraMaster F4-424 Pro has 1 physical DDR5 SO-DIMM slot).",
    "4. **Asymmetric & Lane-Starved M.2 NVMe Slots**: Multi-slot NAS boards often wire slots unevenly (e.g., UGREEN DXP4800 Plus & DXP6800 Pro Slot 1 is PCIe 4.0 x4 while Slot 2 drops to PCIe 3.0 x2; QNAP TS-464 & TerraMaster F4-424 Pro run PCIe 3.0 x1).",
    "5. **CMR vs SMR Drive Suffix Trap**: Shingled Magnetic Recording (SMR) drives degrade severely during RAID/ZFS rebuilds. Suffix accuracy matters: WD Red `WD20EFAX` / `WD30EFAX` / `WD40EFAX` / `WD60EFAX` (2-6TB) are DM-SMR (`raid_safe: false`), whereas `WD80EFAX` and WD Red Plus `EFPX`/`EFBX`/`EFZX` are CMR.",
    "6. **3-Year Electricity TCO & UPS Startup Surge**: High residential electricity tariffs (e.g., Germany €0.38/kWh, Japan ¥35/kWh) turn 10W-20W idle differences into hundreds of euros over 3 years (26,280 hours); multi-bay spin-up surges must stay within UPS watt limits.",
    "",
    "## Vendor Drive-Lock Policy Timeline",
  ];

  const sortedTimeline = [...options.bundle.policy_timeline].sort((a, b) => a.event_date.localeCompare(b.event_date));
  for (const event of sortedTimeline) {
    fullLines.push(
      `- **${event.event_date}** [${event.brand_id}${event.os_version !== null ? ` / ${event.os_version}` : ""}] (${event.severity}): **${event.title_en}** — ${event.summary_en} (Affected: ${event.affected_models.join(", ")})`,
    );
  }

  fullLines.push(
    "",
    "## SMR Drives Flagged Unsafe for Multi-Drive RAID",
    ...(smrDrives.length === 0
      ? ["- None recorded."]
      : smrDrives.map(
          (hdd) =>
            `- \`${hdd.model_code}\` (${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB): recording_tech=\`${hdd.recording_tech}\`, raid_safe=\`${String(hdd.raid_safe)}\`${hdd.recommended_cmr_replacement_id !== null ? `, recommended CMR replacement: \`${hdd.recommended_cmr_replacement_id}\`` : ""}`,
        )),
    "",
    "## Core NAS Model Summary Matrix",
    "| Model | CPU | iGPU / 4K | SATA Lock | M.2 Lock | RAM Stock / Official / Community (Slots) | Native LAN | Idle / Load W |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
  );

  for (const nas of sortedModels) {
    const cpu = cpuById.get(nas.cpu_id);
    const igpuText = cpu !== undefined ? (cpu.has_igpu ? `Yes (${String(cpu.est_4k_streams)})` : "No (0)") : "Unknown";
    const ramText = `${String(nas.ram_stock_gb)}GB / ${String(nas.ram_official_max_gb)}GB / ${nas.ram_community_max_gb !== null ? `${String(nas.ram_community_max_gb)}GB` : "—"} (${String(nas.ram_slots_total)}s)`;
    const powerText = `${nas.power_idle_w !== null ? `${String(nas.power_idle_w)}W` : "—"} / ${nas.power_load_w !== null ? `${String(nas.power_load_w)}W` : "—"}`;
    const m2Ver = nas.drive_lock_min_os_ver !== null ? ` (${nas.drive_lock_min_os_ver})` : "";
    fullLines.push(
      `| ${nas.full_name} | ${cpu?.name ?? nas.cpu_id} | ${igpuText} | ${nas.sata_drive_lock_policy} | ${nas.m2_drive_lock_policy}${m2Ver} | ${ramText} | ${String(nas.max_native_lan_gbps)}GbE | ${powerText} |`,
    );
  }

  fullLines.push("");
  for (const nas of sortedModels) {
    const slots = slotsByNasId.get(nas.id) ?? [];
    const slotSummary =
      slots.length > 0
        ? slots
            .map(
              (s) =>
                `S${String(s.slot_index)}:${s.pcie_gen !== null && s.pcie_lanes !== null ? `Gen${String(s.pcie_gen)}x${String(s.pcie_lanes)}` : s.interface_type}(${s.allowed_usage})`,
            )
            .join(", ")
        : "none";
    fullLines.push(
      `### ${nas.full_name} (\`${nas.id}\`)`,
      `- Bays: ${String(nas.bays_35_sata)}x 3.5" SATA (max ${String(nas.max_bays_with_expansion)}, expansion: \`${nas.expansion_port_protocol}\`) | M.2: ${slotSummary}`,
      `- Markdown Sheet: ${siteUrl}/md/nas/${nas.id}.md`,
      ...(nas.notes !== null ? [`- Notes: ${nas.notes}`] : []),
      "",
    );
  }

  const llmsFullTxtPath = join(publicDir, "llms-full.txt");
  writeFileSync(llmsFullTxtPath, fullLines.join("\n"), "utf8");

  return {
    llmsTxtPath,
    llmsFullTxtPath,
    modelMarkdownPaths,
  };
}
