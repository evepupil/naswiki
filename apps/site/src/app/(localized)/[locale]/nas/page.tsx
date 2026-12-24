import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { NasDirectoryView, buildNasDirectoryMetadata } from "@/views/nas-directory-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedNasDirectoryPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedNasDirectoryPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return buildNasDirectoryMetadata(locale);
}

export default async function LocalizedNasDirectoryPage({ params }: LocalizedNasDirectoryPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <NasDirectoryView locale={locale} />;
}
