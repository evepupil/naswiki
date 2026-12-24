import type { Metadata } from "next";
import { ArrowRight, ArrowRightLeft } from "lucide-react";
import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { DynamicCompareClient } from "@/features/dynamic-compare/DynamicCompareClient";
import { curatedVsItems } from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildCompareMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/compare/",
    title: `${t("compare.title")} — ${t("site.name")}`,
    description: t("compare.subtitle"),
  });
}

export interface CompareViewProps {
  readonly locale: Locale;
}

export function CompareView({ locale }: CompareViewProps) {
  const t = createTranslator(locale);

  return (
    <div className="flex flex-col gap-8">
      {/* Page Header */}
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">
            <ArrowRightLeft className="h-3 w-3" aria-hidden="true" />
            <span>{t("nav.compare")}</span>
          </Badge>
          <span className="spec-mono text-xs text-muted-foreground">2–4 NAS</span>
        </div>
        <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
          {t("compare.title")}
        </h1>
        <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("compare.subtitle")}</p>
      </header>

      {/* Interactive 2-4 Model Dynamic Compare Workbench */}
      <DynamicCompareClient locale={locale} />

      {/* Curated Whitelist Matchups Directory */}
      <section aria-labelledby="curated-vs-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="curated-vs-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
            {t("home.matchupsHeading")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("home.matchupsSubheading")}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {curatedVsItems.map((item) => {
            const title = pickLocalizedText(item.titles, locale);
            const summary = pickLocalizedText(item.summaries, locale);
            return (
              <Link
                key={item.slug}
                href={localeHref(locale, `/vs/${item.slug}/`)}
                className="group block focus-visible:rounded-[var(--radius-card)]"
              >
                <Card variant="interactive" className="flex h-full flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="neutral" className="text-[11px]">
                        {item.category}
                      </Badge>
                      <ArrowRight
                        className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand"
                        aria-hidden="true"
                      />
                    </div>
                    <CardTitle className="mt-1 group-hover:text-brand">{title}</CardTitle>
                    <CardDescription className="line-clamp-2">{summary}</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="break-long-word rounded-[var(--radius-sm)] bg-secondary px-2.5 py-1.5 text-[11px] leading-4 text-muted-foreground">
                      {item.highlight_reason}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
