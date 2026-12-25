"use client";

import { formatCurrency } from "@homenas/catalog";
import type { TcoComparisonResult, TcoPlanResult } from "@homenas/nas-core";
import { Award, CheckCircle2, ShieldAlert } from "lucide-react";
import { ProductTile } from "@/components/catalog/ProductTile";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, getLocaleMeta, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { resolveTcoHeadlineVerdict } from "./tco-summary";

export interface TcoStackedBarCardProps {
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
  readonly isSafeWinner: boolean;
  readonly hasSmrRisk: boolean;
  readonly locale: Locale;
  readonly bcp47: string;
}

function PlanBarRow({
  plan,
  planLabel,
  maxTotal,
  savingsDelta,
  isSafeWinner,
  hasSmrRisk,
  locale,
  bcp47,
}: PlanBarRowProps) {
  const t = createTranslator(locale);
  const segments = buildSegments(plan);
  const visibleSegments = segments.filter((s) => s.amount > 0);
  const scalePct = maxTotal > 0 ? Math.min(100, (plan.costs.total3yrTco / maxTotal) * 100) : 0;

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

  const showSavingsCallout = isSafeWinner && savingsDelta > 0 && scalePct <= 88;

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
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={hasSmrRisk ? "danger" : isSafeWinner ? "safe" : "neutral"} className="shrink-0">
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
          <span className="spec-mono text-[22px] leading-[28px] font-bold tracking-tight text-foreground sm:text-[26px] sm:leading-[32px]">
            {fmtWhole(plan.costs.total3yrTco)}
          </span>
          <span className="spec-mono text-xs font-medium text-muted-foreground">
            {plan.costs.costPerUsableTib3yr !== null ? `${fmtExact(plan.costs.costPerUsableTib3yr)} / TiB` : "—"}
          </span>
        </div>
      </div>

      {/* Responsive CSS proportional bar: crisp >=11px inline text on 390px mobile, hidden on narrow slices (<18%), zero empty gray trailing track */}
      <div className="flex w-full items-center gap-2" role="img" aria-label={ariaSummary}>
        <div className="flex h-9 min-w-[32px] items-stretch gap-[2px]" style={{ width: `${String(scalePct)}%` }}>
          {visibleSegments.map((segment) => {
            const shareOfPlanPct = plan.costs.total3yrTco > 0 ? (segment.amount / plan.costs.total3yrTco) * 100 : 0;
            const shareOfMaxPct = maxTotal > 0 ? (segment.amount / maxTotal) * 100 : 0;
            const moneyText = fmtWhole(segment.amount);
            const label = t(segment.i18nKey);
            const showFullOnDesktop = shareOfMaxPct >= 28;
            const showAmount = shareOfMaxPct >= 18;

            return (
              <div
                key={segment.key}
                title={`${label}: ${moneyText} (${String(segment.pct)}%)`}
                className="flex items-center justify-center overflow-hidden rounded-[4px] px-1 text-primary-foreground"
                style={{
                  width: `${String(shareOfPlanPct)}%`,
                  minWidth: "4px",
                  backgroundColor: segment.cssVar,
                }}
              >
                {showAmount ? (
                  <span className="spec-mono truncate text-[11px] leading-none font-semibold select-none sm:text-xs">
                    {showFullOnDesktop ? (
                      <>
                        <span className="hidden sm:inline">{`${label}: ${moneyText}`}</span>
                        <span className="sm:hidden">{moneyText}</span>
                      </>
                    ) : (
                      moneyText
                    )}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        {showSavingsCallout ? (
          <span className="spec-mono shrink-0 text-xs font-bold whitespace-nowrap text-safe-fg">
            −{fmtWhole(savingsDelta)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function TcoStackedBarCard({ comparison, locale, className }: TcoStackedBarCardProps) {
  const t = createTranslator(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;
  const { planA, planB } = comparison;
  const maxTotal = Math.max(planA.costs.total3yrTco, planB.costs.total3yrTco, 1);

  const verdict = resolveTcoHeadlineVerdict(comparison, locale, t);

  const fmtMoney = (val: number): string =>
    formatCurrency(val, comparison.currency, {
      locale: bcp47,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    });

  const segmentsA = buildSegments(planA);
  const segmentsB = buildSegments(planB);

  return (
    <Card variant="panel" className={cn("overflow-hidden", className)}>
      <CardHeader className="gap-3 pb-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-[18px] leading-[24px] font-semibold">{t("tco.stackedHeading")}</CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              {t("tco.threeYearKwh", { kwh: planA.power.threeYearKwh.toFixed(0) })} ({t("tco.planA")}) ·{" "}
              {t("tco.threeYearKwh", { kwh: planB.power.threeYearKwh.toFixed(0) })} ({t("tco.planB")})
            </CardDescription>
          </div>

          {/* Wrapping verdict pill — never truncated on 390px mobile, never green when cheaper plan uses SMR */}
          <div
            role={verdict.tone === "danger" ? "alert" : "status"}
            className={cn(
              "inline-flex max-w-full items-start gap-1.5 rounded-lg border px-3 py-1.5 text-xs leading-4 font-semibold break-words",
              verdict.tone === "danger" && "border-danger-accent/70 bg-danger-bg text-danger-fg",
              verdict.tone === "safe" && "border-safe-accent/60 bg-safe-bg text-safe-fg",
              verdict.tone === "neutral" && "border-border bg-secondary text-foreground",
            )}
          >
            {verdict.tone === "danger" ? (
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : verdict.tone === "safe" ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Award className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="whitespace-normal">{verdict.text}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <PlanBarRow
          plan={planA}
          planLabel={t("tco.planA")}
          maxTotal={maxTotal}
          savingsDelta={comparison.winnerByTotalTco === "A" ? comparison.totalSavingsAmount : 0}
          isSafeWinner={comparison.winnerByTotalTco === "A" && !verdict.isSmrBlockedCheaper}
          hasSmrRisk={planA.capacity.smrDanger !== null}
          locale={locale}
          bcp47={bcp47}
        />

        <PlanBarRow
          plan={planB}
          planLabel={t("tco.planB")}
          maxTotal={maxTotal}
          savingsDelta={comparison.winnerByTotalTco === "B" ? comparison.totalSavingsAmount : 0}
          isSafeWinner={comparison.winnerByTotalTco === "B" && !verdict.isSmrBlockedCheaper}
          hasSmrRisk={planB.capacity.smrDanger !== null}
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
