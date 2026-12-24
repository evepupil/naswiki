"use client";

import type { Brand, NasModel, RefHdd } from "@homenas/catalog";
import { routeHddOffers, routeNasOffers } from "@homenas/nas-core";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { ProductTile, SectionHeading } from "@/components/catalog";
import { StatusBadge } from "@/components/ui";
import { brandById, nasModels, retailersConfig } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getHddImage, getNasImage } from "@/lib/media";
import { usePreferences } from "@/lib/preferences-context";
import { formatNasPrice } from "./compare-helpers";

export interface VsPurchasePanelProps {
  readonly locale: Locale;
  readonly nasA: NasModel;
  readonly brandA: Brand;
  readonly nasB: NasModel;
  readonly brandB: Brand;
  readonly companionHdds: readonly RefHdd[];
}

function shortenRetailerLabel(name: string): string {
  return name
    .replace(/\s+NAS\s+Official\s+Store$/i, " Store")
    .replace(/\s+Official\s+Store$/i, " Store")
    .replace(/\s+Direct\s+Store$/i, " Store");
}

export function VsPurchasePanel({ locale, nasA, brandA, nasB, brandB, companionHdds }: VsPurchasePanelProps) {
  const t = useMemo(() => createTranslator(locale), [locale]);
  const { region, currency } = usePreferences();

  const routeA = useMemo(
    () =>
      routeNasOffers(nasA, brandA, retailersConfig, region, {
        catalogModels: nasModels,
        brandsById: brandById,
        maxAlternatives: 1,
      }),
    [nasA, brandA, region],
  );

  const routeB = useMemo(
    () =>
      routeNasOffers(nasB, brandB, retailersConfig, region, {
        catalogModels: nasModels,
        brandsById: brandById,
        maxAlternatives: 1,
      }),
    [nasB, brandB, region],
  );

  const hddRoutes = useMemo(
    () =>
      companionHdds.map((hdd) => ({
        hdd,
        route: routeHddOffers(hdd, retailersConfig, region),
      })),
    [companionHdds, region],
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
                  <span className="whitespace-nowrap">{shortenRetailerLabel(offer.retailerName)}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-foreground">
                    <span>Check price</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </span>
                </a>
              ))}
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
                      <span>{shortenRetailerLabel(topOffer.retailerName)}</span>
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
