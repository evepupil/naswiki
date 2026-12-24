import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Card, CardContent } from "@/components/ui";
import { NasDirectoryClient } from "@/features/nas-directory";
import { brands, nasModels } from "@/lib/catalog-data";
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
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="spec-mono">
            {t("home.statModels", { count: nasModels.length })}
          </Badge>
          <Badge variant="neutral" className="spec-mono">
            {brands.length} {t("nav.brands")}
          </Badge>
        </div>
        <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
          {t("catalog.nasTitle")}
        </h1>
        <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("catalog.nasSubtitle")}</p>
      </header>

      <Suspense
        fallback={
          <Card variant="panel">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">{t("shell.loading")}</CardContent>
          </Card>
        }
      >
        <NasDirectoryClient locale={locale} />
      </Suspense>
    </div>
  );
}
