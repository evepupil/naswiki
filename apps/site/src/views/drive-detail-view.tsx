import type { Locale, RefHdd } from "@homenas/catalog";
import { classifyDriveRecordingRisk, tbToTib } from "@homenas/nas-core";
import { ArrowRight, CheckCircle2, ChevronRight, ExternalLink, HardDrive, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DriveBuyCard, getCatalogUiCopy, interpolateTemplate } from "@/components/catalog";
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
  buttonVariants,
} from "@/components/ui";
import { getHddById, refHdds } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { SITE_URL, buildPageMetadata } from "@/lib/metadata";

export function buildDriveDetailMetadata(locale: Locale, slug: string): Metadata {
  const hdd = getHddById(slug);
  if (hdd === undefined) {
    notFound();
  }
  const t = createTranslator(locale);
  const risk = classifyDriveRecordingRisk(hdd);
  const techTag = risk.isSmr ? "SMR (RAID Warning)" : "CMR (RAID-Safe)";

  return buildPageMetadata({
    locale,
    pathname: `/drives/${hdd.id}/`,
    title: `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB (${hdd.model_code}) — ${techTag} | ${t("site.name")}`,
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

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB`,
    sku: hdd.model_code,
    mpn: hdd.model_code,
    category: "NAS Hard Drive",
    url: canonicalUrl,
    description: `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB (${hdd.model_code}) — ${hdd.recording_tech}, ${String(hdd.rpm)} RPM, ${hdd.power_idle_w.toFixed(1)}W idle.`,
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
    { label: ui.driveFormFactorLabel, value: hdd.form_factor === "3.5_sata" ? '3.5" SATA' : '2.5" SATA', mono: true },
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
    <div className="flex flex-col gap-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href={localeHref(locale, "/")} className="hover:text-brand hover:underline">
          {t("detail.breadcrumbHome")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <Link href={localeHref(locale, "/drives/")} className="hover:text-brand hover:underline">
          {t("nav.drives")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="spec-mono font-medium text-foreground">{hdd.model_code}</span>
      </nav>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-6">
          {/* Exact Model-Suffix CMR/SMR Verdict Card */}
          <Card variant="panel" className={!risk.isRaidSafe ? "border-danger-accent/60" : undefined}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">{hdd.brand}</Badge>
                  <Badge variant="outline" className="spec-mono font-semibold">
                    {hdd.model_code}
                  </Badge>
                  <ConfidenceBadge tier={hdd.confidence} label={t(`confidence.${hdd.confidence}`)} />
                </div>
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

              <h1 className="mt-2 break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
                {hdd.brand} {hdd.series} {hdd.capacity_tb}TB
              </h1>
              <CardDescription className="spec-mono">
                SKU: {hdd.model_code} · {binaryTib.toFixed(2)} TiB · {hdd.rpm} RPM · {hdd.power_idle_w.toFixed(1)}W /{" "}
                {hdd.power_load_w.toFixed(1)}W
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              {/* Traffic-light recording technology verdict banner */}
              {!risk.isRaidSafe ? (
                <div
                  role="alert"
                  className="danger-stripe flex flex-col gap-2.5 rounded-[var(--radius-card)] border border-danger-accent bg-danger-bg p-4 text-danger-fg"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-bold">{t("tco.smrDangerTitle")}</span>
                    <StatusBadge status="danger" striped label={ui.smrBlockedBadge} />
                  </div>
                  <p className="break-long-word text-sm leading-6">
                    {risk.reason ??
                      t("tco.smrDangerDesc", { model: `${hdd.brand} ${hdd.series}`, code: hdd.model_code })}
                  </p>
                  <p className="text-xs font-medium">{ui.smrNoBuyNotice}</p>
                </div>
              ) : (
                <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-safe-accent/40 bg-safe-bg p-4 text-safe-fg">
                  <div className="flex flex-wrap items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-bold">{ui.cmrSafeHeading}</span>
                    <StatusBadge status="safe" label={`CMR · ${hdd.model_code}`} />
                  </div>
                  <p className="break-long-word text-sm leading-6">{ui.cmrSafeSummary}</p>
                </div>
              )}

              {hdd.notes !== null && (
                <p className="break-long-word text-sm leading-6 text-muted-foreground">{hdd.notes}</p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="spec-mono">{t("detail.lastVerified", { date: hdd.verified_date })}</span>
                <a
                  href={hdd.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                >
                  <span>{ui.driveOfficialSpec}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </CardContent>
          </Card>

          {/* Direct Safe CMR Replacement Cards in main column for SMR drives */}
          {!risk.isRaidSafe && safeReplacements.length > 0 && (
            <section aria-labelledby="cmr-replacements-heading" className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-safe-accent" aria-hidden="true" />
                <h2 id="cmr-replacements-heading" className="text-[18px] leading-[24px] font-semibold text-foreground">
                  {ui.smrReplacementHeading}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {safeReplacements.map((rep) => (
                  <Card key={rep.id} variant="interactive" className="flex flex-col border-safe-accent/40">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status="safe" label="CMR" />
                        <span className="spec-mono text-xs font-semibold text-foreground">{rep.capacity_tb} TB</span>
                      </div>
                      <CardTitle className="mt-1.5">
                        {rep.brand} {rep.series}
                      </CardTitle>
                      <CardDescription className="spec-mono text-xs">{rep.model_code}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col justify-between gap-3 pt-1">
                      <div className="spec-mono flex flex-col gap-1 text-xs text-muted-foreground">
                        <span>
                          {rep.rpm} RPM · {rep.cache_mb} MB
                        </span>
                        <span>
                          {rep.power_idle_w.toFixed(1)}W / {rep.power_load_w.toFixed(1)}W
                        </span>
                        <span>TLER/ERC: {rep.has_tler_erc ? t("detail.specYes") : t("detail.specNo")}</span>
                      </div>
                      <Link
                        href={localeHref(locale, `/drives/${rep.id}/`)}
                        className={cn(buttonVariants({ variant: "brand", size: "xs" }), "w-full justify-between")}
                      >
                        <span>{ui.smrReplacementCta}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Full Drive Specifications */}
          <section aria-labelledby="drive-specs-heading" className="flex flex-col gap-3">
            <h2 id="drive-specs-heading" className="text-[18px] leading-[24px] font-semibold text-foreground">
              {ui.driveSpecsHeading}
            </h2>

            <Card>
              <CardContent className="p-0">
                <dl className="divide-y divide-border">
                  {specRows.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-1 gap-1 px-5 py-2.5 text-sm sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center sm:gap-4"
                    >
                      <dt className="text-xs font-medium text-muted-foreground">{row.label}</dt>
                      <dd className={cn("break-long-word font-medium text-foreground", row.mono && "spec-mono")}>
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </section>
        </div>

        {/* RIGHT STICKY RAIL */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[88px]">
          <DriveBuyCard hdd={hdd} safeReplacements={safeReplacements} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
