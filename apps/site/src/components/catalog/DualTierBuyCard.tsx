"use client";

import {
  MARKET_REGIONS,
  type Brand,
  type CpuProfile,
  type Locale,
  type MarketRegion,
  type NasM2Slot,
  type NasModel,
  type RefHdd,
  type RefUpsTier,
} from "@homenas/catalog";
import {
  calculateUpsRuntime,
  classifyDriveRecordingRisk,
  evaluateDriveLock,
  filterCompatibleRamModules,
  getMemoryUpgradeConstraints,
  gradeTranscode,
  routeAccessoryOffers,
  routeHddOffers,
  routeNasOffers,
  type RoutedAffiliateOffer,
} from "@homenas/nas-core";
import {
  ArrowRightLeft,
  ArrowUpRight,
  BatteryCharging,
  Calculator,
  ExternalLink,
  HardDrive,
  MemoryStick,
  Scale,
  ShieldCheck,
  Store,
} from "lucide-react";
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
import { brandById, nasModels, refHdds, refRamModules, refUpsTiers } from "@/lib/catalog-data";
import { retailersConfig } from "@/lib/commercial-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { getHddImage, getNasImage } from "@/lib/media";
import { usePreferences } from "@/lib/preferences-context";
import {
  formatBaysBadge,
  formatCatalogPrice,
  formatDriveLockStatus,
  formatLanPortsSummary,
  getCatalogUiCopy,
  interpolateTemplate,
} from "./format-helpers";
import { ProductTile } from "./ProductTile";

export interface DualTierBuyCardProps {
  readonly nas: NasModel;
  readonly brand: Brand;
  readonly locale: Locale;
}

export interface NasStickyOverviewCardProps {
  readonly nas: NasModel;
  readonly cpu: CpuProfile;
  readonly m2Slots: readonly NasM2Slot[];
  readonly locale: Locale;
}

const REGION_OPTIONS: readonly { readonly value: MarketRegion; readonly label: string }[] = MARKET_REGIONS.map((r) => ({
  value: r,
  label: r,
}));

const SHORT_RETAILER_NAMES: Readonly<Record<string, string>> = {
  "ugreen-direct-awin": "UGREEN Store",
  "terramaster-direct-goaffpro": "TerraMaster Store",
  "zimaspace-direct-awin": "ZimaSpace Store",
  "wd-official-cj": "WD Official Store",
  "alternate-de": "Alternate.de",
  "adorama-us": "Adorama",
  "amazon-us": "Amazon US",
  "amazon-de": "Amazon.de",
  "amazon-uk": "Amazon UK",
  "amazon-jp": "Amazon.co.jp",
};

const SHORT_CHECK_PRICE_LABEL: Readonly<Record<Locale, string>> = {
  en: "Check price",
  de: "Preis prüfen",
  ja: "価格を見る",
  fr: "Voir prix",
  es: "Ver precio",
  zh: "查看价格",
};

export function formatRetailerShortName(offer: Pick<RoutedAffiliateOffer, "retailerId" | "retailerName">): string {
  const mapped = SHORT_RETAILER_NAMES[offer.retailerId];
  if (mapped !== undefined) {
    return mapped;
  }
  return offer.retailerName
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\bNAS Official Store\b/i, "Store")
    .replace(/\bOfficial Store\b/i, "Store")
    .replace(/\s+/g, " ")
    .trim();
}

export function getShortCheckPriceLabel(locale: Locale): string {
  return SHORT_CHECK_PRICE_LABEL[locale];
}

function formatCompactHddName(hdd: RefHdd): string {
  if (hdd.series.startsWith("WD ")) {
    return `${hdd.series} ${String(hdd.capacity_tb)}TB`;
  }
  return `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB`;
}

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
  const shortName = formatRetailerShortName(offer);
  return (
    <a
      href={offer.url}
      rel={offer.rel}
      target={offer.target}
      className={cn(
        buttonVariants({ variant: primary ? "primary" : "outline", size: "sm" }),
        "h-9 w-full justify-between gap-2 px-3",
      )}
    >
      <span className="whitespace-nowrap font-semibold">{shortName}</span>
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs opacity-90">
        <span>{label}</span>
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
      </span>
    </a>
  );
}

/**
 * Top right sticky summary card aligned with grinderwiki's product-desktop sticky spec rail:
 * - Live currency-aware MSRP + bays / LAN headline
 * - Compact 2x2 hairline-divided spec grid (CPU / RAM / 4K / Drive Lock)
 * - Primary teal CTA ("Compare 3-Year TCO") + outlined secondary actions ("Check Migration", "Compare")
 */
export function NasStickyOverviewCard({ nas, cpu, m2Slots, locale }: NasStickyOverviewCardProps) {
  const { currency } = usePreferences();
  const t = createTranslator(locale);

  const driveLock = useMemo(
    () =>
      evaluateDriveLock(nas, m2Slots, {
        freedomPolicy: "require_open_sata",
        allowCommunityScript: true,
      }),
    [nas, m2Slots],
  );
  const driveLockOverviewLabel =
    driveLock.sata.policy === "open" && driveLock.m2.policy !== "open" && driveLock.m2.policy !== "not_applicable"
      ? t("nasDetail.lockSataOpenM2Hcl")
      : driveLock.sata.policy === "open"
        ? t("tco.png.lockOpen")
        : formatDriveLockStatus(nas.sata_drive_lock_policy);

  const formattedMsrp = formatCatalogPrice(nas, currency, locale);
  const baysLabel = formatBaysBadge(nas, locale);
  const lanCompact = nas.lan_ports.map((p) => `${String(p.count)}× ${String(p.speed_gbps)}GbE`).join(" + ");

  const transcode = useMemo(
    () =>
      gradeTranscode(cpu, {
        required4kStreams: 1,
        requiresHdrToneMapping: true,
        mediaServer: "both",
        requiresImmichAi: false,
      }),
    [cpu],
  );

  const ramValue =
    nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb
      ? `${String(nas.ram_official_max_gb)} / ${String(nas.ram_community_max_gb)} GB`
      : `${String(nas.ram_official_max_gb)} GB`;

  const cpuShort = cpu.name
    .replace(/^AMD Ryzen Embedded\s+/i, "Ryzen ")
    .replace(/^Intel Core\s+/i, "Core ")
    .replace(/^Intel Pentium Gold\s+/i, "Pentium ")
    .replace(/^Intel Celeron\s+/i, "Celeron ")
    .replace(/^Intel Processor\s+/i, "Intel ")
    .replace(/^Realtek\s+/i, "Realtek ");

  return (
    <Card variant="panel" className="shadow-[var(--shadow-card)]">
      <CardContent className="flex flex-col gap-4 pt-5">
        {/* Prominent Reference Price & Chassis Key Metric */}
        <div className="flex flex-col gap-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="spec-mono text-[26px] leading-8 font-bold tracking-tight text-foreground">
              {formattedMsrp ?? baysLabel}
            </span>
            <span className="spec-mono text-xs font-medium text-muted-foreground">
              {formattedMsrp !== null ? `${baysLabel} · ${lanCompact}` : lanCompact}
            </span>
          </div>
          {formattedMsrp !== null && (
            <span className="text-xs text-muted-foreground">
              {t("catalog.colPrice")} · {formatLanPortsSummary(nas.lan_ports)}
            </span>
          )}
        </div>

        {/* 2x2 Compact Hairline-Divided Spec Grid (grinderwiki style) */}
        <dl className="grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-r border-b border-border px-3 py-2.5">
            <dt className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">CPU</dt>
            <dd className="mt-0.5 truncate text-xs font-medium text-foreground" title={cpu.name}>
              {cpuShort}
            </dd>
          </div>
          <div className="border-b border-border px-3 py-2.5">
            <dt className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">RAM Max</dt>
            <dd className="spec-mono mt-0.5 truncate text-xs font-medium text-foreground">{ramValue}</dd>
          </div>
          <div className="border-r border-border px-3 py-2.5">
            <dt className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">4K Transcode</dt>
            <dd className="mt-0.5 truncate text-xs font-medium text-foreground">
              {transcode.hasIgpu ? `~${String(transcode.est4kStreams)}× 4K iGPU` : t("status.blocked")}
            </dd>
          </div>
          <div className="px-3 py-2.5">
            <dt className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("catalog.colDriveLock")}
            </dt>
            <dd className="mt-0.5 text-xs leading-4 font-medium text-foreground" title={driveLockOverviewLabel}>
              {driveLockOverviewLabel}
            </dd>
          </div>
        </dl>

        {/* Primary Teal CTA + Restrained Outlined Secondary Actions */}
        <div className="flex flex-col gap-2">
          <Link
            href={localeHref(locale, `/tco-calculator/?a=${nas.id}`)}
            className={cn(buttonVariants({ variant: "brand", size: "lg" }), "w-full justify-center font-semibold")}
          >
            <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("detail.sendToTco")}</span>
          </Link>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href={localeHref(locale, `/migration/?to=${nas.id}`)}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9 w-full justify-center px-2.5")}
            >
              <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{t("detail.sendToMigration")}</span>
            </Link>

            <Link
              href={localeHref(locale, `/compare/?models=${nas.id}`)}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9 w-full justify-center px-2.5")}
            >
              <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{t("catalog.addToCompare")}</span>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Dual-tier regional affiliate routing card:
 * - Upper tier: region-matched NAS chassis retailers (high-commission direct brands first) +
 *   restrained open-policy same-bay alternatives with 44px real product thumbnails.
 * - Lower tier: Zero-Pitfall Companion Kit (WD Red Plus/Pro CJ CMR drives with 44px thumbnails + RAM + UPS).
 * Enforces `rel="sponsored nofollow noopener"` and strict JP Rakuten exclusion via `@homenas/nas-core`.
 */
export function DualTierBuyCard({ nas, brand, locale }: DualTierBuyCardProps) {
  const { region, currency, setRegion } = usePreferences();
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const envTags = useMemo(() => getAffiliateEnvTags(), []);

  const nasRoute = useMemo(
    () =>
      routeNasOffers(nas, brand, retailersConfig, region, {
        envTags,
        catalogModels: nasModels,
        brandsById: brandById,
        maxAlternatives: 2,
      }),
    [nas, brand, region, envTags],
  );

  const companionHdds = useMemo(() => selectCompanionCmrHdds(nas), [nas]);
  const companionHddOffers = useMemo(
    () =>
      companionHdds.map((hdd) => ({
        hdd,
        route: routeHddOffers(hdd, retailersConfig, region, envTags),
      })),
    [companionHdds, region, envTags],
  );

  const ramConstraints = useMemo(() => getMemoryUpgradeConstraints(nas), [nas]);
  const recommendedRam = useMemo(() => {
    const compat = filterCompatibleRamModules(nas, refRamModules, { forUpgradeRecommendation: true });
    return compat.find((m) => !m.is_vendor_original) ?? compat[0] ?? null;
  }, [nas]);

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
      envTags,
    ).offers;
  }, [recommendedRam, region, envTags]);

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
      envTags,
    ).offers;
  }, [matchedUps, region, envTags]);

  const formattedMsrp = formatCatalogPrice(nas, currency, locale);
  const checkPriceLabel = getShortCheckPriceLabel(locale);

  return (
    <div className="flex flex-col gap-4">
      {/* UPPER TIER: Regional Chassis Purchase Card */}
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
          <CardDescription className="text-xs">{t("detail.buyChassisNote")}</CardDescription>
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
                  <span className="text-[11px] font-medium text-muted-foreground">{t("detail.officialStore")}</span>
                )}
                <OfferAnchorButton offer={offer} label={checkPriceLabel} primary={idx === 0} />
              </div>
            ))}
          </div>

          {isEuOrUkRegion(region) && (
            <p className="rounded-lg bg-secondary/50 px-2.5 py-2 text-[11px] leading-4 text-muted-foreground">
              {t("buy.euUkVatNotice")}
            </p>
          )}

          {/* Restrained Open-Policy Same-Bay Alternative on retailer-only brands */}
          {nasRoute.openAlternatives.length > 0 && (
            <div className="mt-1 flex flex-col gap-2.5 border-t border-border pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">{t("detail.alternativeHeading")}</span>
                <StatusBadge status="safe" label={t("status.open")} showIcon={false} />
              </div>

              {nasRoute.openAlternatives.map((alt) => (
                <div
                  key={alt.nasId}
                  className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <Link href={localeHref(locale, `/nas/${alt.nasId}/`)} className="shrink-0">
                      <ProductTile
                        image={getNasImage(alt.nasId)}
                        alt={alt.fullName}
                        fit="contain"
                        sizes="44px"
                        fallbackKind="nas"
                        className="size-11 rounded-lg border border-border/70"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <Link
                          href={localeHref(locale, `/nas/${alt.nasId}/`)}
                          className="break-long-word text-xs font-semibold text-foreground hover:text-brand hover:underline"
                        >
                          {alt.fullName}
                        </Link>
                        <Link
                          href={localeHref(locale, `/nas/${alt.nasId}/`)}
                          className="shrink-0 text-muted-foreground hover:text-foreground"
                          aria-label={alt.fullName}
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                      <p className="break-long-word mt-0.5 line-clamp-2 text-[11px] leading-4 text-muted-foreground">
                        {t(alt.reasonKey, alt.reasonParams)}
                      </p>
                    </div>
                  </div>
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
          <CardDescription className="text-xs">{t("detail.accessoryKitSubheading")}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {/* 1. Safe CMR HDDs (WD Red Plus/Pro CJ prioritized) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <HardDrive className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                {t("detail.accessoryHddLabel")}
              </span>
              {nas.bays_35_sata > 0 && (
                <span className="spec-mono text-[11px] text-muted-foreground">
                  {interpolateTemplate(ui.recommendedQty, { count: nas.bays_35_sata })}
                </span>
              )}
            </div>

            {companionHddOffers.length === 0 ? (
              <p className="rounded-xl border border-border bg-background p-2.5 text-xs text-muted-foreground">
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
                      className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <Link href={localeHref(locale, `/drives/${hdd.id}/`)} className="shrink-0">
                          <ProductTile
                            image={getHddImage(hdd.id)}
                            alt={formatCompactHddName(hdd)}
                            fit="contain"
                            sizes="44px"
                            fallbackKind="hdd"
                            className="size-11 rounded-lg border border-border/70"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <Link
                              href={localeHref(locale, `/drives/${hdd.id}/`)}
                              className="break-long-word text-xs font-semibold text-foreground hover:text-brand hover:underline"
                            >
                              {formatCompactHddName(hdd)}
                            </Link>
                            <StatusBadge status="safe" label="CMR" showIcon={false} className="shrink-0" />
                          </div>
                          <div className="spec-mono mt-0.5 text-[11px] text-muted-foreground">
                            {hdd.model_code} · {hdd.rpm} RPM
                            {hddPrice !== null ? ` · ~${hddPrice}` : ""}
                          </div>
                        </div>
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
              <MemoryStick className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              {t("detail.accessoryRamLabel")}
            </span>

            {recommendedRam === null ? (
              <p className="rounded-xl border border-border bg-background p-2.5 text-xs text-muted-foreground">
                {nas.ram_form_factor === "soldered_only" || ramConstraints.slotsTotal === 0
                  ? ui.solderedOnlyNote
                  : t("buy.ramMaxedNote")}
              </p>
            ) : (
              <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3">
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
                <BatteryCharging className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                {t("detail.accessoryUpsLabel")}
              </span>

              <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3">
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
                    <Badge variant="neutral" className="shrink-0 text-[11px]">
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
