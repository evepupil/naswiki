"use client";

import {
  MARKET_REGIONS,
  type Brand,
  type Locale,
  type MarketRegion,
  type NasModel,
  type RefHdd,
  type RefUpsTier,
} from "@homenas/catalog";
import {
  calculateUpsRuntime,
  classifyDriveRecordingRisk,
  routeAccessoryOffers,
  routeHddOffers,
  routeNasOffers,
  type RoutedAffiliateOffer,
} from "@homenas/nas-core";
import { ArrowUpRight, BatteryCharging, ExternalLink, HardDrive, MemoryStick, ShieldCheck, Store } from "lucide-react";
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
import {
  brandById,
  getCompatibleRamForNas,
  nasModels,
  refHdds,
  refUpsTiers,
  retailersConfig,
} from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences-context";
import { formatCatalogPrice, getCatalogUiCopy, interpolateTemplate } from "./format-helpers";

export interface DualTierBuyCardProps {
  readonly nas: NasModel;
  readonly brand: Brand;
  readonly locale: Locale;
}

const REGION_OPTIONS: readonly { readonly value: MarketRegion; readonly label: string }[] = MARKET_REGIONS.map((r) => ({
  value: r,
  label: r,
}));

function selectCompanionCmrHdds(nas: NasModel): readonly RefHdd[] {
  if (nas.bays_35_sata === 0) {
    return [];
  }

  const safeCmr = refHdds.filter((h) => h.form_factor === "3.5_sata" && classifyDriveRecordingRisk(h).isRaidSafe);
  const targetCap = nas.bays_35_sata >= 6 ? 12 : nas.bays_35_sata >= 4 ? 8 : 4;

  // Tier 1 priority: WD Red Plus / WD Red Pro CMR (CJ Affiliate 5%-10%, 90-day cookie)
  const wdPrimary =
    safeCmr
      .filter((h) => h.affiliate_brand_key === "wd_cj" && h.capacity_tb >= targetCap)
      .sort((a, b) => a.capacity_tb - b.capacity_tb || a.msrp_usd - b.msrp_usd)[0] ??
    safeCmr
      .filter((h) => h.affiliate_brand_key === "wd_cj")
      .sort((a, b) => Math.abs(a.capacity_tb - targetCap) - Math.abs(b.capacity_tb - targetCap))[0];

  // Secondary safe CMR option (non-WD alternative, same or nearby capacity)
  const altPrimary = safeCmr
    .filter((h) => h.id !== wdPrimary?.id && h.affiliate_brand_key !== "wd_cj")
    .sort((a, b) => Math.abs(a.capacity_tb - targetCap) - Math.abs(b.capacity_tb - targetCap))[0];

  const picked: RefHdd[] = [];
  if (wdPrimary !== undefined) {
    picked.push(wdPrimary);
  }
  if (altPrimary !== undefined) {
    picked.push(altPrimary);
  }
  return picked;
}

function selectMatchedUps(
  nas: NasModel,
): { readonly ups: RefUpsTier; readonly runtimeMinutes: number; readonly loadPct: number } | null {
  const driveCount = Math.max(2, nas.bays_35_sata + nas.bays_25_dedicated);
  const nasLoadW = nas.power_load_w ?? Math.max(25, driveCount * 10);

  const evaluated = refUpsTiers.map((ups) => ({
    ups,
    evalResult: calculateUpsRuntime({
      ups,
      nasLoadW,
      driveCount,
    }),
  }));

  const safeNut = evaluated
    .filter((entry) => entry.evalResult.overallStatus === "safe" && entry.ups.has_usb_hid_nut)
    .sort((a, b) => a.ups.msrp_usd - b.ups.msrp_usd)[0];

  const chosen = safeNut ?? evaluated.sort((a, b) => b.ups.watt_rating - a.ups.watt_rating)[0];

  if (chosen === undefined) {
    return null;
  }

  return {
    ups: chosen.ups,
    runtimeMinutes: chosen.evalResult.estimatedRuntimeMinutes,
    loadPct: chosen.evalResult.loadPct,
  };
}

function OfferAnchorButton({
  offer,
  label,
  primary = false,
}: {
  readonly offer: RoutedAffiliateOffer;
  readonly label: string;
  readonly primary?: boolean;
}) {
  return (
    <a
      href={offer.url}
      rel={offer.rel}
      target={offer.target}
      className={cn(buttonVariants({ variant: primary ? "brand" : "outline", size: "sm" }), "w-full justify-between")}
    >
      <span className="truncate">{offer.retailerName}</span>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs">
        <span>{label}</span>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </span>
    </a>
  );
}

/**
 * Dual-tier regional affiliate routing card:
 * - Upper tier: region-matched NAS chassis retailers (high-commission direct brands first) +
 *   restrained open-policy same-bay alternatives on retailer-only brands.
 * - Lower tier: Zero-Pitfall Companion Kit (WD Red Plus/Pro CJ CMR drives + verified RAM + matched UPS).
 * Enforces `rel="sponsored nofollow noopener"` and strict JP Rakuten exclusion via `@homenas/nas-core`.
 */
export function DualTierBuyCard({ nas, brand, locale }: DualTierBuyCardProps) {
  const { region, currency, setRegion } = usePreferences();
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const nasRoute = useMemo(
    () =>
      routeNasOffers(nas, brand, retailersConfig, region, {
        catalogModels: nasModels,
        brandsById: brandById,
        maxAlternatives: 2,
      }),
    [nas, brand, region],
  );

  const companionHdds = useMemo(() => selectCompanionCmrHdds(nas), [nas]);
  const companionHddOffers = useMemo(
    () =>
      companionHdds.map((hdd) => ({
        hdd,
        route: routeHddOffers(hdd, retailersConfig, region),
      })),
    [companionHdds, region],
  );

  const recommendedRam = useMemo(() => {
    const compat = getCompatibleRamForNas(nas.id);
    return compat.find((m) => !m.is_vendor_original) ?? compat[0] ?? null;
  }, [nas.id]);

  const ramOffers = useMemo(() => {
    if (recommendedRam === null) {
      return [];
    }
    return routeAccessoryOffers(
      {
        category: "ram",
        brand: recommendedRam.brand,
        label: `${String(recommendedRam.capacity_gb)}GB ${recommendedRam.ddr_gen} ${recommendedRam.form_factor}`,
        modelCode: recommendedRam.part_number,
      },
      retailersConfig,
      region,
    ).offers;
  }, [recommendedRam, region]);

  const matchedUps = useMemo(() => selectMatchedUps(nas), [nas]);
  const upsOffers = useMemo(() => {
    if (matchedUps === null) {
      return [];
    }
    return routeAccessoryOffers(
      {
        category: "ups",
        brand: matchedUps.ups.brand,
        label: matchedUps.ups.representative_model,
        modelCode: matchedUps.ups.representative_model,
      },
      retailersConfig,
      region,
    ).offers;
  }, [matchedUps, region]);

  const formattedMsrp = formatCatalogPrice(nas, currency, locale);
  const checkPriceLabel = t("detail.checkLatestPrice");

  return (
    <div className="flex flex-col gap-4">
      {/* UPPER TIER: Regional Chassis Purchase Card */}
      <Card variant="panel">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <CardTitle>{t("detail.buyChassisHeading", { region })}</CardTitle>
            </div>
            {formattedMsrp !== null && (
              <span className="spec-mono text-sm font-semibold text-foreground">{formattedMsrp}</span>
            )}
          </div>
          <CardDescription>{t("detail.buyChassisNote")}</CardDescription>
          <div className="pt-1.5">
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

        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            {nasRoute.chassisOffers.map((offer, idx) => (
              <div key={offer.retailerId} className="flex flex-col gap-1">
                {offer.isHighCommissionDirect && (
                  <div className="flex items-center gap-1.5">
                    <Badge variant="brand" className="text-[11px] leading-[14px]">
                      {t("detail.officialStore")}
                    </Badge>
                  </div>
                )}
                <OfferAnchorButton offer={offer} label={checkPriceLabel} primary={idx === 0} />
              </div>
            ))}
          </div>

          {/* Restrained Open-Policy Same-Bay Alternative on retailer-only brands */}
          {nasRoute.openAlternatives.length > 0 && (
            <div className="mt-1 flex flex-col gap-2.5 border-t border-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">{t("detail.alternativeHeading")}</span>
                <StatusBadge status="safe" label={t("status.open")} showIcon={false} />
              </div>

              {nasRoute.openAlternatives.map((alt) => (
                <div
                  key={alt.nasId}
                  className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-border bg-background p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={localeHref(locale, `/nas/${alt.nasId}/`)}
                      className="break-long-word text-xs font-semibold text-foreground hover:text-brand hover:underline"
                    >
                      {alt.fullName}
                    </Link>
                    <Link
                      href={localeHref(locale, `/nas/${alt.nasId}/`)}
                      className="shrink-0 text-muted-foreground hover:text-brand"
                      aria-label={alt.fullName}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                  <p className="break-long-word text-[11px] leading-4 text-muted-foreground">{alt.reason}</p>
                  {alt.primaryOffer !== null && (
                    <OfferAnchorButton offer={alt.primaryOffer} label={checkPriceLabel} primary={false} />
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* LOWER TIER: Zero-Pitfall Companion Kit Card */}
      <Card variant="panel">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-safe-accent" aria-hidden="true" />
            <CardTitle>{t("detail.accessoryKitHeading")}</CardTitle>
          </div>
          <CardDescription>{t("detail.accessoryKitSubheading")}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {/* 1. Safe CMR HDDs (WD Red Plus/Pro CJ prioritized) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <HardDrive className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                {t("detail.accessoryHddLabel")}
              </span>
              {nas.bays_35_sata > 0 && (
                <span className="spec-mono text-[11px] text-muted-foreground">
                  {interpolateTemplate(ui.recommendedQty, { count: nas.bays_35_sata })}
                </span>
              )}
            </div>

            {companionHddOffers.length === 0 ? (
              <p className="rounded-[var(--radius-md)] border border-border bg-background p-2.5 text-xs text-muted-foreground">
                {ui.allFlashDriveNote}
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {companionHddOffers.map(({ hdd, route }, hddIdx) => {
                  const topOffer = route.offers[0];
                  const hddPrice = formatCatalogPrice(hdd, currency, locale);
                  return (
                    <div
                      key={hdd.id}
                      className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-border bg-background p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={localeHref(locale, `/drives/${hdd.id}/`)}
                            className="break-long-word text-xs font-semibold text-foreground hover:text-brand hover:underline"
                          >
                            {hdd.brand} {hdd.series} {hdd.capacity_tb}TB
                          </Link>
                          <div className="spec-mono text-[11px] text-muted-foreground">
                            {hdd.model_code} · {hdd.rpm} RPM
                            {hddPrice !== null ? ` · ~${hddPrice}` : ""}
                          </div>
                        </div>
                        <StatusBadge status="safe" label={t("detail.wdRedPlusBadge")} className="shrink-0" />
                      </div>

                      {!route.suppressedForSafety && topOffer !== undefined && (
                        <OfferAnchorButton offer={topOffer} label={checkPriceLabel} primary={hddIdx === 0} />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Compatible RAM Upgrade */}
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <MemoryStick className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {t("detail.accessoryRamLabel")}
            </span>

            {recommendedRam === null ? (
              <p className="rounded-[var(--radius-md)] border border-border bg-background p-2.5 text-xs text-muted-foreground">
                {ui.solderedOnlyNote}
              </p>
            ) : (
              <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-border bg-background p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={localeHref(locale, "/memory/")}
                      className="break-long-word text-xs font-semibold text-foreground hover:text-brand hover:underline"
                    >
                      {recommendedRam.brand} {recommendedRam.capacity_gb}GB {recommendedRam.ddr_gen}
                    </Link>
                    <div className="spec-mono text-[11px] text-muted-foreground">
                      {recommendedRam.part_number} · {recommendedRam.speed_mts} MT/s
                    </div>
                  </div>
                  <Badge variant={recommendedRam.ecc ? "safe" : "neutral"} className="shrink-0 text-[11px]">
                    {recommendedRam.ecc ? "ECC" : recommendedRam.form_factor}
                  </Badge>
                </div>
                {ramOffers[0] !== undefined && (
                  <OfferAnchorButton offer={ramOffers[0]} label={checkPriceLabel} primary={false} />
                )}
              </div>
            )}
          </div>

          {/* 3. Matched UPS Tier */}
          {matchedUps !== null && (
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <BatteryCharging className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                {t("detail.accessoryUpsLabel")}
              </span>

              <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-border bg-background p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="break-long-word text-xs font-semibold text-foreground">
                      {matchedUps.ups.representative_model}
                    </div>
                    <div className="spec-mono text-[11px] text-muted-foreground">
                      {matchedUps.ups.va_rating}VA / {matchedUps.ups.watt_rating}W ·{" "}
                      {t("tco.upsRuntime", { minutes: Math.round(matchedUps.runtimeMinutes) })}
                    </div>
                  </div>
                  {matchedUps.ups.has_usb_hid_nut && (
                    <Badge variant="safe" className="shrink-0 text-[11px]">
                      {ui.usbNutSupported}
                    </Badge>
                  )}
                </div>
                {upsOffers[0] !== undefined && (
                  <OfferAnchorButton offer={upsOffers[0]} label={checkPriceLabel} primary={false} />
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
