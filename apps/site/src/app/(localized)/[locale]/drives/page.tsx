import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { DrivesDirectoryView, buildDrivesDirectoryMetadata } from "@/views/drives-directory-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedDrivesDirectoryPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedDrivesDirectoryPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return buildDrivesDirectoryMetadata(locale);
}

export default async function LocalizedDrivesDirectoryPage({ params }: LocalizedDrivesDirectoryPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <DrivesDirectoryView locale={locale} />;
}
