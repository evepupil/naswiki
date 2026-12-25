"use client";

import { MARKET_REGIONS, type Locale, type MarketRegion, type RefHdd } from "@homenas/catalog";
import { classifyDriveRecordingRisk, routeHddOffers } from "@homenas/nas-core";
import { ArrowRight, ExternalLink, ShieldAlert, Store } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PillGroup,
  StatusBadge,
  buttonVariants,
} from "@/components/ui";
import { getAffiliateEnvTags, isEuOrUkRegion } from "@/lib/affiliate-config";
import { retailersConfig } from "@/lib/commercial-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { getHddImage } from "@/lib/media";
import { usePreferences } from "@/lib/preferences-context";
import { formatRetailerShortName, getShortCheckPriceLabel } from "./DualTierBuyCard";
import { formatCatalogPrice, getCatalogUiCopy } from "./format-helpers";
import { ProductTile } from "./ProductTile";

export interface DriveBuyCardProps {
  readonly hdd: RefHdd;
  readonly safeReplacements: readonly RefHdd[];
  readonly locale: Locale;
}

const REGION_OPTIONS: readonly { readonly value: MarketRegion; readonly label: string }[] = MARKET_REGIONS.map((r) => ({
  value: r,
  label: r,
}));

function formatCompactDriveLabel(hdd: RefHdd): string {
  if (hdd.series.startsWith("WD ")) {
    return `${hdd.series} ${String(hdd.capacity_tb)}TB`;
  }
  return `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB`;
}

/**
 * Regional buy box for `/drives/[slug]`.
 * Strictly suppresses affiliate buy buttons for SMR / non-RAID-safe drives and instead directs users
 * to verified safe CMR replacement models.
 */
export function DriveBuyCard({ hdd, safeReplacements, locale }: DriveBuyCardProps) {
  const { region, currency, setRegion } = usePreferences();
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const envTags = useMemo(() => getAffiliateEnvTags(), []);
  const risk = useMemo(() => classifyDriveRecordingRisk(hdd), [hdd]);
  const route = useMemo(() => routeHddOffers(hdd, retailersConfig, region, envTags), [hdd, region, envTags]);

  const formattedMsrp = formatCatalogPrice(hdd, currency, locale);
  const checkPriceLabel = getShortCheckPriceLabel(locale);

  if (!risk.isRaidSafe || route.suppressedForSafety) {
    return (
      <Card variant="panel" className="border-danger-accent/60">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-danger-accent" aria-hidden="true" />
            <CardTitle className="text-danger-fg">{t("tco.smrDangerTitle")}</CardTitle>
          </div>
          <div className="pt-1">
            <StatusBadge status="danger" striped label={ui.smrBlockedBadge} />
          </div>
          <CardDescription className="pt-1 text-foreground">{ui.smrNoBuyNotice}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          {safeReplacements.length > 0 && (
            <div className="flex flex-col gap-2.5 border-t border-border pt-3">
              <span className="text-xs font-semibold text-foreground">{ui.smrReplacementHeading}</span>
              {safeReplacements.map((rep) => {
                const repPrice = formatCatalogPrice(rep, currency, locale);
                return (
                  <div
                    key={rep.id}
                    className="flex flex-col gap-2.5 rounded-xl border border-safe-accent/40 bg-background p-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <ProductTile
                        image={getHddImage(rep.id)}
                        alt={formatCompactDriveLabel(rep)}
                        fit="contain"
                        sizes="44px"
                        fallbackKind="hdd"
                        className="size-11 shrink-0 rounded-lg border border-border/70"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="break-long-word text-xs font-semibold text-foreground">
                            {formatCompactDriveLabel(rep)}
                          </div>
                          <StatusBadge status="safe" label="CMR" showIcon={false} className="shrink-0" />
                        </div>
                        <div className="spec-mono mt-0.5 text-[11px] text-muted-foreground">
                          {rep.model_code} · {rep.rpm} RPM
                          {repPrice !== null ? ` · ~${repPrice}` : ""}
                        </div>
                      </div>
                    </div>
                    <Link
                      href={localeHref(locale, `/drives/${rep.id}/`)}
                      className={cn(buttonVariants({ variant: "brand", size: "sm" }), "h-9 w-full justify-between")}
                    >
                      <span>{ui.smrReplacementCta}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="panel">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <CardTitle>{t("detail.buyChassisHeading", { region })}</CardTitle>
          </div>
          {formattedMsrp !== null && (
            <span className="spec-mono text-sm font-semibold text-foreground">{formattedMsrp}</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <StatusBadge status="safe" label={t("detail.wdRedPlusBadge")} />
          <Badge variant="outline" className="spec-mono">
            {hdd.model_code}
          </Badge>
        </div>
        <div className="pt-2">
          <PillGroup
            ariaLabel={ui.regionSelectorLabel}
            variant="segmented"
            size="xs"
            value={region}
            onValueChange={setRegion}
            options={REGION_OPTIONS}
          />
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-2.5">
        {route.offers.map((offer, idx) => (
          <div key={offer.retailerId} className="flex flex-col gap-1">
            {offer.isHighCommissionDirect && (
              <span className="text-[11px] font-medium text-muted-foreground">{t("detail.officialStore")}</span>
            )}
            <a
              href={offer.url}
              rel={offer.rel}
              target={offer.target}
              className={cn(
                buttonVariants({ variant: idx === 0 ? "primary" : "outline", size: "sm" }),
                "h-9 w-full justify-between gap-2 px-3",
              )}
            >
              <span className="whitespace-nowrap font-semibold">{formatRetailerShortName(offer)}</span>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs opacity-90">
                <span>{checkPriceLabel}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </span>
            </a>
          </div>
        ))}
        <p className="pt-1 text-[11px] leading-4 text-muted-foreground">{t("detail.buyChassisNote")}</p>
        {isEuOrUkRegion(region) && (
          <p className="rounded-lg bg-secondary/50 px-2.5 py-2 text-[11px] leading-4 text-muted-foreground">
            {t("buy.euUkVatNotice")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
