import type { Metadata } from "next";
import { ArrowRight, BookMarked, Clock } from "lucide-react";
import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui";
import { guides } from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildGuidesMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/guides/",
    title: `${t("guides.title")} — ${t("site.name")}`,
    description: t("guides.subtitle"),
  });
}

export interface GuidesViewProps {
  readonly locale: Locale;
}

function getToolLabel(path: string, t: ReturnType<typeof createTranslator>): string {
  switch (path) {
    case "/screener/":
      return t("nav.screener");
    case "/tco-calculator/":
      return t("nav.tco");
    case "/migration/":
      return t("nav.migration");
    case "/drives/":
      return t("nav.drives");
    case "/compare/":
      return t("nav.compare");
    default:
      return path;
  }
}

export function GuidesView({ locale }: GuidesViewProps) {
  const t = createTranslator(locale);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">
            <BookMarked className="h-3 w-3" aria-hidden="true" />
            <span>{t("nav.guides")}</span>
          </Badge>
          <span className="spec-mono text-xs text-muted-foreground">{guides.length}</span>
        </div>
        <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
          {t("guides.title")}
        </h1>
        <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("guides.subtitle")}</p>
      </header>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {guides.map((guide) => {
          const title = pickLocalizedText(guide.titles, locale);
          const summary = pickLocalizedText(guide.summaries, locale);

          return (
            <Card key={guide.slug} variant="interactive" className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="neutral">{guide.category}</Badge>
                  <div className="spec-mono flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {guide.reading_time_min} min
                    </span>
                    <span>·</span>
                    <span>{guide.updated_at}</span>
                  </div>
                </div>
                <CardTitle className="mt-1.5 text-lg">
                  <Link href={localeHref(locale, `/guides/${guide.slug}/`)} className="hover:text-brand">
                    {title}
                  </Link>
                </CardTitle>
                <CardDescription className="text-sm leading-6">{summary}</CardDescription>
              </CardHeader>

              <CardContent className="pt-0">
                {guide.related_tools.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {guide.related_tools.map((toolPath) => (
                      <Link
                        key={toolPath}
                        href={localeHref(locale, toolPath)}
                        className="rounded-[var(--radius-pill)] border border-border bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-brand hover:text-brand"
                      >
                        {getToolLabel(toolPath, t)}
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>

              <CardFooter>
                <Link
                  href={localeHref(locale, `/guides/${guide.slug}/`)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                >
                  <span>{t("guides.readGuide")}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <span className="spec-mono text-[11px] text-muted-foreground">{guide.sections.length} sections</span>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
