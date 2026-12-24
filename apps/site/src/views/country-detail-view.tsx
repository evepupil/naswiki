import type { Metadata } from "next";
import Link from "next/link";
import { BrandAvatar, NasProductCard, SectionHeading } from "@/components/catalog";
import { getBrandsByCountry, getNasModelsByBrand } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getBrandIcon, getNasImage } from "@/lib/media";
import { buildPageMetadata } from "@/lib/metadata";

export function buildCountryDetailMetadata(locale: Locale, countryCode: string): Metadata {
  const t = createTranslator(locale);
  const upperCode = countryCode.toUpperCase();
  const lowerCode = upperCode.toLowerCase();
  const countryName = t(`countries.${upperCode}`);
  return buildPageMetadata({
    locale,
    pathname: `/countries/${lowerCode}/`,
    title: `${countryName} (${upperCode}) ${t("brands.title")} — ${t("site.name")}`,
    description: `${countryName} — ${t("countries.subtitle")}`,
  });
}

export interface CountryDetailViewProps {
  readonly locale: Locale;
  readonly countryCode: string;
}

export function CountryDetailView({ locale, countryCode }: CountryDetailViewProps) {
  const t = createTranslator(locale);
  const upperCode = countryCode.toUpperCase();
  const countryName = t(`countries.${upperCode}`);
  const countryBrands = getBrandsByCountry(upperCode)
    .slice()
    .sort(
      (a, b) => getNasModelsByBrand(b.id).length - getNasModelsByBrand(a.id).length || a.name.localeCompare(b.name),
    );

  const models = countryBrands
    .flatMap((brand) => getNasModelsByBrand(brand.id))
    .sort((a, b) => {
      const aCur = a.status === "current" ? 0 : 1;
      const bCur = b.status === "current" ? 0 : 1;
      if (aCur !== bCur) {
        return aCur - bCur;
      }
      const aImg = getNasImage(a.id) !== null ? 0 : 1;
      const bImg = getNasImage(b.id) !== null ? 0 : 1;
      if (aImg !== bImg) {
        return aImg - bImg;
      }
      return b.release_year - a.release_year || a.full_name.localeCompare(b.full_name);
    });

  return (
    <div className="flex flex-col gap-8 pb-8">
      {/* Breadcrumb + Country Heading + Brand Avatar Pills (wiki-tpl country-page layout) */}
      <div>
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href={localeHref(locale, "/countries/")} className="hover:text-foreground hover:underline">
                {t("nav.countries")}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-foreground">
              {countryName}
            </li>
          </ol>
        </nav>

        <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
          {countryName}
        </h1>

        <ul className="mt-4 flex flex-wrap gap-2">
          {countryBrands.map((brand) => (
            <li key={brand.id}>
              <Link
                href={localeHref(locale, `/brands/${brand.id}/`)}
                className="flex h-11 items-center gap-2 rounded-full border border-input bg-card pr-4 pl-1.5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
              >
                <BrandAvatar name={brand.name} icon={getBrandIcon(brand.id)} className="size-8 text-xs" />
                <span>{brand.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Country NAS Models Grid */}
      <section aria-labelledby="country-models-heading" className="flex flex-col gap-5">
        <SectionHeading id="country-models-heading" title={t("brands.modelCount", { count: models.length })} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {models.map((nas, idx) => (
            <NasProductCard
              key={nas.id}
              nas={nas}
              locale={locale}
              badge={nas.form_factor === "all_flash" || nas.bays_35_sata === 0 ? "All-Flash" : null}
              priority={idx < 5}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
