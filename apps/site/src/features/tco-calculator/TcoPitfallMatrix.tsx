"use client";

import type { CpuProfile, NasModel } from "@homenas/catalog";
import type { DriveLockEvalResult, TcoPlanResult, TranscodeGradeResult } from "@homenas/nas-core";
import Link from "next/link";
import { formatFilesystem } from "@/components/catalog/format-helpers";
import { ProductTile } from "@/components/catalog/ProductTile";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfidenceBadge,
  SourceCitationPopover,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { formatTranscodeEngineBadge } from "../dynamic-compare/compare-pure";
import { tWithFallback, type LocalizedFallbackMap } from "../shared/t-fallback";
import { resolveM2AuditMessage } from "./tco-summary";
import type { EvaluatedTcoWorkbench } from "./tco-workbench-helpers";

export interface TcoPitfallMatrixProps {
  readonly evaluated: EvaluatedTcoWorkbench;
  readonly locale: Locale;
}

const METRIC_FALLBACKS: LocalizedFallbackMap = {
  en: "Metric",
  de: "Merkmal",
  ja: "比較項目",
  fr: "Critère",
  es: "Criterio",
  zh: "对比项",
};

function formatLanPorts(nas: NasModel): string {
  return nas.lan_ports
    .map((p) => `${String(p.count)}× ${String(p.speed_gbps)}GbE${p.connector === "sfp_plus" ? " SFP+" : ""}`)
    .join(" + ");
}

function formatRaidLabel(mode: string): string {
  switch (mode.toUpperCase()) {
    case "SHR1":
      return "SHR-1";
    case "SHR2":
      return "SHR-2";
    case "RAID1":
      return "RAID 1";
    case "RAID5":
      return "RAID 5";
    case "RAID6":
      return "RAID 6";
    case "RAID10":
      return "RAID 10";
    case "ZFS_RAIDZ1":
    case "RAIDZ1":
      return "ZFS RAIDZ1";
    case "ZFS_RAIDZ2":
    case "RAIDZ2":
      return "ZFS RAIDZ2";
    default:
      return mode.replaceAll("_", " ");
  }
}

function formatExpansionLabel(nas: NasModel, t: ReturnType<typeof createTranslator>): string {
  switch (nas.expansion_port_protocol) {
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
    case "none":
      return t("detail.expansionNone");
  }
}

function renderTranscodeCell(
  res: TranscodeGradeResult | null,
  cpu: CpuProfile | null,
  locale: Locale,
  t: ReturnType<typeof createTranslator>,
) {
  if (res === null) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  const badgeLabel =
    cpu !== null
      ? formatTranscodeEngineBadge(cpu, locale).label
      : !res.hasIgpu
        ? t("status.blocked")
        : `${res.igpuName ?? "iGPU"} (~${String(res.est4kStreams)}× 4K)`;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <StatusBadge status={res.status} striped={res.status === "danger"} label={badgeLabel} />
      <SourceCitationPopover
        sourceUrl={res.sourceUrl}
        verifiedDate={res.verifiedDate}
        confidence={res.confidence}
        confidenceLabel={t(`confidence.${res.confidence}`)}
        note={res.reasons[0] ?? res.jellyfinNote}
        titleLabel={t("confidence.sourcePopoverTitle")}
        verifiedLabel={t("confidence.verifiedDate", { date: res.verifiedDate })}
        openSourceLabel={t("confidence.openSource")}
      />
    </div>
  );
}

function renderDriveLockCell(lock: DriveLockEvalResult, t: ReturnType<typeof createTranslator>) {
  const sataText =
    lock.sata.policy === "open"
      ? `SATA ${t("status.open")}`
      : lock.sata.policy === "warn_only"
        ? `SATA ${t("status.caution")}`
        : `SATA ${t("status.locked")}`;

  const m2Text =
    lock.m2.policy === "open"
      ? `M.2 ${t("status.open")}`
      : lock.m2.policy === "not_applicable"
        ? "No M.2"
        : `M.2 ${t("status.locked")}`;

  const combined =
    lock.sata.policy === "open" && (lock.m2.policy === "open" || lock.m2.policy === "not_applicable")
      ? t("status.open")
      : `${sataText} / ${m2Text}`;

  const policyVersion = lock.sata.versionBadge ?? lock.m2.minOsVersion;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <StatusBadge status={lock.overallStatus} striped={lock.overallStatus === "danger"} label={combined} />
      {policyVersion !== null && (
        <Badge variant="outline" className="spec-mono text-[11px]">
          {policyVersion}
        </Badge>
      )}
      <SourceCitationPopover
        sourceUrl={lock.sourceUrl}
        verifiedDate={lock.verifiedDate}
        confidence={lock.confidence}
        confidenceLabel={t(`confidence.${lock.confidence}`)}
        policyVersion={policyVersion !== null ? t("confidence.policyVersion", { ver: policyVersion }) : null}
        note={`${lock.sata.note} ${lock.m2.note}`}
        titleLabel={t("confidence.sourcePopoverTitle")}
        verifiedLabel={t("confidence.verifiedDate", { date: lock.verifiedDate })}
        openSourceLabel={t("confidence.openSource")}
      />
    </div>
  );
}

function renderCapacityCell(plan: TcoPlanResult) {
  const cap = plan.capacity;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="spec-mono font-semibold text-foreground">{cap.usableTib.toFixed(2)} TiB</span>
      <span className="spec-mono text-xs text-muted-foreground">
        ({cap.rawTotalTb.toFixed(0)} TB {formatRaidLabel(cap.raidMode)} · {formatFilesystem(cap.filesystemProfile)})
      </span>
      <StatusBadge
        status={cap.smrDanger !== null ? "danger" : "safe"}
        striped={cap.smrDanger !== null}
        showIcon={false}
        label={cap.recordingRisk.isSmr ? "SMR" : "CMR"}
      />
    </div>
  );
}

export function TcoPitfallMatrix({ evaluated, locale }: TcoPitfallMatrixProps) {
  const t = createTranslator(locale);
  const {
    comparison: { planA, planB },
    nasA,
    nasB,
    cpuA,
    cpuB,
    transcodeA,
    transcodeB,
    driveLockA,
    driveLockB,
    m2LanesSummaryA,
    m2LanesSummaryB,
    ramLimitSummaryA,
    ramLimitSummaryB,
  } = evaluated;

  const metricLabel = tWithFallback(t, locale, "tco.metricLabel", METRIC_FALLBACKS);
  const m2AuditA = resolveM2AuditMessage(driveLockA.m2SlotAnalysis, locale, t);
  const m2AuditB = resolveM2AuditMessage(driveLockB.m2SlotAnalysis, locale, t);

  return (
    <Card variant="panel">
      <CardHeader className="pb-3">
        <CardTitle className="text-[18px] leading-[24px] font-semibold">{t("tco.pitfallsHeading")}</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Fixed desktop column proportions eliminate the 13px right clipping at 1440px */}
        <Table stickyFirstCol className="min-w-[540px] md:min-w-0 md:table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[24%] px-3 py-2.5 whitespace-normal">{metricLabel}</TableHead>
              <TableHead className="w-[38%] px-3 py-2.5 whitespace-normal">
                <Link
                  href={localeHref(locale, `/nas/${nasA.id}/`)}
                  className="inline-flex max-w-full items-center gap-2 font-semibold text-foreground hover:text-brand hover:underline"
                >
                  <ProductTile
                    image={getNasImage(nasA.id)}
                    alt=""
                    fit="contain"
                    sizes="28px"
                    fallbackKind="nas"
                    className="size-7 shrink-0 rounded-md border border-border/70"
                  />
                  <span className="break-words">
                    {t("tco.planA")} · {nasA.full_name}
                  </span>
                </Link>
              </TableHead>
              <TableHead className="w-[38%] px-3 py-2.5 whitespace-normal">
                <Link
                  href={localeHref(locale, `/nas/${nasB.id}/`)}
                  className="inline-flex max-w-full items-center gap-2 font-semibold text-foreground hover:text-brand hover:underline"
                >
                  <ProductTile
                    image={getNasImage(nasB.id)}
                    alt=""
                    fit="contain"
                    sizes="28px"
                    fallbackKind="nas"
                    className="size-7 shrink-0 rounded-md border border-border/70"
                  />
                  <span className="break-words">
                    {t("tco.planB")} · {nasB.full_name}
                  </span>
                </Link>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="px-3 py-2.5 text-xs font-medium text-foreground">{t("tco.rowTranscode")}</TableCell>
              <TableCell className="px-3 py-2.5">{renderTranscodeCell(transcodeA, cpuA, locale, t)}</TableCell>
              <TableCell className="px-3 py-2.5">{renderTranscodeCell(transcodeB, cpuB, locale, t)}</TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="px-3 py-2.5 text-xs font-medium text-foreground">
                {t("tco.rowSataLock")} / {t("tco.rowM2Lock")}
              </TableCell>
              <TableCell className="px-3 py-2.5">{renderDriveLockCell(driveLockA, t)}</TableCell>
              <TableCell className="px-3 py-2.5">{renderDriveLockCell(driveLockB, t)}</TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="px-3 py-2.5 text-xs font-medium text-foreground">{t("tco.rowM2Lanes")}</TableCell>
              <TableCell className="px-3 py-2.5">
                <div className="flex flex-col gap-1">
                  <StatusBadge
                    status={driveLockA.m2SlotAnalysis.status}
                    showIcon={driveLockA.m2SlotAnalysis.status !== "safe"}
                    label={m2LanesSummaryA}
                    className="w-fit"
                  />
                  {m2AuditA !== null ? (
                    <span className="text-[11px] leading-4 break-words text-caution-fg">{m2AuditA.text}</span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="px-3 py-2.5">
                <div className="flex flex-col gap-1">
                  <StatusBadge
                    status={driveLockB.m2SlotAnalysis.status}
                    showIcon={driveLockB.m2SlotAnalysis.status !== "safe"}
                    label={m2LanesSummaryB}
                    className="w-fit"
                  />
                  {m2AuditB !== null ? (
                    <span className="text-[11px] leading-4 break-words text-caution-fg">{m2AuditB.text}</span>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="px-3 py-2.5 text-xs font-medium text-foreground">{t("tco.rowRamLimit")}</TableCell>
              <TableCell className="px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="spec-mono text-xs font-medium text-foreground">{ramLimitSummaryA}</span>
                  <ConfidenceBadge tier={nasA.ram_confidence} label={t(`confidence.${nasA.ram_confidence}`)} />
                </div>
              </TableCell>
              <TableCell className="px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="spec-mono text-xs font-medium text-foreground">{ramLimitSummaryB}</span>
                  <ConfidenceBadge tier={nasB.ram_confidence} label={t(`confidence.${nasB.ram_confidence}`)} />
                </div>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="px-3 py-2.5 text-xs font-medium text-foreground">{t("tco.rowLan")}</TableCell>
              <TableCell className="spec-mono px-3 py-2.5 text-xs break-words">{formatLanPorts(nasA)}</TableCell>
              <TableCell className="spec-mono px-3 py-2.5 text-xs break-words">{formatLanPorts(nasB)}</TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="px-3 py-2.5 text-xs font-medium text-foreground">
                {t("tco.rowAvgPower")} / {t("tco.rowNoise")}
              </TableCell>
              <TableCell className="spec-mono px-3 py-2.5 text-xs">
                {planA.power.averageWatts.toFixed(1)} W ·{" "}
                {nasA.noise_idle_dba !== null ? `${String(nasA.noise_idle_dba)} dBA` : t("missing.undisclosed")}
              </TableCell>
              <TableCell className="spec-mono px-3 py-2.5 text-xs">
                {planB.power.averageWatts.toFixed(1)} W ·{" "}
                {nasB.noise_idle_dba !== null ? `${String(nasB.noise_idle_dba)} dBA` : t("missing.undisclosed")}
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="px-3 py-2.5 text-xs font-medium text-foreground">{t("tco.rowExpansion")}</TableCell>
              <TableCell className="px-3 py-2.5 text-xs break-words">{formatExpansionLabel(nasA, t)}</TableCell>
              <TableCell className="px-3 py-2.5 text-xs break-words">{formatExpansionLabel(nasB, t)}</TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="px-3 py-2.5 text-xs font-medium text-foreground">
                {t("tco.capacityHeading")}
              </TableCell>
              <TableCell className="px-3 py-2.5">{renderCapacityCell(planA)}</TableCell>
              <TableCell className="px-3 py-2.5">{renderCapacityCell(planB)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
