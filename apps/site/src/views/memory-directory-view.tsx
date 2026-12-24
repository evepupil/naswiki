import type { Metadata } from "next";
import { Badge, StatusBadge } from "@/components/ui";
import { MemoryDirectoryClient } from "@/features/nas-directory";
import { refRamModules } from "@/lib/catalog-data";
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
  const eccCount = refRamModules.filter((r) => r.ecc).length;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="spec-mono">
            {t("catalog.resultsCount", { count: refRamModules.length })}
          </Badge>
          <StatusBadge status="safe" label={`${String(eccCount)} ECC`} />
        </div>
        <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
          {t("catalog.memoryTitle")}
        </h1>
        <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("catalog.memorySubtitle")}</p>
      </header>

      <MemoryDirectoryClient locale={locale} />
    </div>
  );
}
