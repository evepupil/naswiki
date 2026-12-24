import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { BrandsView, buildBrandsMetadata } from "@/views/brands-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedBrandsPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedBrandsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return buildBrandsMetadata(locale);
}

export default async function LocalizedBrandsPage({ params }: LocalizedBrandsPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <BrandsView locale={locale} />;
}
