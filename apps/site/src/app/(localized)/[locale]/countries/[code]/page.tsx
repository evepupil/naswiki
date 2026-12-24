import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBrandsByCountry, getCountryCodes } from "@/lib/catalog-data";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { CountryDetailView, buildCountryDetailMetadata } from "@/views/country-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string; code: string }[] {
  const codes = getCountryCodes().map((code) => code.toLowerCase());
  return NON_DEFAULT_LOCALES.flatMap((locale) => codes.map((code) => ({ locale, code })));
}

interface LocalizedCountryDetailPageProps {
  readonly params: Promise<{ readonly locale: string; readonly code: string }>;
}

export async function generateMetadata({ params }: LocalizedCountryDetailPageProps): Promise<Metadata> {
  const { locale, code } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  if (getBrandsByCountry(code).length === 0) {
    notFound();
  }
  return buildCountryDetailMetadata(locale, code);
}

export default async function LocalizedCountryDetailPage({ params }: LocalizedCountryDetailPageProps) {
  const { locale, code } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  if (getBrandsByCountry(code).length === 0) {
    notFound();
  }
  return <CountryDetailView locale={locale} countryCode={code} />;
}
