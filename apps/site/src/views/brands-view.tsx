import type { Metadata } from "next";
import { ArrowRight, Building2, Globe } from "lucide-react";
import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardFooter, CardHeader, StatusBadge } from "@/components/ui";
import { getBrandDriveLockOverview } from "@/features/dynamic-compare/compare-helpers";
import { brands, getNasModelsByBrand } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildBrandsMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/brands/",
    title: `${t("brands.title")} — ${t("site.name")}`,
    description: t("brands.subtitle"),
  });
}

export interface BrandsViewProps {
  readonly locale: Locale;
}

export function BrandsView({ locale }: BrandsViewProps) {
  const t = createTranslator(locale);

  const sortedBrands = brands.slice().sort((a, b) => {
    const diff = getNasModelsByBrand(b.id).length - getNasModelsByBrand(a.id).length;
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">
            <Building2 className="h-3 w-3" aria-hidden="true" />
            <span>{t("nav.brands")}</span>
          </Badge>
          <span className="spec-mono text-xs text-muted-foreground">{brands.length}</span>
        </div>
        <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
          {t("brands.title")}
        </h1>
        <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("brands.subtitle")}</p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sortedBrands.map((brand) => {
          const models = getNasModelsByBrand(brand.id);
          const lockOverview = getBrandDriveLockOverview(models);
          const countryCodeUpper = brand.country_code.toUpperCase();
          const countryCodeLower = countryCodeUpper.toLowerCase();
          const countryName = t(`countries.${countryCodeUpper}`);
          const lockBadgeLabel =
            lockOverview.status === "safe"
              ? t("status.open")
              : lockOverview.status === "caution"
                ? t("status.conditional")
                : t("status.locked");

          return (
            <Card key={brand.id} variant="interactive" className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={localeHref(locale, `/brands/${brand.id}/`)}
                    className="text-lg font-bold text-foreground hover:text-brand"
                  >
                    {brand.name}
                  </Link>
                  <Link
                    href={localeHref(locale, `/countries/${countryCodeLower}/`)}
                    className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground hover:border-brand hover:text-brand"
                  >
                    <Globe className="h-3 w-3" aria-hidden="true" />
                    <span className="spec-mono">{countryCodeUpper}</span>
                  </Link>
                </div>
                <CardDescription className="text-xs">
                  {t("brands.defaultOs")}: <strong className="text-foreground">{brand.default_os}</strong> ·{" "}
                  {countryName}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral" className="spec-mono">
                    {t("brands.modelCount", { count: models.length })}
                  </Badge>
                  <StatusBadge status={lockOverview.status} label={`${t("catalog.colDriveLock")}: ${lockBadgeLabel}`} />
                </div>
                {brand.notes !== null && (
                  <p className="break-long-word line-clamp-3 text-xs leading-5 text-muted-foreground">{brand.notes}</p>
                )}
              </CardContent>

              <CardFooter>
                <Link
                  href={localeHref(locale, `/brands/${brand.id}/`)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                >
                  <span>{t("screener.actionViewSpecs")}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <a
                  href={brand.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                >
                  {t("brands.officialSite")}
                </a>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
