import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, createTranslator, isSupportedLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";
import { MigrationView } from "@/views/migration-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedMigrationPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedMigrationPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/migration/",
    title: `${t("migration.title")} — ${t("site.name")}`,
    description: t("migration.subtitle"),
  });
}

export default async function LocalizedMigrationPage({ params }: LocalizedMigrationPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <MigrationView locale={locale} />;
}
