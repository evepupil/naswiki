import type { Metadata } from "next";
import { MemoryDirectoryClient } from "@/features/nas-directory";
import { createTranslator, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildMemoryDirectoryMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/memory/",
    title: `${t("catalog.memoryTitle")} — ${t("site.name")}`,
    description: t("catalog.memorySubtitle"),
  });
}

export function MemoryDirectoryView({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="break-long-word text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
          {t("catalog.memoryTitle")}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("catalog.memorySubtitle")}</p>
      </header>

      <MemoryDirectoryClient locale={locale} />
    </div>
  );
}
