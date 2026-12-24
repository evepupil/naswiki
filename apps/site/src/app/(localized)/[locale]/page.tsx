import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NON_DEFAULT_LOCALES, createTranslator, isSupportedLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";
import { HomeView } from "@/views/home-view";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

interface LocalizedHomePageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata({ params }: LocalizedHomePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/",
    title: `${t("site.name")} — ${t("site.tagline")}`,
    description: t("site.description"),
  });
}

export default async function LocalizedHomePage({ params }: LocalizedHomePageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }
  return <HomeView locale={locale} />;
}
