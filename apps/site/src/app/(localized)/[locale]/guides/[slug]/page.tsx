import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGuideBySlug, guides } from "@/lib/catalog-data";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { GuideDetailView, buildGuideDetailMetadata } from "@/views/guide-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string; slug: string }[] {
  return NON_DEFAULT_LOCALES.flatMap((locale) => guides.map((guide) => ({ locale, slug: guide.slug })));
}

interface LocalizedGuideDetailPageProps {
  readonly params: Promise<{ readonly locale: string; readonly slug: string }>;
}

export async function generateMetadata({ params }: LocalizedGuideDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const guide = getGuideBySlug(slug);
  if (guide === undefined) {
    notFound();
  }
  return buildGuideDetailMetadata(locale, guide);
}

export default async function LocalizedGuideDetailPage({ params }: LocalizedGuideDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const guide = getGuideBySlug(slug);
  if (guide === undefined) {
    notFound();
  }
  return <GuideDetailView locale={locale} guide={guide} />;
}
