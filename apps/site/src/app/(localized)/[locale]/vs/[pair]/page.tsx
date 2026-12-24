import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { curatedVsItems, getCuratedVsBySlug } from "@/lib/catalog-data";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { VsPairView, buildVsPairMetadata } from "@/views/vs-pair-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string; pair: string }[] {
  return NON_DEFAULT_LOCALES.flatMap((locale) => curatedVsItems.map((item) => ({ locale, pair: item.slug })));
}

interface LocalizedVsPairPageProps {
  readonly params: Promise<{ readonly locale: string; readonly pair: string }>;
}

export async function generateMetadata({ params }: LocalizedVsPairPageProps): Promise<Metadata> {
  const { locale, pair } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const item = getCuratedVsBySlug(pair);
  if (item === undefined) {
    notFound();
  }
  return buildVsPairMetadata(locale, item);
}

export default async function LocalizedVsPairPage({ params }: LocalizedVsPairPageProps) {
  const { locale, pair } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const item = getCuratedVsBySlug(pair);
  if (item === undefined) {
    notFound();
  }
  return <VsPairView locale={locale} item={item} />;
}
