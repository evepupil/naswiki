import type { Brand, PolicySeverity } from "@homenas/catalog";
import type { Metadata } from "next";
import { ArrowRightLeft, ChevronRight, ExternalLink, Globe, ShieldAlert } from "lucide-react";
import Link from "next/link";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfidenceBadge,
  SourceCitationPopover,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TrafficLightTone,
} from "@/components/ui";
import {
  evaluateNasForComparison,
  formatBaysSummary,
  formatLanPorts,
  formatM2LockLabel,
  formatNasPrice,
  formatRamHeadline,
  formatSataLockLabel,
  getBrandDriveLockOverview,
} from "@/features/dynamic-compare/compare-helpers";
import { curatedVsItems, getNasModelsByBrand, getPolicyTimelineForBrand } from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildBrandDetailMetadata(locale: Locale, brand: Brand): Metadata {
  const t = createTranslator(locale);
  const count = getNasModelsByBrand(brand.id).length;
  return buildPageMetadata({
    locale,
    pathname: `/brands/${brand.id}/`,
    title: `${brand.name} NAS (${t("brands.modelCount", { count })}) — ${t("site.name")}`,
    description: brand.notes ?? `${brand.name} (${brand.default_os}) — ${t("brands.subtitle")}`,
  });
}

function severityToTone(severity: PolicySeverity): TrafficLightTone {
  switch (severity) {
    case "restrictive":
      return "danger";
    case "partial_reversal":
      return "caution";
    case "open":
    case "info":
      return "safe";
  }
}

export interface BrandDetailViewProps {
  readonly locale: Locale;
  readonly brand: Brand;
}

export function BrandDetailView({ locale, brand }: BrandDetailViewProps) {
  const t = createTranslator(locale);
  const models = getNasModelsByBrand(brand.id)
    .slice()
    .sort((a, b) => b.release_year - a.release_year || a.full_name.localeCompare(b.full_name));
  const timeline = getPolicyTimelineForBrand(brand.id);
  const lockOverview = getBrandDriveLockOverview(models);

  const countryCodeUpper = brand.country_code.toUpperCase();
  const countryCodeLower = countryCodeUpper.toLowerCase();
  const countryName = t(`countries.${countryCodeUpper}`);

  const topCompareIds = models.slice(0, 3).map((m) => m.id);
  const compareTopHref =
    topCompareIds.length >= 2
      ? localeHref(locale, `/compare/?models=${encodeURIComponent(topCompareIds.join(","))}`)
      : localeHref(locale, "/compare/");

  const brandMatchups = curatedVsItems
    .filter((vs) => models.some((m) => m.id === vs.nas_a_id || m.id === vs.nas_b_id))
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href={localeHref(locale, "/")} className="hover:text-brand">
          {t("detail.breadcrumbHome")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href={localeHref(locale, "/brands/")} className="hover:text-brand">
          {t("nav.brands")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-foreground">{brand.name}</span>
      </nav>

      {/* Brand Hero */}
      <Card variant="panel">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={localeHref(locale, `/countries/${countryCodeLower}/`)}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground hover:border-brand hover:text-brand"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {countryName} ({countryCodeUpper})
              </span>
            </Link>
            <Badge variant="neutral" className="spec-mono">
              {t("brands.modelCount", { count: models.length })}
            </Badge>
            <StatusBadge
              status={lockOverview.status}
              label={`${t("catalog.colDriveLock")}: ${
                lockOverview.status === "safe"
                  ? t("status.open")
                  : lockOverview.status === "caution"
                    ? t("status.conditional")
                    : t("status.locked")
              }`}
            />
          </div>
          <h1 className="break-long-word mt-1 text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
            {brand.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("brands.defaultOs")}: <strong className="text-foreground">{brand.default_os}</strong> ·{" "}
            {t("detail.lastVerified", { date: brand.verified_date })}
          </p>
          {brand.notes !== null && <p className="max-w-3xl text-base leading-6 text-muted-foreground">{brand.notes}</p>}
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={compareTopHref}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground shadow-[var(--shadow-pill)] transition-[filter] duration-150 hover:brightness-92"
            >
              <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t("nav.compare")}</span>
            </Link>
            <a
              href={brand.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-brand hover:text-brand"
            >
              <span>{t("brands.officialSite")}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Drive-Lock Policy Timeline */}
      {timeline.length > 0 && (
        <section aria-labelledby="brand-policy-timeline-heading" className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-brand" aria-hidden="true" />
            <h2 id="brand-policy-timeline-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
              {t("openData.fileDriveLockHistory")}
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            {timeline.map((event) => {
              const tone = severityToTone(event.severity);
              return (
                <Card key={event.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="spec-mono rounded-[var(--radius-sm)] bg-secondary px-2 py-0.5 text-xs font-semibold text-foreground">
                          {event.event_date}
                        </span>
                        <StatusBadge
                          status={tone}
                          label={event.severity.replace("_", " ")}
                          striped={tone === "danger"}
                        />
                        {event.os_version !== null && (
                          <Badge variant="outline" className="spec-mono">
                            {event.os_version}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <ConfidenceBadge tier={event.confidence} label={t(`confidence.${event.confidence}`)} />
                        <SourceCitationPopover
                          sourceUrl={event.source_url}
                          verifiedDate={event.verified_date}
                          confidence={event.confidence}
                          confidenceLabel={t(`confidence.${event.confidence}`)}
                          policyVersion={event.os_version}
                          titleLabel={t("confidence.sourcePopoverTitle")}
                          verifiedLabel={t("confidence.verifiedDate", { date: event.verified_date })}
                          openSourceLabel={t("confidence.openSource")}
                        />
                      </div>
                    </div>
                    <CardTitle className="mt-1">{event.title_en}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    <p className="break-long-word text-sm leading-6 text-muted-foreground">{event.summary_en}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {event.affected_models.map((affected) => (
                        <Badge key={affected} variant="neutral" className="spec-mono text-[11px]">
                          {affected}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Brand NAS Model Table */}
      <section aria-labelledby="brand-models-heading" className="flex flex-col gap-4">
        <h2 id="brand-models-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
          {brand.name} — {t("brands.modelCount", { count: models.length })}
        </h2>

        <Table stickyFirstCol>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>{t("catalog.colModel")}</TableHead>
              <TableHead>{t("catalog.colBays")}</TableHead>
              <TableHead>{t("catalog.colCpu")}</TableHead>
              <TableHead>{t("tco.rowSataLock")}</TableHead>
              <TableHead>{t("tco.rowM2Lock")}</TableHead>
              <TableHead>{t("catalog.colRam")}</TableHead>
              <TableHead>{t("catalog.colLan")}</TableHead>
              <TableHead className="text-right">{t("catalog.colPrice")}</TableHead>
              <TableHead>{t("nav.compare")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {models.map((nas) => {
              const evaluated = evaluateNasForComparison(nas);
              return (
                <TableRow key={nas.id}>
                  <TableCell className="min-w-[180px]">
                    <div className="flex flex-col gap-0.5">
                      <Link
                        href={localeHref(locale, `/nas/${nas.id}/`)}
                        className="font-semibold text-foreground hover:text-brand"
                      >
                        {nas.full_name}
                      </Link>
                      <span className="spec-mono text-[11px] text-muted-foreground">
                        {nas.release_year} · {nas.os_name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="spec-mono whitespace-nowrap">{formatBaysSummary(nas)}</TableCell>
                  <TableCell className="min-w-[170px]">
                    <div className="flex flex-col gap-1">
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
                      <span className="text-xs text-muted-foreground">
                        {evaluated.transcode?.cpuName ?? nas.cpu_id}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge
                        status={evaluated.driveLock.sata.status}
                        label={formatSataLockLabel(nas.sata_drive_lock_policy, t)}
                        striped={evaluated.driveLock.sata.status === "danger"}
                      />
                      {nas.drive_lock_min_os_ver !== null && (
                        <Badge variant="caution" className="spec-mono text-[11px]">
                          {nas.drive_lock_min_os_ver}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={evaluated.driveLock.m2.status}
                      label={formatM2LockLabel(nas.m2_drive_lock_policy, t)}
                      striped={evaluated.driveLock.m2.status === "danger"}
                    />
                  </TableCell>
                  <TableCell className="spec-mono whitespace-nowrap">
                    {formatRamHeadline(nas)} ({nas.ram_slots_total})
                  </TableCell>
                  <TableCell className="spec-mono whitespace-nowrap">{formatLanPorts(nas)}</TableCell>
                  <TableCell className="spec-mono text-right whitespace-nowrap">
                    {formatNasPrice(nas, "USD", locale)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Link
                      href={localeHref(locale, `/compare/?models=${encodeURIComponent(nas.id)}`)}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      {t("catalog.addToCompare")}
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>

      {/* Related Brand Matchups */}
      {brandMatchups.length > 0 && (
        <section aria-labelledby="brand-vs-heading" className="flex flex-col gap-4">
          <h2 id="brand-vs-heading" className="text-[18px] leading-[24px] font-bold text-foreground">
            {t("home.matchupsHeading")}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {brandMatchups.map((vs) => (
              <Link key={vs.slug} href={localeHref(locale, `/vs/${vs.slug}/`)} className="group block">
                <Card variant="interactive" className="h-full">
                  <CardHeader className="pb-4">
                    <CardTitle className="group-hover:text-brand">{pickLocalizedText(vs.titles, locale)}</CardTitle>
                    <CardDescription className="line-clamp-2 text-xs">
                      {pickLocalizedText(vs.summaries, locale)}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
