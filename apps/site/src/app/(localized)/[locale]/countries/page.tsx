import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { CountriesView, buildCountriesMetadata } from "@/views/countries-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedCountriesPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedCountriesPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return buildCountriesMetadata(locale);
}

export default async function LocalizedCountriesPage({ params }: LocalizedCountriesPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <CountriesView locale={locale} />;
}
