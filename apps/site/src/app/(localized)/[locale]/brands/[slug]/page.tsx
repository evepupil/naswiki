import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brands, getBrandById } from "@/lib/catalog-data";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { BrandDetailView, buildBrandDetailMetadata } from "@/views/brand-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string; slug: string }[] {
  return NON_DEFAULT_LOCALES.flatMap((locale) => brands.map((brand) => ({ locale, slug: brand.id })));
}

interface LocalizedBrandDetailPageProps {
  readonly params: Promise<{ readonly locale: string; readonly slug: string }>;
}

export async function generateMetadata({ params }: LocalizedBrandDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const brand = getBrandById(slug);
  if (brand === undefined) {
    notFound();
  }
  return buildBrandDetailMetadata(locale, brand);
}

export default async function LocalizedBrandDetailPage({ params }: LocalizedBrandDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const brand = getBrandById(slug);
  if (brand === undefined) {
    notFound();
  }
  return <BrandDetailView locale={locale} brand={brand} />;
}
