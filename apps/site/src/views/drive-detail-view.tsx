import type { Locale, RefHdd } from "@homenas/catalog";
import { classifyDriveRecordingRisk, tbToTib } from "@homenas/nas-core";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  LightboxImageStage,
  ProductTile,
  SectionHeading,
  formatHddFormFactor,
  getCatalogUiCopy,
  interpolateTemplate,
} from "@/components/catalog";
import { DriveBuyCard } from "@/components/catalog/DriveBuyCard";
import { Badge, ConfidenceBadge, SourceCitationPopover, StatusBadge } from "@/components/ui";
import { getHddById, isSharedHddSeriesPhoto, refHdds } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { getHddImage } from "@/lib/media";
import { SITE_URL, buildPageMetadata } from "@/lib/metadata";

export function buildDriveDetailMetadata(locale: Locale, slug: string): Metadata {
  const hdd = getHddById(slug);
  if (hdd === undefined) {
    notFound();
  }
  const risk = classifyDriveRecordingRisk(hdd);
  const techTag = risk.isSmr ? "SMR (RAID Warning)" : "CMR (RAID-Safe)";

  return buildPageMetadata({
    locale,
    pathname: `/drives/${hdd.id}/`,
    title: `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB (${hdd.model_code}) — ${techTag}`,
    description: `${hdd.model_code}: ${hdd.recording_tech}, ${String(hdd.capacity_tb)}TB, ${String(hdd.rpm)} RPM, TLER/ERC ${hdd.has_tler_erc ? "Yes" : "No"}, ${hdd.power_idle_w.toFixed(1)}W idle / ${hdd.power_load_w.toFixed(1)}W load.`,
  });
}

function selectSafeCmrReplacements(unsafeHdd: RefHdd): readonly RefHdd[] {
  const safePool = refHdds.filter((c) => c.id !== unsafeHdd.id && classifyDriveRecordingRisk(c).isRaidSafe);
  const result: RefHdd[] = [];
  const seen = new Set<string>();

  if (unsafeHdd.recommended_cmr_replacement_id !== null) {
    const primary = safePool.find((c) => c.id === unsafeHdd.recommended_cmr_replacement_id);
    if (primary !== undefined) {
      result.push(primary);
      seen.add(primary.id);
    }
  }

  const nearby = safePool
    .filter((c) => !seen.has(c.id))
    .sort((a, b) => {
      const diffA = Math.abs(a.capacity_tb - unsafeHdd.capacity_tb);
      const diffB = Math.abs(b.capacity_tb - unsafeHdd.capacity_tb);
      if (diffA !== diffB) {
        return diffA - diffB;
      }
      const aWd = a.affiliate_brand_key === "wd_cj" ? 0 : 1;
      const bWd = b.affiliate_brand_key === "wd_cj" ? 0 : 1;
      if (aWd !== bWd) {
        return aWd - bWd;
      }
      return a.msrp_usd - b.msrp_usd;
    });

  for (const item of nearby) {
    if (result.length >= 3) {
      break;
    }
    result.push(item);
  }

  return result;
}

export function DriveDetailView({ locale, slug }: { readonly locale: Locale; readonly slug: string }) {
  const hdd = getHddById(slug);
  if (hdd === undefined) {
    notFound();
  }

  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);
  const risk = classifyDriveRecordingRisk(hdd);
  const safeReplacements = risk.isRaidSafe ? [] : selectSafeCmrReplacements(hdd);
  const binaryTib = tbToTib(hdd.capacity_tb);
  const canonicalUrl = `${SITE_URL}${localeHref(locale, `/drives/${hdd.id}/`)}`;
  const hddImage = getHddImage(hdd.id);
  const formattedFormFactor = formatHddFormFactor(hdd.form_factor);
  const fullName = `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB`;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: fullName,
    sku: hdd.model_code,
    mpn: hdd.model_code,
    category: "NAS Hard Drive",
    url: canonicalUrl,
    description: `${fullName} (${hdd.model_code}) — ${hdd.recording_tech}, ${String(hdd.rpm)} RPM, ${hdd.power_idle_w.toFixed(1)}W idle.`,
    brand: {
      "@type": "Brand",
      name: hdd.brand,
    },
    ...(risk.isRaidSafe
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "USD",
            price: String(hdd.msrp_usd),
            url: canonicalUrl,
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
  };

  const specRows: readonly { readonly label: string; readonly value: string; readonly mono?: boolean }[] = [
    { label: t("catalog.colModel"), value: hdd.model_code, mono: true },
    { label: t("catalog.colTech"), value: hdd.recording_tech, mono: true },
    { label: t("catalog.colRaidSafe"), value: risk.isRaidSafe ? t("detail.specYes") : t("detail.specNo") },
    {
      label: t("catalog.colCapacity"),
      value: `${String(hdd.capacity_tb)} TB (${binaryTib.toFixed(2)} TiB)`,
      mono: true,
    },
    { label: ui.driveFormFactorLabel, value: formattedFormFactor, mono: true },
    { label: t("catalog.colRpm"), value: `${String(hdd.rpm)} RPM`, mono: true },
    { label: t("catalog.colCache"), value: `${String(hdd.cache_mb)} MB`, mono: true },
    { label: t("catalog.colTler"), value: hdd.has_tler_erc ? t("detail.specYes") : t("detail.specNo") },
    {
      label: t("catalog.colPower"),
      value: `${hdd.power_idle_w.toFixed(1)} W / ${hdd.power_load_w.toFixed(1)} W`,
      mono: true,
    },
    {
      label: t("detail.specNoiseIdle"),
      value: hdd.noise_idle_dba !== null ? `${hdd.noise_idle_dba.toFixed(0)} dBA` : t("missing.undisclosed"),
      mono: hdd.noise_idle_dba !== null,
    },
    {
      label: ui.driveNoiseSeekLabel,
      value: hdd.noise_seek_dba !== null ? `${hdd.noise_seek_dba.toFixed(0)} dBA` : t("missing.undisclosed"),
      mono: hdd.noise_seek_dba !== null,
    },
    {
      label: ui.driveWorkloadLabel,
      value:
        hdd.workload_rating_tb_yr !== null
          ? interpolateTemplate(ui.tbPerYearUnit, { n: hdd.workload_rating_tb_yr })
          : t("missing.undisclosed"),
      mono: hdd.workload_rating_tb_yr !== null,
    },
    {
      label: ui.driveWarrantyLabel,
      value: interpolateTemplate(ui.yearsUnit, { n: hdd.warranty_years }),
      mono: true,
    },
  ];

  return (
    <div className="flex flex-col gap-6 pb-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />

      {/* Breadcrumbs + Title Row */}
      <div>
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href={localeHref(locale, "/")} className="hover:text-foreground hover:underline">
                {t("detail.breadcrumbHome")}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={localeHref(locale, "/drives/")} className="hover:text-foreground hover:underline">
                {t("nav.drives")}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="spec-mono text-foreground">
              {hdd.model_code}
            </li>
          </ol>
        </nav>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="break-long-word text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
            {fullName}
          </h1>
          <div className="flex items-center gap-2">
            <ConfidenceBadge tier={hdd.confidence} label={t(`confidence.${hdd.confidence}`)} />
            <SourceCitationPopover
              sourceUrl={hdd.source_url}
              verifiedDate={hdd.verified_date}
              confidence={hdd.confidence}
              confidenceLabel={t(`confidence.${hdd.confidence}`)}
              note={hdd.notes}
              titleLabel={t("confidence.sourcePopoverTitle")}
              verifiedLabel={t("confidence.verifiedDate", { date: hdd.verified_date })}
              openSourceLabel={t("confidence.openSource")}
            />
          </div>
        </div>
      </div>

      {/* Full-Width Centered High-Res Product Stage with Lightbox */}
      <div className="relative">
        <LightboxImageStage
          image={hddImage}
          name={fullName}
          fallbackKind="hdd"
          viewPhotoLabel="View photo"
          closeLabel={t("shell.close")}
        />
        {isSharedHddSeriesPhoto(hdd.id) && (
          <div className="mt-2 flex justify-end">
            <Badge variant="neutral" className="text-[11px]">
              {t("drives.seriesPhotoBadge")}
            </Badge>
          </div>
        )}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-8">
          {/* Concise Fact Headline + Recording Technology Verdict */}
          <section className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {formattedFormFactor} · {hdd.recording_tech} · {hdd.model_code}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {binaryTib.toFixed(2)} TiB usable raw · {hdd.rpm} RPM · {hdd.cache_mb} MB cache ·{" "}
                {hdd.power_idle_w.toFixed(1)} W / {hdd.power_load_w.toFixed(1)} W
              </p>
            </div>

            {!risk.isRaidSafe ? (
              <div
                role="alert"
                className="danger-stripe flex flex-col gap-2.5 rounded-xl border border-danger-accent bg-danger-bg p-4 text-danger-fg"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldAlert className="size-5 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-bold">{t("tco.smrDangerTitle")}</span>
                  <StatusBadge status="danger" striped label={ui.smrBlockedBadge} />
                </div>
                <p className="break-long-word text-sm leading-6">
                  {risk.reason ?? t("tco.smrDangerDesc", { model: `${hdd.brand} ${hdd.series}`, code: hdd.model_code })}
                </p>
                <p className="text-xs font-medium">{ui.smrNoBuyNotice}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2 rounded-xl border border-safe-accent/40 bg-safe-bg p-4 text-safe-fg">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-bold">{ui.cmrSafeHeading}</span>
                  <StatusBadge status="safe" label={`CMR · ${hdd.model_code}`} />
                </div>
                <p className="break-long-word text-sm leading-6">{ui.cmrSafeSummary}</p>
              </div>
            )}

            {hdd.notes !== null ? (
              <p className="break-long-word text-sm leading-6 text-muted-foreground">{hdd.notes}</p>
            ) : null}

            <div className="flex flex-wrap items-center gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
              <span className="spec-mono">{t("detail.lastVerified", { date: hdd.verified_date })}</span>
              <a
                href={hdd.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-2"
              >
                <span>{ui.driveOfficialSpec}</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>

          {/* Safe CMR Replacements (for SMR drives) */}
          {!risk.isRaidSafe && safeReplacements.length > 0 ? (
            <section
              aria-labelledby="cmr-replacements-heading"
              className="flex flex-col gap-4 border-t border-border pt-6"
            >
              <SectionHeading id="cmr-replacements-heading" title={ui.smrReplacementHeading} />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {safeReplacements.map((rep) => (
                  <article
                    key={rep.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                  >
                    <div className="flex items-start gap-3">
                      <ProductTile
                        image={getHddImage(rep.id)}
                        fit="contain"
                        alt=""
                        sizes="44px"
                        fallbackKind="hdd"
                        className="size-11 shrink-0 rounded-lg border border-border"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <StatusBadge status="safe" label="CMR" />
                          <span className="spec-mono text-xs font-semibold text-foreground">{rep.capacity_tb} TB</span>
                        </div>
                        <h3 className="mt-1.5 truncate text-sm font-semibold text-foreground">
                          {rep.brand} {rep.series}
                        </h3>
                        <p className="spec-mono text-xs text-muted-foreground">{rep.model_code}</p>
                      </div>
                    </div>

                    <div className="spec-mono flex flex-col gap-0.5 text-xs text-muted-foreground">
                      <span>
                        {rep.rpm} RPM · {rep.cache_mb} MB · {formatHddFormFactor(rep.form_factor)}
                      </span>
                      <span>
                        {rep.power_idle_w.toFixed(1)}W / {rep.power_load_w.toFixed(1)}W · TLER:{" "}
                        {rep.has_tler_erc ? t("detail.specYes") : t("detail.specNo")}
                      </span>
                    </div>

                    <Link
                      href={localeHref(locale, `/drives/${rep.id}/`)}
                      className="inline-flex h-8 w-full items-center justify-between rounded-lg border border-input bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-foreground"
                    >
                      <span>{ui.smrReplacementCta}</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {/* Full Drive Specifications (2-Column Compact Grid) */}
          <section aria-labelledby="drive-specs-heading" className="flex flex-col gap-4 border-t border-border pt-6">
            <SectionHeading id="drive-specs-heading" title={ui.driveSpecsHeading} />

            <dl className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2">
              {specRows.map((row) => (
                <div key={row.label} className="flex flex-col gap-0.5 border-b border-border/60 pb-3 last:border-b-0">
                  <dt className="text-xs text-muted-foreground">{row.label}</dt>
                  <dd className={cn("break-long-word text-sm font-medium text-foreground", row.mono && "spec-mono")}>
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* RIGHT STICKY RAIL */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[96px]">
          <DriveBuyCard hdd={hdd} safeReplacements={safeReplacements} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
