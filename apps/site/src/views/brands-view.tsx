import type { Brand } from "@homenas/catalog";
import type { Metadata } from "next";
import { BrandShowcaseCard, SectionHeading } from "@/components/catalog";
import { getBrandsByCountry, getCountryCodes, getNasModelsByBrand } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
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

function spanOf(count: number): { readonly block: string; readonly grid: string } {
  if (count >= 4) {
    return {
      block: "sm:col-span-2 lg:col-span-3 xl:col-span-4",
      grid: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
    };
  }
  if (count === 3) {
    return {
      block: "sm:col-span-2 lg:col-span-3",
      grid: "sm:grid-cols-2 lg:grid-cols-3",
    };
  }
  if (count === 2) {
    return {
      block: "sm:col-span-2",
      grid: "sm:grid-cols-2",
    };
  }
  return { block: "", grid: "" };
}

export function BrandsView({ locale }: BrandsViewProps) {
  const t = createTranslator(locale);

  const countryGroups = getCountryCodes()
    .map((upperCode) => {
      const countryBrands: readonly Brand[] = getBrandsByCountry(upperCode)
        .slice()
        .sort(
          (a, b) => getNasModelsByBrand(b.id).length - getNasModelsByBrand(a.id).length || a.name.localeCompare(b.name),
        );
      const totalModels = countryBrands.reduce((sum, b) => sum + getNasModelsByBrand(b.id).length, 0);
      return {
        upperCode,
        lowerCode: upperCode.toLowerCase(),
        countryName: t(`countries.${upperCode}`),
        brands: countryBrands,
        totalModels,
      };
    })
    .filter((group) => group.brands.length > 0)
    .sort((a, b) => b.totalModels - a.totalModels || a.countryName.localeCompare(b.countryName));

  return (
    <div className="flex flex-col gap-8 pb-8">
      <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
        {t("brands.title")}
      </h1>

      <div className="grid grid-flow-row-dense grid-cols-1 gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {countryGroups.map((group) => {
          const span = spanOf(group.brands.length);
          const headingId = `brands-country-${group.lowerCode}`;
          return (
            <section key={group.upperCode} aria-labelledby={headingId} className={cn("min-w-0", span.block)}>
              <SectionHeading
                id={headingId}
                title={group.countryName}
                href={localeHref(locale, `/countries/${group.lowerCode}/`)}
              />
              <ul className={cn("mt-4 grid grid-cols-1 gap-x-5 gap-y-9", span.grid)}>
                {group.brands.map((brand) => (
                  <li key={brand.id}>
                    <BrandShowcaseCard
                      brand={brand}
                      locale={locale}
                      products={getNasModelsByBrand(brand.id)}
                      headingLevel="h3"
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
