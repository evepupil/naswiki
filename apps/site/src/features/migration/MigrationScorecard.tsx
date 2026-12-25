"use client";

import { formatCurrency, type CurrencyCode } from "@homenas/catalog";
import type { MigrationAnalysisResult, MigrationCandidateCard } from "@homenas/nas-core";
import { AlertTriangle, ArrowRight, Calculator, Clock, ExternalLink, HardDrive, XCircle } from "lucide-react";
import Link from "next/link";
import { formatDriveLockStatus, formatRamType } from "@/components/catalog/format-helpers";
import { ProductTile } from "@/components/catalog/ProductTile";
import {
  Badge,
  buttonVariants,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  SourceCitationPopover,
  StatusBadge,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, getLocaleMeta, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { getConfidenceLabel, getTrafficStatusLabel } from "../screener/screener-copy";
import { getDependencyLabel, getMigrationExtraCopy } from "./migration-copy";

export interface MigrationScorecardProps {
  readonly locale: Locale;
  readonly analysis: MigrationAnalysisResult;
}

function formatMoney(amount: number, currency: CurrencyCode, bcp47: string): string {
  return formatCurrency(amount, currency, {
    locale: bcp47,
    maximumFractionDigits: 0,
  });
}

function CandidateScoreCard({
  locale,
  card,
  currency,
  stayReference,
  topSwitchId,
}: {
  readonly locale: Locale;
  readonly card: MigrationCandidateCard;
  readonly currency: CurrencyCode;
  readonly stayReference: MigrationCandidateCard | undefined;
  readonly topSwitchId: string;
}) {
  const t = createTranslator(locale);
  const extra = getMigrationExtraCopy(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;

  const { targetNas, targetCpu, driveLock, migrationCost, ramComparison } = card;
  const detailHref = localeHref(locale, `/nas/${targetNas.id}/`);
  const stayId = stayReference?.targetNas.id ?? targetNas.id;
  const tcoHref = card.isSameBrand
    ? localeHref(locale, `/tco-calculator/?a=${targetNas.id}&b=${topSwitchId}`)
    : localeHref(locale, `/tco-calculator/?a=${stayId}&b=${targetNas.id}`);

  const deltaVsStay =
    !card.isSameBrand && stayReference !== undefined
      ? migrationCost.estimatedTotalMigrationCost - stayReference.migrationCost.estimatedTotalMigrationCost
      : null;

  const ramComm = ramComparison.target.communityMaxGb ?? ramComparison.target.officialMaxGb;

  return (
    <Card
      variant="interactive"
      className={cn("flex flex-col justify-between", card.reverseDowngradeDanger && "border-danger-accent/70")}
    >
      <CardHeader className="gap-3 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={card.isSameBrand ? "brand" : "neutral"}>
            {card.isSameBrand ? t("migration.stayColumn") : t("migration.switchColumn")}
          </Badge>
          <div className="flex items-center gap-1.5">
            <span className="spec-mono text-xs font-medium text-muted-foreground">
              {t("migration.scoreLabel")} {card.score.toFixed(0)}
            </span>
            <StatusBadge
              status={card.overallStatus}
              striped={card.overallStatus === "danger"}
              label={getTrafficStatusLabel(locale, card.overallStatus)}
            />
          </div>
        </div>

        {/* Target NAS real chassis thumbnail + title & key specs */}
        <div className="flex items-start gap-3">
          <Link href={detailHref} className="shrink-0">
            <ProductTile
              image={getNasImage(targetNas.id)}
              alt={targetNas.full_name}
              fit="contain"
              sizes="56px"
              fallbackKind="nas"
              className="size-14 rounded-xl border border-border/70"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <CardTitle className="text-[16px] leading-6">
              <Link href={detailHref} className="hover:text-brand hover:underline">
                {targetNas.full_name}
              </Link>
            </CardTitle>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
              <span>{targetCpu.name}</span>
              <span>·</span>
              <span className="spec-mono">
                {targetNas.bays_35_sata > 0 ? `${String(targetNas.bays_35_sata)}-Bay` : "All-Flash"} ·{" "}
                {targetNas.max_native_lan_gbps}GbE · {targetNas.os_name}
              </span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 pt-0 text-xs">
        {/* Reverse Downgrades on this specific card */}
        {card.reverseDowngrades.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {card.reverseDowngrades.map((alert) => {
              const isDanger = alert.severity === "danger";
              return (
                <div
                  key={`${targetNas.id}-${alert.code}`}
                  className={cn(
                    "rounded-lg border p-2.5",
                    isDanger
                      ? "danger-stripe border-danger-accent bg-danger-bg text-danger-fg"
                      : "border-dashed border-caution-accent bg-caution-bg/80 text-caution-fg",
                  )}
                >
                  <div className="flex items-start gap-1.5 font-semibold">
                    {isDanger ? (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{alert.title}</span>
                  </div>
                  <p className="mt-1 leading-4 text-foreground/90">{alert.detail}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Path & Real Migration Cost Breakdown */}
        <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-background/80 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">{t("migration.migrationPathLabel")}</span>
            <Badge variant={card.isSameBrand ? "safe" : "caution"}>
              {card.isSameBrand ? t("migration.pathInPlace") : t("migration.pathColdBackup")}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">{extra.chassisCostLabel}</span>
            <span className="spec-mono font-medium text-foreground">
              {formatMoney(migrationCost.chassisCost, currency, bcp47)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">{t("migration.stagingCostLabel")}</span>
            <span className="spec-mono text-right font-medium text-foreground">
              {migrationCost.stagingBackupCost > 0
                ? `${formatMoney(migrationCost.stagingBackupCost, currency, bcp47)} (${String(migrationCost.stagingBackupDriveCount)}× ${String(migrationCost.stagingDriveUnitTb)}TB)`
                : card.isSameBrand
                  ? formatMoney(0, currency, bcp47)
                  : t("migration.stagingCostCovered")}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-2">
            <span className="font-semibold text-foreground">{extra.totalCostLabel}</span>
            <div className="flex flex-col items-end">
              <span className="spec-mono text-base font-bold text-foreground">
                {formatMoney(migrationCost.estimatedTotalMigrationCost, currency, bcp47)}
              </span>
              {deltaVsStay !== null && (
                <span
                  className={cn(
                    "spec-mono text-[11px] font-medium",
                    deltaVsStay < 0 ? "text-safe-fg" : deltaVsStay > 0 ? "text-caution-fg" : "text-muted-foreground",
                  )}
                >
                  {deltaVsStay === 0
                    ? extra.sameAsStay
                    : `${deltaVsStay > 0 ? "+" : "-"}${formatMoney(Math.abs(deltaVsStay), currency, bcp47)} ${deltaVsStay < 0 ? extra.cheaperThanStay : extra.moreThanStay}`}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {extra.downtimeLabel}
            </span>
            <span className="spec-mono">
              ~{migrationCost.estimatedDowntimeHours} {extra.hoursShort}
            </span>
          </div>
        </div>

        {/* Drive Lock + RAM Quick Line */}
        <div className="flex flex-col gap-1.5 rounded-[var(--radius-card)] border border-border bg-card p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
              <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t("migration.colSataPolicy")} / {t("migration.colM2Policy")}
              </span>
            </span>
            <div className="flex items-center gap-1">
              {driveLock.sata.versionBadge !== null && (
                <Badge variant="caution" className="px-1.5 py-0 text-[10px]">
                  {driveLock.sata.versionBadge}
                </Badge>
              )}
              <StatusBadge
                status={driveLock.overallStatus}
                label={`${formatDriveLockStatus(driveLock.sata.policy)} / ${formatDriveLockStatus(driveLock.m2.policy)}`}
              />
              <SourceCitationPopover
                sourceUrl={driveLock.sourceUrl}
                verifiedDate={driveLock.verifiedDate}
                confidence={driveLock.confidence}
                confidenceLabel={getConfidenceLabel(locale, driveLock.confidence)}
                {...(driveLock.sata.versionBadge !== null ? { policyVersion: driveLock.sata.versionBadge } : {})}
                note={`${driveLock.sata.note} ${driveLock.m2.note}`}
                titleLabel={t("confidence.sourcePopoverTitle")}
                verifiedLabel={t("confidence.verifiedDate", { date: driveLock.verifiedDate })}
                openSourceLabel={t("confidence.openSource")}
              />
            </div>
          </div>

          {driveLock.m2.scriptWorkaroundAvailable && driveLock.m2.scriptUrl !== null && (
            <a
              href={driveLock.m2.scriptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground underline decoration-border underline-offset-2 hover:text-brand"
            >
              <span>007revad M.2 unlock script</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-border pt-1.5 text-[11px] text-muted-foreground">
            <span>
              RAM ({ramComparison.target.slotsTotal} {extra.slotsShort} · {formatRamType(targetNas.ram_type)})
            </span>
            <span className="spec-mono text-foreground">
              {ramComparison.target.officialMaxGb}GB / {ramComm}GB
              {ramComparison.target.eccSupported ? ` ${extra.eccTag}` : ""}
            </span>
          </div>
        </div>

        {/* Ecosystem Trade-offs */}
        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">{t("migration.ecosystemPainLabel")}</span>
          {card.ecosystemFriction.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">{extra.noDependenciesSelected}</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {card.ecosystemFriction.map((item) => {
                const badgeVariant =
                  item.friction === "none" || item.friction === "low"
                    ? "safe"
                    : item.friction === "medium"
                      ? "caution"
                      : "danger";
                return (
                  <li
                    key={`${targetNas.id}-${item.dependency}`}
                    className="rounded-lg border border-border bg-background/60 p-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-medium text-foreground">{getDependencyLabel(locale, item.dependency)}</span>
                      <Badge variant={badgeVariant} className="px-1.5 py-0 text-[10px]">
                        {extra.frictionLabels[item.friction]}
                      </Badge>
                    </div>
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground">{extra.replacementLabel}: </span>
                      <span>{item.replacementStack}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap gap-2 pt-3">
        <Link href={detailHref} className={cn(buttonVariants({ variant: "outline", size: "xs" }), "h-8 flex-1")}>
          <span>{t("screener.actionViewSpecs")}</span>
          <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
        </Link>
        <Link href={tcoHref} className={cn(buttonVariants({ variant: "brand", size: "xs" }), "h-8 flex-1")}>
          <Calculator className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t("screener.actionSendToTco")}</span>
        </Link>
      </CardFooter>
    </Card>
  );
}

export function MigrationScorecard({ locale, analysis }: MigrationScorecardProps) {
  const t = createTranslator(locale);

  const stayReference = analysis.sameBrandCandidates[0];
  const topSwitchId = analysis.crossBrandCandidates[0]?.targetNas.id ?? "ugreen-dxp4800-plus";

  // Keep Stay candidates first, then Cross-brand candidates so Stay vs Switch side-by-side is crystal clear
  const orderedCards = [...analysis.sameBrandCandidates, ...analysis.crossBrandCandidates];

  const allReverseAlerts = orderedCards.flatMap((card) =>
    card.reverseDowngrades.map((alert) => ({
      targetName: card.targetNas.full_name,
      alert,
    })),
  );
  const dangerAlerts = allReverseAlerts.filter((item) => item.alert.severity === "danger");
  const cautionAlerts = allReverseAlerts.filter((item) => item.alert.severity === "caution");

  return (
    <section aria-labelledby="migration-scorecard-heading" className="flex flex-col gap-4">
      <h2
        id="migration-scorecard-heading"
        className="text-[18px] leading-6 font-semibold tracking-tight text-foreground"
      >
        {t("migration.scorecardHeading")}
      </h2>

      {/* Prominent Reverse Hardware Downgrade Alert Banner */}
      {(dangerAlerts.length > 0 || cautionAlerts.length > 0) && (
        <div
          role="alert"
          className={cn(
            "flex flex-col gap-2 rounded-[var(--radius-panel)] border p-4",
            dangerAlerts.length > 0
              ? "danger-stripe border-danger-accent bg-danger-bg text-danger-fg"
              : "border-dashed border-caution-accent bg-caution-bg text-caution-fg",
          )}
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            {dangerAlerts.length > 0 ? (
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{t("migration.reverseDowngradeTitle")}</span>
          </div>

          <ul className="flex flex-col gap-1.5 text-xs">
            {[...dangerAlerts, ...cautionAlerts].map((item, idx) => (
              <li key={`${item.targetName}-${item.alert.code}-${String(idx)}`} className="leading-5">
                <strong className="font-semibold">{item.targetName}: </strong>
                <span>{item.alert.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Stay vs Switch Cards Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {orderedCards.map((card) => (
          <CandidateScoreCard
            key={card.targetNas.id}
            locale={locale}
            card={card}
            currency={analysis.currency}
            stayReference={stayReference}
            topSwitchId={topSwitchId}
          />
        ))}
      </div>
    </section>
  );
}
