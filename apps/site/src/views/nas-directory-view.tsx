import type { Metadata } from "next";
import { Suspense } from "react";
import { NasDirectoryClient } from "@/features/nas-directory";
import { createTranslator, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildNasDirectoryMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/nas/",
    title: `${t("catalog.nasTitle")} — ${t("site.name")}`,
    description: t("catalog.nasSubtitle"),
  });
}

export function NasDirectoryView({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
        {t("catalog.nasTitle")}
      </h1>

      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-card py-12 text-center text-sm text-muted-foreground">
            {t("shell.loading")}
          </div>
        }
      >
        <NasDirectoryClient locale={locale} />
      </Suspense>
    </div>
  );
}
