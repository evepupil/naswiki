import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, createTranslator, isSupportedLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";
import { ScreenerView } from "@/views/screener-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedScreenerPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedScreenerPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/screener/",
    title: `${t("screener.title")} — ${t("site.name")}`,
    description: t("screener.subtitle"),
  });
}

export default async function LocalizedScreenerPage({ params }: LocalizedScreenerPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <ScreenerView locale={locale} />;
}
