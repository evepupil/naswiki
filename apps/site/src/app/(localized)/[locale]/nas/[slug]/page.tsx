import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { nasModels } from "@/lib/catalog-data";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { NasDetailView, buildNasDetailMetadata } from "@/views/nas-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string; slug: string }[] {
  const params: { locale: string; slug: string }[] = [];
  for (const locale of NON_DEFAULT_LOCALES) {
    for (const nas of nasModels) {
      params.push({ locale, slug: nas.id });
    }
  }
  return params;
}

interface LocalizedNasDetailPageProps {
  readonly params: Promise<{ readonly locale: string; readonly slug: string }>;
}

export async function generateMetadata({ params }: LocalizedNasDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return buildNasDetailMetadata(locale, slug);
}

export default async function LocalizedNasDetailPage({ params }: LocalizedNasDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <NasDetailView locale={locale} slug={slug} />;
}
