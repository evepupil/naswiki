import type { Brand, NasModel, PolicySeverity } from "@homenas/catalog";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import {
  BrandAvatar,
  BrandLogo,
  NasProductCard,
  ProductTile,
  SectionHeading,
  formatBaysBadge,
} from "@/components/catalog";
import { Badge, ConfidenceBadge, SourceCitationPopover, StatusBadge, type TrafficLightTone } from "@/components/ui";
import { curatedVsItems, getNasModelById, getNasModelsByBrand, getPolicyTimelineForBrand } from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";
import { getBrandIcon, getBrandLogo, getNasImage } from "@/lib/media";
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

function formatSeverityLabel(severity: PolicySeverity): string {
  switch (severity) {
    case "restrictive":
      return "Restrictive";
    case "partial_reversal":
      return "Partial Reversal";
    case "open":
      return "Open Policy";
    case "info":
      return "Info";
  }
}

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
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
    .sort((a, b) => {
      const aCur = a.status === "current" ? 0 : 1;
      const bCur = b.status === "current" ? 0 : 1;
      if (aCur !== bCur) {
        return aCur - bCur;
      }
      const aImg = getNasImage(a.id) !== null ? 0 : 1;
      const bImg = getNasImage(b.id) !== null ? 0 : 1;
      if (aImg !== bImg) {
        return aImg - bImg;
      }
      return b.release_year - a.release_year || a.full_name.localeCompare(b.full_name);
    });

  const timeline = getPolicyTimelineForBrand(brand.id);
  const brandLogo = getBrandLogo(brand.id);
  const brandIcon = getBrandIcon(brand.id);

  const countryCodeUpper = brand.country_code.toUpperCase();
  const countryCodeLower = countryCodeUpper.toLowerCase();
  const countryName = t(`countries.${countryCodeUpper}`);
  const host = extractHost(brand.official_url);

  const brandMatchups = curatedVsItems
    .filter((vs) => models.some((m) => m.id === vs.nas_a_id || m.id === vs.nas_b_id))
    .map((vs) => ({
      vs,
      nasA: getNasModelById(vs.nas_a_id),
      nasB: getNasModelById(vs.nas_b_id),
    }))
    .filter(
      (entry): entry is { vs: (typeof curatedVsItems)[number]; nasA: NasModel; nasB: NasModel } =>
        entry.nasA !== undefined && entry.nasB !== undefined,
    )
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-10 pb-8">
      {/* Breadcrumb & Brand Header (wiki-tpl brand-page layout) */}
      <div>
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href={localeHref(locale, "/brands/")} className="hover:text-foreground hover:underline">
                {t("nav.brands")}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-foreground">
              {brand.name}
            </li>
          </ol>
        </nav>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          {brandLogo !== null ? (
            <BrandLogo logo={brandLogo} name={brand.name} />
          ) : (
            <BrandAvatar name={brand.name} icon={brandIcon} className="size-14 text-lg" />
          )}

          <div className="min-w-0 flex-1">
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">{brand.name}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground">
              <Link
                href={localeHref(locale, `/countries/${countryCodeLower}/`)}
                className="underline-offset-2 hover:text-foreground hover:underline"
              >
                {countryName}
              </Link>
              <span aria-hidden="true">·</span>
              <span>{brand.default_os}</span>
              <span aria-hidden="true">·</span>
              <a
                href={brand.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 underline underline-offset-2 hover:text-foreground"
              >
                <span>{host}</span>
                <ArrowUpRight className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
              </a>
            </p>
          </div>
        </div>

        {brand.notes !== null ? (
          <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground">{brand.notes}</p>
        ) : null}
      </div>

      {/* Brand NAS Models Grid */}
      <section aria-labelledby="brand-models-heading" className="flex flex-col gap-5">
        <SectionHeading
          id="brand-models-heading"
          title={`${brand.name} · ${t("brands.modelCount", { count: models.length })}`}
        />

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {models.map((nas, idx) => (
            <NasProductCard
              key={nas.id}
              nas={nas}
              locale={locale}
              brand={brand}
              badge={nas.form_factor === "all_flash" || nas.bays_35_sata === 0 ? "All-Flash" : null}
              priority={idx < 5}
            />
          ))}
        </div>
      </section>

      {/* Drive-Lock Policy Timeline (if applicable) */}
      {timeline.length > 0 ? (
        <section
          aria-labelledby="brand-policy-timeline-heading"
          className="flex flex-col gap-4 border-t border-border pt-8"
        >
          <SectionHeading id="brand-policy-timeline-heading" title={t("openData.fileDriveLockHistory")} />

          <div className="flex flex-col gap-3">
            {timeline.map((event) => {
              const tone = severityToTone(event.severity);
              return (
                <article key={event.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="spec-mono rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-foreground">
                        {event.event_date}
                      </span>
                      <StatusBadge
                        status={tone}
                        label={formatSeverityLabel(event.severity)}
                        striped={tone === "danger"}
                      />
                      {event.os_version !== null ? (
                        <Badge variant="outline" className="spec-mono">
                          {event.os_version}
                        </Badge>
                      ) : null}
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

                  <h3 className="mt-2.5 text-base font-semibold text-foreground">{event.title_en}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{event.summary_en}</p>

                  {event.affected_models.length > 0 ? (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {event.affected_models.map((affected) => (
                        <span
                          key={affected}
                          className="spec-mono rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-foreground"
                        >
                          {affected}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Related Brand Matchups */}
      {brandMatchups.length > 0 ? (
        <section aria-labelledby="brand-vs-heading" className="flex flex-col gap-4 border-t border-border pt-8">
          <SectionHeading
            id="brand-vs-heading"
            title={t("home.matchupsHeading")}
            href={localeHref(locale, "/compare/")}
          />
          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {brandMatchups.map(({ vs, nasA, nasB }) => {
              const title = pickLocalizedText(vs.titles, locale);
              const caption = `${formatBaysBadge(nasA, locale)} ${String(nasA.max_native_lan_gbps)}GbE · ${formatBaysBadge(nasB, locale)} ${String(nasB.max_native_lan_gbps)}GbE`;
              return (
                <article key={vs.slug} className="group relative">
                  <div className="grid grid-cols-2 gap-0.5 overflow-hidden rounded-xl border border-border/60">
                    {[nasA, nasB].map((nas) => (
                      <ProductTile
                        key={nas.id}
                        image={getNasImage(nas.id)}
                        fit="contain"
                        alt=""
                        sizes="(min-width: 1024px) 180px, 45vw"
                        fallbackLabel={nas.model_name}
                        fallbackKind="nas"
                        className="aspect-square"
                        imageClassName="transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
                      />
                    ))}
                  </div>
                  <h3 className="mt-3 line-clamp-1 text-[15px] leading-5 font-medium text-foreground">
                    <Link
                      href={localeHref(locale, `/vs/${vs.slug}/`)}
                      className="after:absolute after:inset-0 after:rounded-xl"
                    >
                      {title}
                    </Link>
                  </h3>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground tabular-nums">{caption}</p>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
