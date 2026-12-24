"use client";

import type { TcoPlanResult, TrafficLightStatus } from "@homenas/nas-core";
import { BatteryCharging, ShieldAlert } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, type Locale } from "@/lib/i18n";

export interface UpsRuntimeMeterProps {
  readonly planA: TcoPlanResult;
  readonly planB: TcoPlanResult;
  readonly locale: Locale;
  readonly className?: string;
}

function accentVarForStatus(status: TrafficLightStatus): string {
  switch (status) {
    case "safe":
      return "var(--safe-accent)";
    case "caution":
      return "var(--caution-accent)";
    case "danger":
      return "var(--danger-accent)";
  }
}

/**
 * Formats verbose nas-core `upsLabel` (e.g. `850VA Pure Sine (4 Bay) (CyberPower CP850PFCLCD)`)
 * into a concise non-truncating heading (`850VA · CyberPower CP850PFCLCD`).
 */
function formatCompactUpsTitle(rawLabel: string): string {
  const vaMatch = /^(\d+VA)\b/.exec(rawLabel);
  const modelMatch = /\(([^()]+)\)\s*$/.exec(rawLabel);
  if (vaMatch?.[1] !== undefined && modelMatch?.[1] !== undefined) {
    return `${vaMatch[1]} · ${modelMatch[1]}`;
  }
  return rawLabel;
}

interface SingleUpsMeterProps {
  readonly plan: TcoPlanResult;
  readonly planLabel: string;
  readonly locale: Locale;
}

function SingleUpsMeter({ plan, planLabel, locale }: SingleUpsMeterProps) {
  const t = createTranslator(locale);
  const ups = plan.upsRuntime;

  if (ups === null) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="neutral">{planLabel}</Badge>
            <span className="text-sm font-semibold text-foreground">{plan.nasName}</span>
          </div>
          <StatusBadge status="caution" label={t("tco.upsNone")} />
        </div>
        <p className="text-xs leading-4 text-muted-foreground">{t("tco.upsNoneNote")}</p>
      </div>
    );
  }

  const loadCapPct = Math.min(120, Math.max(0, ups.loadPct));
  const loadBarFillPct = (loadCapPct / 120) * 100;
  const runtimeCappedMin = Math.min(30, Math.max(0, ups.estimatedRuntimeMinutes));
  const runtimeBarFillPct = (runtimeCappedMin / 30) * 100;

  const statusNote =
    ups.overallStatus === "safe"
      ? t("tco.upsSafeNote")
      : ups.overallStatus === "caution"
        ? t("tco.upsCautionNote")
        : t("tco.upsDangerNote");

  const statusLabel =
    ups.overallStatus === "safe"
      ? t("status.safe")
      : ups.overallStatus === "caution"
        ? t("status.caution")
        : t("status.danger");

  const compactUpsTitle = formatCompactUpsTitle(ups.upsLabel);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant="neutral">{planLabel}</Badge>
          <span className="truncate text-sm font-semibold text-foreground" title={ups.upsLabel}>
            {compactUpsTitle}
          </span>
        </div>
        <StatusBadge
          status={ups.overallStatus}
          striped={ups.overallStatus === "danger"}
          label={`${ups.estimatedRuntimeMinutes.toFixed(1)} min · ${statusLabel}`}
        />
      </div>

      {/* Startup Peak Load Meter (0% -> 120%, thresholds at 80% & 100%) */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            {t("tco.upsPeakLoad", { watts: ups.peakStartupLoadW.toFixed(0), pct: ups.loadPct.toFixed(1) })}
          </span>
          <span className="spec-mono text-[11px] text-muted-foreground">
            {t("tco.upsRunningLoad", { watts: ups.runningLoadW.toFixed(0) })} / {ups.upsWattRating}W
          </span>
        </div>
        <svg
          viewBox="0 0 300 12"
          className="h-3 w-full overflow-hidden rounded-[var(--radius-bar)]"
          role="img"
          aria-label={t("tco.upsPeakLoad", { watts: ups.peakStartupLoadW.toFixed(0), pct: ups.loadPct.toFixed(1) })}
        >
          <rect x={0} y={0} width={300} height={12} fill="var(--secondary)" />
          <rect
            x={0}
            y={0}
            width={(loadBarFillPct / 100) * 300}
            height={12}
            fill={accentVarForStatus(ups.loadStatus)}
          />
          {/* 80% caution threshold tick (80/120 = 200) */}
          <line x1={200} y1={0} x2={200} y2={12} stroke="var(--foreground)" strokeWidth={1.5} strokeDasharray="2 2" />
          {/* 100% danger threshold tick (100/120 = 250) */}
          <line x1={250} y1={0} x2={250} y2={12} stroke="var(--danger-accent)" strokeWidth={1.5} />
        </svg>
      </div>

      {/* Safe Shutdown Runtime Meter (0 -> 30+ min, thresholds at 8m & 15m) */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            {t("tco.upsRuntime", { minutes: ups.estimatedRuntimeMinutes.toFixed(1) })}
          </span>
          <span className="spec-mono text-[11px] text-muted-foreground">≥15m {t("status.safe")}</span>
        </div>
        <svg
          viewBox="0 0 300 12"
          className="h-3 w-full overflow-hidden rounded-[var(--radius-bar)]"
          role="img"
          aria-label={t("tco.upsRuntime", { minutes: ups.estimatedRuntimeMinutes.toFixed(1) })}
        >
          <rect x={0} y={0} width={300} height={12} fill="var(--secondary)" />
          <rect
            x={0}
            y={0}
            width={(runtimeBarFillPct / 100) * 300}
            height={12}
            fill={accentVarForStatus(ups.runtimeStatus)}
          />
          {/* 8m danger tick (8/30 = 80) */}
          <line x1={80} y1={0} x2={80} y2={12} stroke="var(--danger-accent)" strokeWidth={1.5} />
          {/* 15m safe tick (15/30 = 150) */}
          <line x1={150} y1={0} x2={150} y2={12} stroke="var(--safe-accent)" strokeWidth={1.5} strokeDasharray="2 2" />
        </svg>
      </div>

      <p className="text-xs leading-4 text-muted-foreground">{statusNote}</p>

      {ups.warnings.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-border bg-background/70 px-3 py-2 text-[11px] leading-4 text-muted-foreground">
          {ups.warnings.map((warning) => (
            <li key={warning} className="flex items-start gap-1.5">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-caution-fg" aria-hidden="true" />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function UpsRuntimeMeter({ planA, planB, locale, className }: UpsRuntimeMeterProps) {
  const t = createTranslator(locale);

  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-[15px] leading-[22px]">
          <BatteryCharging className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span>{t("tco.upsHeading")}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <SingleUpsMeter plan={planA} planLabel={t("tco.planA")} locale={locale} />
        <div className="border-t border-border pt-4">
          <SingleUpsMeter plan={planB} planLabel={t("tco.planB")} locale={locale} />
        </div>
      </CardContent>
    </Card>
  );
}
