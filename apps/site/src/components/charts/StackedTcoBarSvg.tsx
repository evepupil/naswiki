"use client";

import { formatCurrency } from "@homenas/catalog";
import type { TcoComparisonResult, TcoPlanResult } from "@homenas/nas-core";
import { Award } from "lucide-react";
import { ProductTile } from "@/components/catalog/ProductTile";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, getLocaleMeta, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";

export interface StackedTcoBarSvgProps {
  readonly comparison: TcoComparisonResult;
  readonly locale: Locale;
  readonly className?: string;
}

interface TcoSegmentDef {
  readonly key: "chassis" | "hdds" | "ram" | "nvme" | "ups" | "power3yr";
  readonly i18nKey: string;
  readonly cssVar: string;
  readonly amount: number;
  readonly pct: number;
}

function buildSegments(plan: TcoPlanResult): readonly TcoSegmentDef[] {
  const total = Math.max(plan.costs.total3yrTco, 0.01);
  const items: readonly Omit<TcoSegmentDef, "pct">[] = [
    { key: "chassis", i18nKey: "tco.legendChassis", cssVar: "var(--tco-chassis)", amount: plan.costs.chassis },
    { key: "hdds", i18nKey: "tco.legendHdds", cssVar: "var(--tco-hdds)", amount: plan.costs.hdds },
    { key: "ram", i18nKey: "tco.legendRam", cssVar: "var(--tco-ram)", amount: plan.costs.ram },
    { key: "nvme", i18nKey: "tco.legendNvme", cssVar: "var(--tco-nvme)", amount: plan.costs.nvme },
    { key: "ups", i18nKey: "tco.legendUps", cssVar: "var(--tco-ups)", amount: plan.costs.ups },
    { key: "power3yr", i18nKey: "tco.legendPower", cssVar: "var(--tco-power)", amount: plan.costs.power3yr },
  ];

  return items.map((item) => ({
    ...item,
    pct: total > 0 ? Math.round((item.amount / total) * 1000) / 10 : 0,
  }));
}

interface PlanBarRowProps {
  readonly plan: TcoPlanResult;
  readonly planLabel: string;
  readonly maxTotal: number;
  readonly savingsDelta: number;
  readonly isWinner: boolean;
  readonly locale: Locale;
  readonly bcp47: string;
}

function PlanBarRow({ plan, planLabel, maxTotal, savingsDelta, isWinner, locale, bcp47 }: PlanBarRowProps) {
  const t = createTranslator(locale);
  const segments = buildSegments(plan);
  const visibleSegments = segments.filter((s) => s.amount > 0);
  const totalWidth = 1000;
  const barHeight = 36;
  const gap = 2;

  const scaleRatio = maxTotal > 0 ? Math.min(1, plan.costs.total3yrTco / maxTotal) : 0;
  const planBarWidth = Math.max(visibleSegments.length > 0 ? 48 : 0, scaleRatio * totalWidth);
  const totalGap = Math.max(0, visibleSegments.length - 1) * gap;
  const drawableWidth = Math.max(0, planBarWidth - totalGap);

  const fmtWhole = (val: number): string =>
    formatCurrency(val, plan.currency, {
      locale: bcp47,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    });

  const fmtExact = (val: number): string =>
    formatCurrency(val, plan.currency, {
      locale: bcp47,
      maximumFractionDigits: plan.currency === "JPY" ? 0 : 1,
      minimumFractionDigits: plan.currency === "JPY" ? 0 : 1,
    });

  const powerPct =
    plan.costs.total3yrTco > 0 ? Math.round((plan.costs.power3yr / plan.costs.total3yrTco) * 1000) / 10 : 0;
  const ariaSummary = t("tco.stackedAria", {
    plan: `${planLabel} ${plan.nasName}`,
    total: fmtWhole(plan.costs.total3yrTco),
    power: fmtWhole(plan.costs.power3yr),
    pct: String(powerPct),
  });

  const laidOut: {
    readonly segment: TcoSegmentDef;
    readonly x: number;
    readonly width: number;
    readonly label: string;
  }[] = [];

  let cursorX = 0;
  for (const segment of visibleSegments) {
    const segShare = plan.costs.total3yrTco > 0 ? segment.amount / plan.costs.total3yrTco : 0;
    const segW = Math.max(4, segShare * drawableWidth);
    laidOut.push({
      segment,
      x: cursorX,
      width: segW,
      label: t(segment.i18nKey),
    });
    cursorX += segW + gap;
  }

  const barEndX = Math.max(0, cursorX - gap);
  const trailingSpace = totalWidth - barEndX;
  const showSavingsCallout = isWinner && savingsDelta > 0 && trailingSpace >= 72;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <ProductTile
            image={getNasImage(plan.nasId)}
            alt={plan.nasName}
            fit="contain"
            sizes="36px"
            fallbackKind="nas"
            className="size-9 shrink-0 rounded-lg border border-border/80"
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isWinner ? "safe" : "neutral"} className="shrink-0">
                {planLabel}
              </Badge>
              <span className="truncate text-[15px] leading-[22px] font-semibold text-foreground">{plan.nasName}</span>
            </div>
            <span className="spec-mono text-xs text-muted-foreground">
              {plan.capacity.driveCount}× {plan.hddModelCode} · {plan.capacity.usableTib.toFixed(1)} TiB ·{" "}
              {plan.power.averageWatts.toFixed(1)}W
            </span>
          </div>
        </div>

        <div className="flex items-baseline gap-3 text-right">
          <span className="spec-mono text-[24px] leading-[28px] font-bold tracking-tight text-foreground sm:text-[28px] sm:leading-[34px]">
            {fmtWhole(plan.costs.total3yrTco)}
          </span>
          <span className="spec-mono text-xs font-medium text-muted-foreground">
            {plan.costs.costPerUsableTib3yr !== null ? `${fmtExact(plan.costs.costPerUsableTib3yr)} / TiB` : "—"}
          </span>
        </div>
      </div>

      {/* Left-aligned proportional stacked bar — zero empty gray background track */}
      <svg
        viewBox={`0 0 ${String(totalWidth)} ${String(barHeight)}`}
        className="h-9 w-full overflow-visible"
        role="img"
        aria-label={ariaSummary}
      >
        {laidOut.map(({ segment, x, width, label }) => {
          const moneyText = fmtWhole(segment.amount);
          const fullInline = `${label}: ${moneyText}`;
          const showFull = width >= 145;
          const showAmountOnly = !showFull && width >= 72;
          return (
            <g key={segment.key} aria-label={`${label}: ${moneyText} (${String(segment.pct)}%)`}>
              <rect x={x} y={0} width={width} height={barHeight} rx={3} fill={segment.cssVar} />
              {(showFull || showAmountOnly) && (
                <text
                  x={x + width / 2}
                  y={barHeight / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--primary-foreground)"
                  fontSize={12}
                  fontWeight={600}
                  className="spec-mono pointer-events-none select-none"
                >
                  {showFull ? fullInline : moneyText}
                </text>
              )}
            </g>
          );
        })}

        {showSavingsCallout && (
          <text
            x={barEndX + 10}
            y={barHeight / 2 + 1}
            textAnchor="start"
            dominantBaseline="central"
            fill="var(--safe-fg)"
            fontSize={12}
            fontWeight={700}
            className="spec-mono pointer-events-none select-none"
          >
            −{fmtWhole(savingsDelta)}
          </text>
        )}
      </svg>
    </div>
  );
}

export function StackedTcoBarSvg({ comparison, locale, className }: StackedTcoBarSvgProps) {
  const t = createTranslator(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;
  const { planA, planB } = comparison;
  const maxTotal = Math.max(planA.costs.total3yrTco, planB.costs.total3yrTco, 1);

  const fmtMoney = (val: number): string =>
    formatCurrency(val, comparison.currency, {
      locale: bcp47,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    });

  const winnerName =
    comparison.winnerByTotalTco === "A" ? planA.nasName : comparison.winnerByTotalTco === "B" ? planB.nasName : "";
  const powerDeltaText = fmtMoney(comparison.powerSavingsAmount);
  const savingsText = fmtMoney(comparison.totalSavingsAmount);

  const segmentsA = buildSegments(planA);
  const segmentsB = buildSegments(planB);

  return (
    <Card variant="panel" className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-[18px] leading-[24px] font-semibold">{t("tco.stackedHeading")}</CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              {t("tco.threeYearKwh", { kwh: planA.power.threeYearKwh.toFixed(0) })} ({t("tco.planA")}) ·{" "}
              {t("tco.threeYearKwh", { kwh: planB.power.threeYearKwh.toFixed(0) })} ({t("tco.planB")})
            </CardDescription>
          </div>

          {comparison.winnerByTotalTco === "tie" ? (
            <Badge variant="neutral" className="gap-1.5 px-3 py-1">
              <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t("tco.tieBanner")}</span>
            </Badge>
          ) : (
            <StatusBadge
              status="safe"
              className="px-3 py-1 text-xs font-semibold"
              label={t("tco.winnerBanner", {
                winner: winnerName,
                amount: savingsText,
                powerDelta: powerDeltaText,
              })}
            />
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <PlanBarRow
          plan={planA}
          planLabel={t("tco.planA")}
          maxTotal={maxTotal}
          savingsDelta={comparison.winnerByTotalTco === "A" ? comparison.totalSavingsAmount : 0}
          isWinner={comparison.winnerByTotalTco === "A"}
          locale={locale}
          bcp47={bcp47}
        />

        <PlanBarRow
          plan={planB}
          planLabel={t("tco.planB")}
          maxTotal={maxTotal}
          savingsDelta={comparison.winnerByTotalTco === "B" ? comparison.totalSavingsAmount : 0}
          isWinner={comparison.winnerByTotalTco === "B"}
          locale={locale}
          bcp47={bcp47}
        />

        {/* 6-segment breakdown legend with exact amounts and percentage shares */}
        <div className="grid grid-cols-2 gap-2 border-t border-border pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {segmentsA.map((segA, idx) => {
            const segB = segmentsB[idx];
            const label = t(segA.i18nKey);
            const isPower = segA.key === "power3yr";
            return (
              <div
                key={segA.key}
                className={cn(
                  "flex flex-col gap-1 rounded-[var(--radius-md)] border border-border bg-background/60 p-2",
                  isPower && "border-caution-accent/50 bg-caution-bg/30",
                )}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: segA.cssVar }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </div>
                <div className="spec-mono flex items-center justify-between text-[11px] leading-[14px] text-muted-foreground">
                  <span>A</span>
                  <span className="font-semibold text-foreground">
                    {fmtMoney(segA.amount)} <span className="font-normal text-muted-foreground">({segA.pct}%)</span>
                  </span>
                </div>
                <div className="spec-mono flex items-center justify-between text-[11px] leading-[14px] text-muted-foreground">
                  <span>B</span>
                  <span className="font-semibold text-foreground">
                    {fmtMoney(segB?.amount ?? 0)}{" "}
                    <span className="font-normal text-muted-foreground">({segB?.pct ?? 0}%)</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
