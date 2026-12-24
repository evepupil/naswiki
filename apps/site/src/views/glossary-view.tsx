import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { Badge } from "@/components/ui";
import { GlossaryFilterClient } from "@/features/dynamic-compare/GlossaryFilterClient";
import { glossaryItems } from "@/lib/catalog-data";
import { createTranslator, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildGlossaryMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/glossary/",
    title: `${t("glossary.title")} — ${t("site.name")}`,
    description: t("glossary.subtitle"),
  });
}

export interface GlossaryViewProps {
  readonly locale: Locale;
}

export function GlossaryView({ locale }: GlossaryViewProps) {
  const t = createTranslator(locale);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">
            <BookOpen className="h-3 w-3" aria-hidden="true" />
            <span>{t("nav.glossary")}</span>
          </Badge>
          <span className="spec-mono text-xs text-muted-foreground">{glossaryItems.length}</span>
        </div>
        <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
          {t("glossary.title")}
        </h1>
        <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("glossary.subtitle")}</p>
      </header>

      <GlossaryFilterClient locale={locale} />
    </div>
  );
}
