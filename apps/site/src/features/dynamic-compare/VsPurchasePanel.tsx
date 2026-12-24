"use client";

import type { Brand, NasModel, RefHdd } from "@homenas/catalog";
import { routeHddOffers, routeNasOffers } from "@homenas/nas-core";
import { ExternalLink, HardDrive, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, StatusBadge } from "@/components/ui";
import { brandById, nasModels, retailersConfig } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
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
    <section aria-labelledby="vs-purchase-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="vs-purchase-heading" className="text-[18px] leading-[24px] font-bold text-foreground">
            {t("detail.buyChassisHeading", { region })}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("detail.buyChassisNote")}</p>
        </div>
        <Link
          href={localeHref(locale, "/disclosure/")}
          className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-brand hover:underline"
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
          <Card key={nas.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>{nas.full_name}</CardTitle>
                  <CardDescription className="spec-mono text-xs">
                    {t("catalog.colPrice")}: {formatNasPrice(nas, currency, locale)}
                  </CardDescription>
                </div>
                <ShoppingBag className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {route.chassisOffers.slice(0, 3).map((offer) => (
                <a
                  key={offer.retailerId}
                  href={offer.url}
                  target={offer.target}
                  rel={offer.rel}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand hover:text-brand"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate">{offer.retailerName}</span>
                    {offer.isHighCommissionDirect && (
                      <Badge variant="brand" className="text-[11px]">
                        {t("detail.officialStore")}
                      </Badge>
                    )}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand">
                    <span>{t("detail.checkLatestPrice")}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </a>
              ))}
              <Link
                href={localeHref(locale, `/nas/${nas.id}/`)}
                className="mt-1 text-xs font-medium text-brand hover:underline"
              >
                {t("screener.actionViewSpecs")} →
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tier 2: WD Red Plus CMR Companion Drives */}
      {hddRoutes.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-brand" aria-hidden="true" />
                <CardTitle>{t("detail.accessoryKitHeading")}</CardTitle>
              </div>
              <StatusBadge status="safe" label={t("detail.wdRedPlusBadge")} />
            </div>
            <CardDescription>{t("detail.accessoryKitSubheading")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {hddRoutes.map(({ hdd, route }) => {
                const topOffer = route.offers[0];
                if (route.suppressedForSafety || topOffer === undefined) {
                  return null;
                }
                return (
                  <div
                    key={hdd.id}
                    className="flex flex-col justify-between gap-3 rounded-[var(--radius-card)] border border-border bg-background p-3.5"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {hdd.brand} {hdd.series} {hdd.capacity_tb}TB
                        </span>
                        <Badge variant="safe">CMR</Badge>
                      </div>
                      <span className="spec-mono text-xs text-muted-foreground">
                        {hdd.model_code} · {hdd.rpm} RPM · {hdd.power_idle_w.toFixed(1)}W idle
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={topOffer.url}
                        target={topOffer.target}
                        rel={topOffer.rel}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground transition-[filter] duration-150 hover:brightness-92"
                      >
                        <span>{topOffer.retailerName}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      <Link
                        href={localeHref(locale, `/drives/${hdd.id}/`)}
                        className="text-xs font-medium text-muted-foreground hover:text-brand"
                      >
                        {t("screener.actionViewSpecs")}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
