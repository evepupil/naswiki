"use client";

import type { TcoPlanResult } from "@homenas/nas-core";
import { HardDrive } from "lucide-react";
import { formatFilesystem } from "@/components/catalog/format-helpers";
import { Badge, Card, CardContent, CardHeader, CardTitle, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, type Locale } from "@/lib/i18n";

export interface CapacityTibGaugeProps {
  readonly planA: TcoPlanResult;
  readonly planB: TcoPlanResult;
  readonly locale: Locale;
  readonly className?: string;
}

function formatRaidModeLabel(mode: string): string {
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

interface SingleCapacityRowProps {
  readonly plan: TcoPlanResult;
  readonly planLabel: string;
  readonly locale: Locale;
}

function SingleCapacityRow({ plan, planLabel, locale }: SingleCapacityRowProps) {
  const t = createTranslator(locale);
  const cap = plan.capacity;
  const rawTb = Math.max(cap.rawTotalTb, 0.01);
  const width = 600;
  const height = 22;

  const usableW = cap.valid ? (cap.usableTib / rawTb) * width : 0;
  const fsW = cap.valid ? (cap.filesystemOverheadTib / rawTb) * width : 0;
  const parityAndSysW = cap.valid ? ((cap.parityOverheadTib + cap.systemPartitionOverheadTib) / rawTb) * width : 0;
  const decimalGapW = Math.max(0, width - usableW - fsW - parityAndSysW);

  const ariaLabel = t("tco.capacityAria", {
    plan: `${planLabel} ${plan.nasName}`,
    raw: cap.rawTotalTb.toFixed(1),
    usable: cap.usableTib.toFixed(2),
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge variant="neutral">{planLabel}</Badge>
          <span className="truncate text-sm font-semibold text-foreground">{plan.nasName}</span>
          <span className="spec-mono text-xs text-muted-foreground">
            {formatRaidModeLabel(cap.raidMode)} · {formatFilesystem(cap.filesystemProfile)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!cap.valid && cap.validationError !== null ? (
            <StatusBadge status="danger" label={cap.validationError} />
          ) : (
            <span className="spec-mono text-sm font-bold text-foreground">
              {cap.usableTib.toFixed(2)} TiB{" "}
              <span className="text-xs font-normal text-muted-foreground">({cap.efficiencyPct.toFixed(1)}%)</span>
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${String(width)} ${String(height)}`}
        className="h-5 w-full overflow-hidden rounded-[var(--radius-bar)]"
        role="img"
        aria-label={ariaLabel}
      >
        <rect x={0} y={0} width={width} height={height} fill="var(--secondary)" />
        {usableW > 0 && (
          <g aria-label={t("tco.usableTib", { tib: cap.usableTib.toFixed(2) })}>
            <rect x={0} y={0} width={usableW} height={height} fill="var(--brand)" />
          </g>
        )}
        {fsW > 0 && (
          <g aria-label={t("tco.fsOverhead", { tib: cap.filesystemOverheadTib.toFixed(2) })}>
            <rect x={usableW} y={0} width={fsW} height={height} fill="var(--tco-power)" />
          </g>
        )}
        {parityAndSysW > 0 && (
          <g
            aria-label={t("tco.parityOverhead", {
              tib: (cap.parityOverheadTib + cap.systemPartitionOverheadTib).toFixed(2),
            })}
          >
            <rect x={usableW + fsW} y={0} width={parityAndSysW} height={height} fill="var(--tco-ups)" />
          </g>
        )}
        {decimalGapW > 0 && (
          <g
            aria-label={`${t("tco.rawTb", { tb: cap.rawTotalTb.toFixed(1) })} -> ${t("tco.binaryTib", { tib: cap.rawTotalTib.toFixed(2) })}`}
          >
            <rect
              x={usableW + fsW + parityAndSysW}
              y={0}
              width={decimalGapW}
              height={height}
              fill="var(--border)"
              opacity={0.75}
            />
          </g>
        )}
      </svg>

      <div className="spec-mono flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-[16px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-brand" aria-hidden="true" />
          <strong className="text-foreground">{t("tco.usableTib", { tib: cap.usableTib.toFixed(2) })}</strong>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-tco-power" aria-hidden="true" />
          {t("tco.fsOverhead", { tib: cap.filesystemOverheadTib.toFixed(2) })}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-tco-ups" aria-hidden="true" />
          {t("tco.parityOverhead", { tib: (cap.parityOverheadTib + cap.systemPartitionOverheadTib).toFixed(2) })}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-border" aria-hidden="true" />
          {t("tco.rawTb", { tb: cap.rawTotalTb.toFixed(1) })} →{" "}
          {t("tco.binaryTib", { tib: cap.rawTotalTib.toFixed(2) })}
        </span>
      </div>
    </div>
  );
}

export function CapacityTibGauge({ planA, planB, locale, className }: CapacityTibGaugeProps) {
  const t = createTranslator(locale);

  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-[15px] leading-[22px]">
          <HardDrive className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span>{t("tco.capacityHeading")}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <SingleCapacityRow plan={planA} planLabel={t("tco.planA")} locale={locale} />
        <div className="border-t border-border pt-4">
          <SingleCapacityRow plan={planB} planLabel={t("tco.planB")} locale={locale} />
        </div>
      </CardContent>
    </Card>
  );
}
