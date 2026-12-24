import type { Metadata } from "next";
import { DrivesDirectoryClient } from "@/features/nas-directory";
import { createTranslator, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildDrivesDirectoryMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/drives/",
    title: `${t("catalog.drivesTitle")} — ${t("site.name")}`,
    description: t("catalog.drivesSubtitle"),
  });
}

export function DrivesDirectoryView({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="break-long-word text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
          {t("catalog.drivesTitle")}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("catalog.drivesSubtitle")}</p>
      </header>

      <DrivesDirectoryClient locale={locale} />
    </div>
  );
}
