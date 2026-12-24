import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Clock,
  HardDrive,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, StatusBadge } from "@/components/ui";
import {
  evaluateNasForComparison,
  formatBaysSummary,
  formatLanPorts,
  formatM2LockLabel,
  formatSataLockLabel,
} from "@/features/dynamic-compare/compare-helpers";
import { getNasModelById, type GuideArticle } from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildGuideDetailMetadata(locale: Locale, guide: GuideArticle): Metadata {
  const t = createTranslator(locale);
  const title = pickLocalizedText(guide.titles, locale);
  const summary = pickLocalizedText(guide.summaries, locale);
  return buildPageMetadata({
    locale,
    pathname: `/guides/${guide.slug}/`,
    title: `${title} — ${t("site.name")}`,
    description: summary,
    ogType: "article",
  });
}

function getToolCardMeta(
  path: string,
  t: ReturnType<typeof createTranslator>,
): {
  readonly title: string;
  readonly description: string;
  readonly cta: string;
  readonly kind: "screener" | "tco" | "migration" | "drives" | "other";
} {
  switch (path) {
    case "/screener/":
      return {
        title: t("home.toolScreenerTitle"),
        description: t("home.toolScreenerDesc"),
        cta: t("home.toolScreenerCta"),
        kind: "screener",
      };
    case "/tco-calculator/":
      return {
        title: t("home.toolTcoTitle"),
        description: t("home.toolTcoDesc"),
        cta: t("home.toolTcoCta"),
        kind: "tco",
      };
    case "/migration/":
      return {
        title: t("home.toolMigrationTitle"),
        description: t("home.toolMigrationDesc"),
        cta: t("home.toolMigrationCta"),
        kind: "migration",
      };
    case "/drives/":
      return {
        title: t("catalog.drivesTitle"),
        description: t("catalog.drivesSubtitle"),
        cta: t("nav.drives"),
        kind: "drives",
      };
    default:
      return {
        title: path,
        description: t("site.tagline"),
        cta: t("screener.actionViewSpecs"),
        kind: "other",
      };
  }
}

export interface GuideDetailViewProps {
  readonly locale: Locale;
  readonly guide: GuideArticle;
}

export function GuideDetailView({ locale, guide }: GuideDetailViewProps) {
  const t = createTranslator(locale);
  const title = pickLocalizedText(guide.titles, locale);
  const summary = pickLocalizedText(guide.summaries, locale);

  const relatedModels = guide.related_nas_ids
    .map((id) => getNasModelById(id))
    .filter((nas): nas is NonNullable<typeof nas> => nas !== undefined);

  const compareModelsHref =
    relatedModels.length >= 2
      ? localeHref(
          locale,
          `/compare/?models=${encodeURIComponent(
            relatedModels
              .slice(0, 4)
              .map((m) => m.id)
              .join(","),
          )}`,
        )
      : null;

  return (
    <article className="flex flex-col gap-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href={localeHref(locale, "/")} className="hover:text-brand">
          {t("detail.breadcrumbHome")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href={localeHref(locale, "/guides/")} className="hover:text-brand">
          {t("nav.guides")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-foreground">{title}</span>
      </nav>

      {/* Hero Header Card */}
      <Card variant="panel">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">{guide.category}</Badge>
            <span className="spec-mono inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {guide.reading_time_min} min
            </span>
            <span className="spec-mono text-xs text-muted-foreground">
              {t("detail.lastVerified", { date: guide.updated_at })}
            </span>
          </div>
          <h1 className="break-long-word mt-1 text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="max-w-3xl text-base leading-6 text-muted-foreground">{summary}</p>
        </CardHeader>
        <CardContent>
          {/* Section Anchor TOC */}
          <div className="flex flex-wrap gap-2">
            {guide.sections.map((section, idx) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="rounded-[var(--radius-pill)] border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-brand hover:text-brand"
              >
                {idx + 1}. {pickLocalizedText(section.heading, locale)}
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Article Sections */}
      <div className="flex flex-col gap-5">
        {guide.sections.map((section, idx) => {
          const heading = pickLocalizedText(section.heading, locale);
          const body = pickLocalizedText(section.body, locale);

          return (
            <Card key={section.id} id={section.id} className="scroll-mt-24">
              <CardHeader className="pb-3">
                <div className="spec-mono text-xs font-semibold text-brand">0{idx + 1}</div>
                <h2 className="break-long-word text-[20px] leading-[26px] font-bold text-foreground">{heading}</h2>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <p className="break-long-word text-[16px] leading-[26px] text-foreground/90">{body}</p>
                {section.key_facts !== undefined && section.key_facts.length > 0 && (
                  <ul className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-border bg-background p-4">
                    {section.key_facts.map((fact) => (
                      <li key={fact} className="flex items-start gap-2 text-sm leading-5 text-foreground">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                        <span className="break-long-word">{fact}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Embedded Interactive Tool Cards */}
      {guide.related_tools.length > 0 && (
        <section aria-labelledby="guide-tools-heading" className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-brand" aria-hidden="true" />
            <h2 id="guide-tools-heading" className="text-[20px] leading-[26px] font-bold text-foreground">
              {t("home.toolsHeading")}
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {guide.related_tools.map((toolPath) => {
              const meta = getToolCardMeta(toolPath, t);
              const Icon =
                meta.kind === "screener"
                  ? SlidersHorizontal
                  : meta.kind === "tco"
                    ? Calculator
                    : meta.kind === "drives"
                      ? HardDrive
                      : ArrowRightLeft;

              return (
                <Link key={toolPath} href={localeHref(locale, toolPath)} className="group block">
                  <Card variant="interactive" className="flex h-full flex-col justify-between">
                    <CardHeader className="pb-2">
                      <div className="flex items-center gap-2 text-brand">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <CardTitle className="group-hover:text-brand">{meta.title}</CardTitle>
                      </div>
                      <CardDescription className="text-xs leading-5">{meta.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                        <span>{meta.cta}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Related NAS Models */}
      {relatedModels.length > 0 && (
        <section aria-labelledby="guide-models-heading" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="guide-models-heading" className="text-[20px] leading-[26px] font-bold text-foreground">
              {t("nav.catalog")} ({relatedModels.length})
            </h2>
            {compareModelsHref !== null && (
              <Link
                href={compareModelsHref}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("home.matchupsViewAll")}</span>
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedModels.map((nas) => {
              const evaluated = evaluateNasForComparison(nas);
              return (
                <Link key={nas.id} href={localeHref(locale, `/nas/${nas.id}/`)} className="group block">
                  <Card variant="interactive" className="h-full">
                    <CardHeader className="pb-2">
                      <CardTitle className="group-hover:text-brand">{nas.full_name}</CardTitle>
                      <CardDescription className="spec-mono text-xs">
                        {formatBaysSummary(nas)} · {formatLanPorts(nas)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-1.5">
                      {evaluated.transcode !== null && (
                        <StatusBadge
                          status={evaluated.transcode.status}
                          striped={evaluated.transcode.status === "danger"}
                          label={
                            evaluated.transcode.hasIgpu
                              ? `~${String(evaluated.transcode.est4kStreams)}× 4K`
                              : t("status.blocked")
                          }
                        />
                      )}
                      <StatusBadge
                        status={evaluated.driveLock.sata.status}
                        label={`SATA: ${formatSataLockLabel(nas.sata_drive_lock_policy, t)}`}
                        striped={evaluated.driveLock.sata.status === "danger"}
                      />
                      <StatusBadge
                        status={evaluated.driveLock.m2.status}
                        label={`M.2: ${formatM2LockLabel(nas.m2_drive_lock_policy, t)}`}
                        striped={evaluated.driveLock.m2.status === "danger"}
                      />
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Back Link */}
      <div>
        <Link
          href={localeHref(locale, "/guides/")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t("guides.backToGuides")}</span>
        </Link>
      </div>
    </article>
  );
}
