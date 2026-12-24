import type { Metadata } from "next";
import { ArrowRight, Globe } from "lucide-react";
import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui";
import { getBrandsByCountry, getCountryCodes, getNasModelsByBrand } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildCountriesMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/countries/",
    title: `${t("countries.title")} — ${t("site.name")}`,
    description: t("countries.subtitle"),
  });
}

export interface CountriesViewProps {
  readonly locale: Locale;
}

export function CountriesView({ locale }: CountriesViewProps) {
  const t = createTranslator(locale);
  const countryCodes = getCountryCodes();

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">
            <Globe className="h-3 w-3" aria-hidden="true" />
            <span>{t("nav.countries")}</span>
          </Badge>
          <span className="spec-mono text-xs text-muted-foreground">{countryCodes.length}</span>
        </div>
        <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
          {t("countries.title")}
        </h1>
        <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("countries.subtitle")}</p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {countryCodes.map((upperCode) => {
          const lowerCode = upperCode.toLowerCase();
          const countryName = t(`countries.${upperCode}`);
          const countryBrands = getBrandsByCountry(upperCode);
          const totalModels = countryBrands.reduce((sum, brand) => sum + getNasModelsByBrand(brand.id).length, 0);

          return (
            <Card key={upperCode} variant="interactive" className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={localeHref(locale, `/countries/${lowerCode}/`)}
                    className="text-xl font-bold text-foreground hover:text-brand"
                  >
                    {countryName}
                  </Link>
                  <Badge variant="outline" className="spec-mono">
                    {upperCode}
                  </Badge>
                </div>
                <CardDescription className="spec-mono text-xs">
                  {countryBrands.length} {t("nav.brands")} · {t("brands.modelCount", { count: totalModels })}
                </CardDescription>
              </CardHeader>

              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {countryBrands.map((brand) => (
                    <Link
                      key={brand.id}
                      href={localeHref(locale, `/brands/${brand.id}/`)}
                      className="rounded-[var(--radius-pill)] border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-brand hover:text-brand"
                    >
                      {brand.name}
                    </Link>
                  ))}
                </div>
              </CardContent>

              <CardFooter>
                <Link
                  href={localeHref(locale, `/countries/${lowerCode}/`)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                >
                  <span>
                    {countryName} — {t("brands.modelCount", { count: totalModels })}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
