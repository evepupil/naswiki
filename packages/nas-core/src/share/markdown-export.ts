import { formatCurrency, type CurrencyCode } from "@homenas/catalog";
import type { TrafficLightStatus } from "../common.js";
import type { MigrationAnalysisResult } from "../migration/synology-migrator.js";
import type { ScreenerResult } from "../screener/screener-engine.js";
import type { TcoComparisonResult } from "../tco/power-tco.js";

export interface MarkdownExportOptions {
  readonly shareUrl?: string;
  readonly locale?: string;
  readonly includeChecklist?: boolean;
}

const AFFILIATE_URL_PATTERNS: readonly RegExp[] = [
  /[?&](?:tag|ref|utm_source|awc|aff_id|cjdata)=/i,
  /awin1\.com|anrdoezrs\.net|kqzyfj\.com|tkqlhce\.com|goaffpro\.com|rakuten\.co\.jp/i,
];

/**
 * Checks whether a Markdown string contains any affiliate query parameter or network domain.
 */
export function containsAffiliateUrl(markdown: string): boolean {
  return AFFILIATE_URL_PATTERNS.some((pattern) => pattern.test(markdown));
}

function sanitizeCleanShareUrl(rawUrl?: string): string | null {
  if (rawUrl === undefined || rawUrl.trim().length === 0) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    for (const key of ["tag", "ref", "utm_source", "utm_medium", "utm_campaign", "awc", "aff_id"]) {
      parsed.searchParams.delete(key);
    }
    const cleaned = parsed.toString();
    return containsAffiliateUrl(cleaned) ? null : cleaned;
  } catch {
    return null;
  }
}

function escapeCell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

function statusBadge(status: TrafficLightStatus): string {
  switch (status) {
    case "safe":
      return "PASS";
    case "caution":
      return "CAUTION";
    case "danger":
      return "FAIL";
  }
}

function fmtMoney(amount: number, currency: CurrencyCode, locale?: string): string {
  return formatCurrency(amount, currency, locale !== undefined ? { locale } : undefined);
}

/**
 * Exports Screener results as a clean, affiliate-free Reddit/Markdown comparison matrix
 * including recommended models and the "Why Not Recommended" exclusion breakdown.
 */
export function exportScreenerMarkdown(result: ScreenerResult, options: MarkdownExportOptions = {}): string {
  const lines: string[] = [
    "### HomeNASWiki Screener Matrix",
    "",
    `- **Constraints**: ${String(result.constraints.required4kStreams)}x 4K streams | Drive freedom: \`${result.constraints.driveFreedom}\` | Min LAN: \`${result.constraints.minNetwork}\` | Noise: \`${result.constraints.noisePreset ?? "unlimited"}\``,
    "",
    "| Model | CPU | 4K Transcode | SATA / M.2 Lock | RAM (Official / Community · Slots) | LAN | Idle dBA | MSRP |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  if (result.recommended.length === 0) {
    lines.push("| _No models passed without red flags_ | - | - | - | - | - | - | - |");
  } else {
    for (const item of result.recommended) {
      const ramText = `${String(item.nas.ram_official_max_gb)}GB / ${String(item.nas.ram_community_max_gb ?? item.nas.ram_official_max_gb)}GB (${String(item.nas.ram_slots_total)} slot)`;
      const noiseText = item.nas.noise_idle_dba !== null ? `${String(item.nas.noise_idle_dba)} dBA` : "N/A";
      const priceText =
        item.priceInBudgetCurrency > 0
          ? fmtMoney(item.priceInBudgetCurrency, item.budgetCurrency, options.locale)
          : "N/A";
      lines.push(
        `| ${escapeCell(item.nas.full_name)} | ${escapeCell(item.cpu.name)} | ${statusBadge(item.cells.transcode.status)} (${escapeCell(item.cells.transcode.summary)}) | ${statusBadge(item.cells.drive_lock.status)} (${escapeCell(item.cells.drive_lock.summary)}) | ${escapeCell(ramText)} | ${escapeCell(item.cells.network.summary)} | ${escapeCell(noiseText)} | ${escapeCell(priceText)} |`,
      );
    }
  }

  if (result.excludedModels.length > 0) {
    lines.push("", "#### Why Popular Models Were Excluded", "");
    for (const excluded of result.excludedModels) {
      const reasons = excluded.redFlags.map((rf) => `${rf.dimension}: ${rf.summary}`).join("; ");
      lines.push(`- **${escapeCell(excluded.nas.full_name)}**: ${escapeCell(reasons)}`);
    }
  }

  const cleanUrl = sanitizeCleanShareUrl(options.shareUrl);
  if (cleanUrl !== null) {
    lines.push("", `Interactive config (affiliate-free): ${cleanUrl}`);
  }

  return lines.join("\n");
}

/**
 * Exports a side-by-side 3-year TCO & TiB comparison as a clean Reddit/Markdown table
 * with zero affiliate links.
 */
export function exportTcoMarkdown(comparison: TcoComparisonResult, options: MarkdownExportOptions = {}): string {
  const { planA, planB, currency } = comparison;
  const fmt = (amount: number): string => fmtMoney(amount, currency, options.locale);

  const lines: string[] = [
    `### 3-Year NAS TCO Comparison (${comparison.planA.region} · ${currency})`,
    "",
    `| Metric | ${escapeCell(planA.label)} | ${escapeCell(planB.label)} |`,
    "| :--- | ---: | ---: |",
    `| HDD Array | ${String(planA.capacity.driveCount)}x ${escapeCell(planA.hddModelCode)} (${planA.capacity.raidMode} / ${planA.capacity.filesystemProfile}) | ${String(planB.capacity.driveCount)}x ${escapeCell(planB.hddModelCode)} (${planB.capacity.raidMode} / ${planB.capacity.filesystemProfile}) |`,
    `| Usable Space (Binary TiB) | ${String(planA.capacity.usableTib)} TiB | ${String(planB.capacity.usableTib)} TiB |`,
    `| Avg Power / 3-Yr kWh | ${String(planA.power.averageWatts)} W (${String(planA.power.threeYearKwh)} kWh) | ${String(planB.power.averageWatts)} W (${String(planB.power.threeYearKwh)} kWh) |`,
    `| Chassis | ${fmt(planA.costs.chassis)} | ${fmt(planB.costs.chassis)} |`,
    `| Hard Drives | ${fmt(planA.costs.hdds)} | ${fmt(planB.costs.hdds)} |`,
    `| RAM Upgrade | ${fmt(planA.costs.ram)} | ${fmt(planB.costs.ram)} |`,
    `| NVMe SSDs | ${fmt(planA.costs.nvme)} | ${fmt(planB.costs.nvme)} |`,
    `| UPS | ${fmt(planA.costs.ups)} | ${fmt(planB.costs.ups)} |`,
    `| 3-Year Electricity | ${fmt(planA.costs.power3yr)} | ${fmt(planB.costs.power3yr)} |`,
    `| **Total 3-Year TCO** | **${fmt(planA.costs.total3yrTco)}** | **${fmt(planB.costs.total3yrTco)}** |`,
    `| **Cost / Usable TiB (3 Yr)** | ${planA.costs.costPerUsableTib3yr !== null ? fmt(planA.costs.costPerUsableTib3yr) : "N/A"} | ${planB.costs.costPerUsableTib3yr !== null ? fmt(planB.costs.costPerUsableTib3yr) : "N/A"} |`,
  ];

  if (planA.upsRuntime !== null || planB.upsRuntime !== null) {
    const upsA =
      planA.upsRuntime !== null
        ? `${statusBadge(planA.upsRuntime.overallStatus)} (${String(planA.upsRuntime.estimatedRuntimeMinutes)} min · ${String(planA.upsRuntime.loadPct)}% peak)`
        : "None";
    const upsB =
      planB.upsRuntime !== null
        ? `${statusBadge(planB.upsRuntime.overallStatus)} (${String(planB.upsRuntime.estimatedRuntimeMinutes)} min · ${String(planB.upsRuntime.loadPct)}% peak)`
        : "None";
    lines.push(`| UPS Runtime & Peak Load | ${upsA} | ${upsB} |`);
  }

  lines.push("", `**Summary**: ${escapeCell(comparison.summary)}`);

  for (const plan of [planA, planB]) {
    if (plan.capacity.smrDanger !== null) {
      lines.push(
        "",
        `> **SMR RAID WARNING (${escapeCell(plan.label)})**: ${escapeCell(plan.capacity.smrDanger.reason)}`,
      );
    }
  }

  const cleanUrl = sanitizeCleanShareUrl(options.shareUrl);
  if (cleanUrl !== null) {
    lines.push("", `Interactive calculation (affiliate-free): ${cleanUrl}`);
  }

  return lines.join("\n");
}

/**
 * Exports Synology migration scorecard and checkable step-by-step migration list
 * in clean Reddit/GitHub Markdown with zero affiliate links.
 */
export function exportMigrationMarkdown(
  analysis: MigrationAnalysisResult,
  selectedCandidateIds?: readonly string[],
  options: MarkdownExportOptions = {},
): string {
  const candidates =
    selectedCandidateIds !== undefined && selectedCandidateIds.length > 0
      ? analysis.allCandidates.filter((c) => selectedCandidateIds.includes(c.targetNas.id))
      : analysis.allCandidates;

  const lines: string[] = [
    `### Migration Scorecard: From ${escapeCell(analysis.sourceNas.full_name)}`,
    "",
    `- **Baseline**: ${escapeCell(analysis.sourceCpu.name)} (iGPU: ${analysis.sourceCpu.has_igpu ? "Yes" : "No"}) | Data: ${String(analysis.input.existingDataTb)} TB | Spare backup drives: ${analysis.input.hasSpareBackupDrives ? "Yes" : "No"}`,
    "",
    "| Target NAS | Path | Status | Reverse Downgrades | RAM (Official / Community · Slots) | Staging Backup | Total Est. Cost |",
    "| :--- | :--- | :--- | :--- | :--- | ---: | ---: |",
  ];

  for (const card of candidates) {
    const pathLabel = card.isSameBrand ? "In-place swap" : "Cold backup + rebuild";
    const downgradeLabel =
      card.reverseDowngrades.length === 0
        ? "None"
        : card.reverseDowngrades.map((d) => `${d.severity.toUpperCase()}: ${d.code}`).join(", ");
    const ram = card.ramComparison.target;
    const ramLabel = `${String(ram.officialMaxGb)}GB / ${String(ram.communityMaxGb ?? ram.officialMaxGb)}GB (${String(ram.slotsTotal)} slot)`;
    lines.push(
      `| ${escapeCell(card.targetNas.full_name)} | ${pathLabel} | ${statusBadge(card.overallStatus)} | ${escapeCell(downgradeLabel)} | ${escapeCell(ramLabel)} | ${fmtMoney(card.migrationCost.stagingBackupCost, analysis.currency, options.locale)} | ${fmtMoney(card.migrationCost.estimatedTotalMigrationCost, analysis.currency, options.locale)} |`,
    );
  }

  const primaryCandidate = candidates[0];
  if ((options.includeChecklist ?? true) && primaryCandidate !== undefined) {
    lines.push("", `#### Migration Checklist (${escapeCell(primaryCandidate.targetNas.full_name)})`, "");
    for (const step of primaryCandidate.checklist) {
      lines.push(`- [ ] **${escapeCell(step.title)}** — ${escapeCell(step.detail)}`);
    }
  }

  const cleanUrl = sanitizeCleanShareUrl(options.shareUrl);
  if (cleanUrl !== null) {
    lines.push("", `Interactive scorecard (affiliate-free): ${cleanUrl}`);
  }

  return lines.join("\n");
}
