import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { LocaleLangSync, SiteShell } from "@/components/shell";
import { NON_DEFAULT_LOCALES, getLocaleMeta, isSupportedLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams(): { locale: string }[] {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

export interface LocalizedLayoutProps {
  readonly children: ReactNode;
  readonly params: Promise<{ readonly locale: string }>;
}

export default async function LocalizedLayout({ children, params }: LocalizedLayoutProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") {
    notFound();
  }

  const meta = getLocaleMeta(locale);

  return (
    <div lang={meta.bcp47} className="flex min-h-dvh flex-col">
      <LocaleLangSync lang={meta.bcp47} />
      <SiteShell locale={locale}>{children}</SiteShell>
    </div>
  );
}
