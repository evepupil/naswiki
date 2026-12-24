import type { NasModel } from "@homenas/catalog";
import type { Metadata } from "next";
import { CountryShowcaseCard, type ImageStripItem } from "@/components/catalog";
import { getBrandsByCountry, getCountryCodes, getNasModelsByBrand } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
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

function pickCountryStrip(countryCode: string): readonly ImageStripItem[] {
  const countryBrands = getBrandsByCountry(countryCode);
  const picked: NasModel[] = [];
  const used = new Set<string>();

  for (const brand of countryBrands) {
    const best = getNasModelsByBrand(brand.id)
      .slice()
      .sort((a, b) => {
        const aImg = getNasImage(a.id) !== null ? 0 : 1;
        const bImg = getNasImage(b.id) !== null ? 0 : 1;
        if (aImg !== bImg) {
          return aImg - bImg;
        }
        return b.release_year - a.release_year;
      })[0];
    if (best !== undefined && !used.has(best.id)) {
      picked.push(best);
      used.add(best.id);
    }
    if (picked.length >= 3) {
      break;
    }
  }

  if (picked.length < 3) {
    const rest = countryBrands
      .flatMap((brand) => getNasModelsByBrand(brand.id))
      .sort((a, b) => {
        const aImg = getNasImage(a.id) !== null ? 0 : 1;
        const bImg = getNasImage(b.id) !== null ? 0 : 1;
        if (aImg !== bImg) {
          return aImg - bImg;
        }
        return b.release_year - a.release_year;
      });
    for (const model of rest) {
      if (!used.has(model.id)) {
        picked.push(model);
        used.add(model.id);
      }
      if (picked.length >= 3) {
        break;
      }
    }
  }

  return picked.map((nas) => ({
    id: nas.id,
    image: getNasImage(nas.id),
    label: nas.model_name,
  }));
}

export function CountriesView({ locale }: CountriesViewProps) {
  const t = createTranslator(locale);

  const countries = getCountryCodes()
    .map((upperCode) => {
      const lowerCode = upperCode.toLowerCase();
      const countryName = t(`countries.${upperCode}`);
      const countryBrands = getBrandsByCountry(upperCode);
      const totalModels = countryBrands.reduce((sum, brand) => sum + getNasModelsByBrand(brand.id).length, 0);
      return {
        upperCode,
        lowerCode,
        countryName,
        brandNames: countryBrands.map((b) => b.name),
        totalModels,
        showcaseItems: pickCountryStrip(upperCode),
      };
    })
    .filter((entry) => entry.totalModels > 0)
    .sort((a, b) => b.totalModels - a.totalModels || a.countryName.localeCompare(b.countryName));

  return (
    <div className="flex flex-col gap-8 pb-8">
      <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
        {t("countries.title")}
      </h1>

      <div className="grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
        {countries.map((entry) => (
          <CountryShowcaseCard
            key={entry.upperCode}
            countryCode={entry.upperCode}
            countryName={entry.countryName}
            href={localeHref(locale, `/countries/${entry.lowerCode}/`)}
            modelCount={entry.totalModels}
            brandNames={entry.brandNames}
            showcaseItems={entry.showcaseItems}
            subtitle={`${t("brands.modelCount", { count: entry.totalModels })} · ${entry.brandNames.join(", ")}`}
            headingLevel="h2"
          />
        ))}
      </div>
    </div>
  );
}
