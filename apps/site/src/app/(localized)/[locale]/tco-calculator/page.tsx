import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, createTranslator, isSupportedLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";
import { TcoCalculatorView } from "@/views/tco-calculator-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedTcoCalculatorPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedTcoCalculatorPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/tco-calculator/",
    title: `${t("tco.title")} | ${t("site.name")}`,
    description: t("tco.subtitle"),
  });
}

export default async function LocalizedTcoCalculatorPage({ params }: LocalizedTcoCalculatorPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <TcoCalculatorView locale={locale} />;
}
