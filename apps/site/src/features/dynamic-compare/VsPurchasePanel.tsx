"use client";

import type { Brand, NasModel, RefHdd } from "@homenas/catalog";
import { routeHddOffers, routeNasOffers } from "@homenas/nas-core";
import { ArrowUpRight, Info } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { ProductTile } from "@/components/catalog/ProductTile";
import { SectionHeading } from "@/components/catalog/SectionHeading";
import { StatusBadge } from "@/components/ui";
import { getAffiliateEnvTags, isEuOrUkRegion } from "@/lib/affiliate-config";
import { brandById, nasModels } from "@/lib/catalog-data";
import { retailersConfig } from "@/lib/commercial-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getHddImage, getNasImage } from "@/lib/media";
import { usePreferences } from "@/lib/preferences-context";
import { tWithFallback, type LocalizedFallbackMap } from "../shared/t-fallback";
import { formatNasPrice } from "./compare-helpers";
import { shortenRetailerDisplayName } from "./compare-pure";

export interface VsPurchasePanelProps {
  readonly locale: Locale;
  readonly nasA: NasModel;
  readonly brandA: Brand;
  readonly nasB: NasModel;
  readonly brandB: Brand;
  readonly companionHdds: readonly RefHdd[];
}

const CHECK_PRICE_FALLBACKS: LocalizedFallbackMap = {
  en: "Check price",
  de: "Preis prüfen",
  ja: "価格を見る",
  fr: "Voir le prix",
  es: "Ver precio",
  zh: "查看价格",
};

const EU_UK_VAT_FALLBACKS: LocalizedFallbackMap = {
  en: "EU/UK prices usually include VAT; check shipping origin for cross-border duties.",
  de: "EU/UK-Preise enthalten i. d. R. MwSt.; bei Versand aus Drittländern Zoll beachten.",
  ja: "EU・英国向け価格は通常 VAT 込みですが、越境配送時の関税・送料をご確認ください。",
  fr: "Les prix UE/UK incluent généralement la TVA ; vérifiez l'entrepôt d'expédition.",
  es: "Los precios en UE/UK suelen incluir IVA; comprueba el almacén de envío.",
  zh: "欧盟/英国地区售价通常含增值税（VAT），跨境发货请注意运费与关税说明。",
};

const ALT_REASON_FALLBACKS: LocalizedFallbackMap = {
  en: "{bays}-bay {brand} alternative with open SATA/M.2 slots and {lanGbps}GbE",
  de: "{bays}-Bay-Alternative von {brand} mit offenen SATA-/M.2-Slots und {lanGbps}GbE",
  ja: "SATA・M.2 制限なしの {bays}ベイ {brand} 候補（{lanGbps}GbE 搭載）",
  fr: "Alternative {brand} {bays} baies sans verrou SATA/M.2 avec {lanGbps}GbE",
  es: "Alternativa {brand} de {bays} bahías sin bloqueo SATA/M.2 y {lanGbps}GbE",
  zh: "{bays} 盘位 {brand} 机型，SATA 与 M.2 均无盘锁，配 {lanGbps}GbE 网口",
};

export function VsPurchasePanel({ locale, nasA, brandA, nasB, brandB, companionHdds }: VsPurchasePanelProps) {
  const t = useMemo(() => createTranslator(locale), [locale]);
  const { region, currency } = usePreferences();
  const envTags = useMemo(() => getAffiliateEnvTags(), []);
  const showVatNotice = isEuOrUkRegion(region);
  const checkPriceLabel = tWithFallback(t, locale, "buy.checkPrice", CHECK_PRICE_FALLBACKS);

  const routeA = useMemo(
    () =>
      routeNasOffers(nasA, brandA, retailersConfig, region, {
        envTags,
        catalogModels: nasModels,
        brandsById: brandById,
        maxAlternatives: 1,
      }),
    [nasA, brandA, region, envTags],
  );

  const routeB = useMemo(
    () =>
      routeNasOffers(nasB, brandB, retailersConfig, region, {
        envTags,
        catalogModels: nasModels,
        brandsById: brandById,
        maxAlternatives: 1,
      }),
    [nasB, brandB, region, envTags],
  );

  const hddRoutes = useMemo(
    () =>
      companionHdds.map((hdd) => ({
        hdd,
        route: routeHddOffers(hdd, retailersConfig, region, { envTags }),
      })),
    [companionHdds, region, envTags],
  );

  return (
    <section aria-labelledby="vs-purchase-heading" className="flex flex-col gap-4 border-t border-border pt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <SectionHeading id="vs-purchase-heading" title={t("detail.buyChassisHeading", { region })} />
          <p className="mt-0.5 text-xs text-muted-foreground">{t("detail.buyChassisNote")}</p>
        </div>
        <Link
          href={localeHref(locale, "/disclosure/")}
          className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          {t("shell.footerDisclosure")}
        </Link>
      </div>

      {showVatNotice ? (
        <p className="flex items-start gap-1.5 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{tWithFallback(t, locale, "buy.euUkVatNotice", EU_UK_VAT_FALLBACKS)}</span>
        </p>
      ) : null}

      {/* Tier 1: Chassis A & Chassis B */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { nas: nasA, route: routeA },
          { nas: nasB, route: routeB },
        ].map(({ nas, route }) => (
          <div key={nas.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-3">
              <ProductTile
                image={getNasImage(nas.id)}
                fit="contain"
                alt=""
                sizes="44px"
                fallbackKind="nas"
                className="size-11 shrink-0 rounded-lg border border-border"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-semibold text-foreground">{nas.full_name}</h3>
                <p className="spec-mono text-xs text-muted-foreground">
                  {t("catalog.colPrice")}: {formatNasPrice(nas, currency, locale)}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {route.chassisOffers.slice(0, 3).map((offer) => (
                <a
                  key={offer.retailerId}
                  href={offer.url}
                  target={offer.target}
                  rel={offer.rel}
                  className="flex items-center justify-between gap-2 rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
                >
                  <span className="truncate">{shortenRetailerDisplayName(offer.retailerName)}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-foreground">
                    <span>{checkPriceLabel}</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </span>
                </a>
              ))}

              {route.openAlternatives.length > 0 ? (
                <div className="mt-1 flex flex-col gap-1.5 rounded-lg border border-border bg-background/70 p-2.5">
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {t("detail.alternativeHeading")}
                  </span>
                  {route.openAlternatives.map((alt) => (
                    <div key={alt.nasId} className="flex flex-col gap-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={localeHref(locale, `/nas/${alt.nasId}/`)}
                          className="font-semibold text-foreground hover:text-brand hover:underline"
                        >
                          {alt.fullName}
                        </Link>
                        {alt.primaryOffer !== null ? (
                          <a
                            href={alt.primaryOffer.url}
                            target={alt.primaryOffer.target}
                            rel={alt.primaryOffer.rel}
                            className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-brand hover:underline"
                          >
                            <span>{shortenRetailerDisplayName(alt.primaryOffer.retailerName)}</span>
                            <ArrowUpRight className="size-3" aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                      <p className="text-[11px] leading-4 text-muted-foreground">
                        {tWithFallback(t, locale, alt.reasonKey, ALT_REASON_FALLBACKS, alt.reasonParams)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              <Link
                href={localeHref(locale, `/nas/${nas.id}/`)}
                className="mt-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                {t("screener.actionViewSpecs")} →
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Tier 2: WD Red Plus CMR Companion Drives */}
      {hddRoutes.length > 0 ? (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-foreground">{t("detail.accessoryKitHeading")}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{t("detail.accessoryKitSubheading")}</p>
            </div>
            <StatusBadge status="safe" label={t("detail.wdRedPlusBadge")} />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {hddRoutes.map(({ hdd, route }) => {
              const topOffer = route.offers[0];
              if (route.suppressedForSafety || topOffer === undefined) {
                return null;
              }
              return (
                <div
                  key={hdd.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                >
                  <div className="flex items-start gap-2.5">
                    <ProductTile
                      image={getHddImage(hdd.id)}
                      fit="contain"
                      alt=""
                      sizes="44px"
                      fallbackKind="hdd"
                      className="size-11 shrink-0 rounded-lg border border-border"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-foreground">
                        {hdd.brand} {hdd.series} {hdd.capacity_tb}TB
                      </div>
                      <span className="spec-mono block truncate text-xs text-muted-foreground">
                        {hdd.model_code} · {hdd.rpm} RPM
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={topOffer.url}
                      target={topOffer.target}
                      rel={topOffer.rel}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-input bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-foreground"
                    >
                      <span>{shortenRetailerDisplayName(topOffer.retailerName)}</span>
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </a>
                    <Link
                      href={localeHref(locale, `/drives/${hdd.id}/`)}
                      className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                    >
                      {t("screener.actionViewSpecs")}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
