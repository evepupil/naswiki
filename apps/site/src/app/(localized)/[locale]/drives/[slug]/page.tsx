import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { refHdds } from "@/lib/catalog-data";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { DriveDetailView, buildDriveDetailMetadata } from "@/views/drive-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string; slug: string }[] {
  const params: { locale: string; slug: string }[] = [];
  for (const locale of NON_DEFAULT_LOCALES) {
    for (const hdd of refHdds) {
      params.push({ locale, slug: hdd.id });
    }
  }
  return params;
}

interface LocalizedDriveDetailPageProps {
  readonly params: Promise<{ readonly locale: string; readonly slug: string }>;
}

export async function generateMetadata({ params }: LocalizedDriveDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return buildDriveDetailMetadata(locale, slug);
}

export default async function LocalizedDriveDetailPage({ params }: LocalizedDriveDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <DriveDetailView locale={locale} slug={slug} />;
}
