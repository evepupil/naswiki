import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { GlossaryView, buildGlossaryMetadata } from "@/views/glossary-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedGlossaryPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedGlossaryPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return buildGlossaryMetadata(locale);
}

export default async function LocalizedGlossaryPage({ params }: LocalizedGlossaryPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <GlossaryView locale={locale} />;
}
