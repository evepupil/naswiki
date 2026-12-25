import type { CompatibilityReport, ConfidenceTier, Locale, NasModel } from "@homenas/catalog";
import { Calculator, ExternalLink, Scale } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BrandAvatar,
  LightboxImageStage,
  M2SlotTable,
  PitfallSummaryGrid,
  RamDualLimitCard,
  formatBaysBadge,
  formatCompatStatus,
  formatDriveLockStatus,
  formatExpansionProtocol,
  formatHdrToneMappingTier,
  formatImmichAccel,
  formatLanPortsSummary,
  formatMissingLabel,
  formatNasFormFactor,
  formatPartCategory,
  formatPcieExpansionSlot,
  formatRamFormFactor,
  formatRamType,
  getCatalogUiCopy,
} from "@/components/catalog";
import { DualTierBuyCard, NasStickyOverviewCard } from "@/components/catalog/DualTierBuyCard";
import {
  Badge,
  Card,
  CardContent,
  ConfidenceBadge,
  SourceCitationPopover,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import {
  getBrandById,
  getCompatReportsForNas,
  getCompatibleRamForNas,
  getCpuProfileById,
  getM2SlotsForNas,
  getNasModelById,
  getNasModelBySlug,
  getNasModelsByBrand,
} from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { getBrandIcon, getNasImage } from "@/lib/media";
import { SITE_URL, buildPageMetadata } from "@/lib/metadata";
import { getLocalizedNasNote, getLocalizedPcieExpansionNote } from "@/lib/nas-notes-zh";

function formatDetailBaysSummary(
  nas: NasModel,
  m2Count: number,
  locale: Locale,
  t: ReturnType<typeof createTranslator>,
): string {
  const sataTotal = nas.bays_35_sata + nas.bays_25_dedicated;
  if (sataTotal === 0 && m2Count > 0) {
    return t("nasDetail.baysAllFlash", { m2: m2Count });
  }
  if (sataTotal > 0 && m2Count >= 4) {
    return t("nasDetail.baysHybrid", { sata: sataTotal, m2: m2Count });
  }
  return formatBaysBadge(nas, locale);
}

export function buildNasDetailMetadata(locale: Locale, slug: string): Metadata {
  const nas = getNasModelBySlug(slug);
  if (nas === undefined) {
    notFound();
  }
  const t = createTranslator(locale);
  const cpu = getCpuProfileById(nas.cpu_id);
  const m2Count = getM2SlotsForNas(nas.id).length;
  const baysLabel = formatDetailBaysSummary(nas, m2Count, locale, t);
  const ramSummary =
    nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb
      ? `${String(nas.ram_official_max_gb)}GB / ${String(nas.ram_community_max_gb)}GB`
      : `${String(nas.ram_official_max_gb)}GB`;

  return buildPageMetadata({
    locale,
    pathname: `/nas/${nas.id}/`,
    title: t("nasDetail.seoTitle", { name: nas.full_name }),
    description: t("nasDetail.seoDesc", {
      name: nas.full_name,
      bays: baysLabel,
      cpu: cpu?.name ?? nas.cpu_id,
      ram: ramSummary,
      lan: `${String(nas.max_native_lan_gbps)}GbE`,
    }),
  });
}

function communityStatusTone(status: CompatibilityReport["community_status"]): "safe" | "caution" | "danger" {
  switch (status) {
    case "verified_working":
      return "safe";
    case "works_with_warning":
    case "works_with_script":
    case "unknown":
      return "caution";
    case "incompatible":
      return "danger";
  }
}

function formatModelStatusLabel(status: NasModel["status"]): string | null {
  switch (status) {
    case "current":
      return null;
    case "discontinued":
      return "Discontinued";
    case "upcoming":
      return "Upcoming";
    default:
      return String(status).replaceAll("_", " ");
  }
}

function extractCleanDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return url;
  }
}

interface SpecRow {
  readonly label: string;
  readonly value: string;
  readonly mono?: boolean;
}

interface SpecGroup {
  readonly id: string;
  readonly title: string;
  readonly confidence: ConfidenceTier;
  readonly sourceUrl: string;
  readonly verifiedDate: string;
  readonly policyVersion?: string | null;
  readonly rows: readonly SpecRow[];
}

export function NasDetailView({ locale, slug }: { readonly locale: Locale; readonly slug: string }) {
  const nas = getNasModelBySlug(slug);
  if (nas === undefined) {
    notFound();
  }

  const brand = getBrandById(nas.brand_id);
  const cpu = getCpuProfileById(nas.cpu_id);
  if (brand === undefined || cpu === undefined) {
    notFound();
  }

  const m2Slots = getM2SlotsForNas(nas.id);
  const compatReports = getCompatReportsForNas(nas.id);
  const compatibleRam = getCompatibleRamForNas(nas.id);
  const predecessor = nas.predecessor_id !== null ? getNasModelById(nas.predecessor_id) : undefined;
  const brandModelCount = getNasModelsByBrand(brand.id).length;

  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const baysLabel = formatDetailBaysSummary(nas, m2Slots.length, locale, t);
  const formFactorLabel = formatNasFormFactor(nas.form_factor);
  const lanSummary = formatLanPortsSummary(nas.lan_ports);
  const ramTypeLabel = formatRamType(nas.ram_type);
  const ramFormFactorLabel = formatRamFormFactor(nas.ram_form_factor);
  const primarySourceUrl = nas.source_urls[0] ?? nas.official_product_url;
  const canonicalUrl = `${SITE_URL}${localeHref(locale, `/nas/${nas.id}/`)}`;
  const statusTag = formatModelStatusLabel(nas.status);
  const localizedNote = getLocalizedNasNote(nas, locale);
  const localizedPcieNote = getLocalizedPcieExpansionNote(nas, locale);
  const expansionProtocolText = formatExpansionProtocol(nas.expansion_port_protocol, t);
  const missingExpansionUnits = nas.expansion_unit_models.filter(
    (unit) => !expansionProtocolText.toLowerCase().includes(unit.toLowerCase()),
  );
  const expansionPortDisplay =
    missingExpansionUnits.length > 0
      ? `${expansionProtocolText} (${missingExpansionUnits.join(", ")})`
      : expansionProtocolText;

  const factHeadline =
    nas.bays_35_sata === 0 && nas.bays_25_dedicated === 0
      ? `${baysLabel} NVMe NAS`
      : `${baysLabel} ${formFactorLabel} NAS`;

  const ramRangeSummary = `${String(nas.ram_stock_gb)}GB → ${String(nas.ram_official_max_gb)}GB${
    nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb
      ? ` (${String(nas.ram_community_max_gb)}GB comm.)`
      : ""
  } ${ramTypeLabel}`;

  const factSummary = [
    cpu.name,
    ramRangeSummary,
    nas.lan_ports.map((p) => `${String(p.count)}× ${String(p.speed_gbps)}GbE`).join(" + "),
    nas.os_name,
  ].join(" · ");

  const countryKey = `countries.${brand.country_code.toUpperCase()}`;
  const translatedCountry = t(countryKey);
  const countryLabel = translatedCountry === countryKey ? brand.country_code : translatedCountry;
  const brandDomain = extractCleanDomain(brand.official_url);

  const specGroups: readonly SpecGroup[] = [
    {
      id: "platform",
      title: t("detail.specGroupPlatform"),
      confidence: cpu.confidence,
      sourceUrl: cpu.source_url,
      verifiedDate: cpu.verified_date,
      rows: [
        {
          label: t("catalog.colCpu"),
          value: `${cpu.name} (${String(cpu.cores)}C / ${String(cpu.threads)}T)`,
        },
        { label: "iGPU", value: cpu.igpu_name ?? t("missing.not_applicable") },
        { label: "HDR Tone Mapping", value: formatHdrToneMappingTier(cpu.hdr_tone_mapping_tier) },
        { label: "Immich AI", value: formatImmichAccel(cpu.immich_accel) },
        { label: t("detail.specOs"), value: nas.os_name },
        {
          label: t("detail.specThirdPartyOs"),
          value: nas.supports_third_party_os ? t("detail.specThirdPartyYes") : t("detail.specThirdPartyNo"),
        },
        { label: t("catalog.colFormFactor"), value: formFactorLabel },
        { label: t("detail.specReleaseYear"), value: String(nas.release_year), mono: true },
      ],
    },
    {
      id: "storage",
      title: t("detail.specGroupStorage"),
      confidence: nas.confidence,
      sourceUrl: primarySourceUrl,
      verifiedDate: nas.verified_date,
      policyVersion: nas.drive_lock_min_os_ver,
      rows: [
        {
          label: t("catalog.colBays"),
          value:
            nas.bays_35_sata === 0 && nas.bays_25_dedicated === 0
              ? ui.allFlash
              : `${String(nas.bays_35_sata)}× 3.5" SATA${nas.bays_25_dedicated > 0 ? ` + ${String(nas.bays_25_dedicated)}× 2.5" SATA` : ""}`,
          mono: true,
        },
        { label: "M.2 NVMe", value: `${String(m2Slots.length)}×`, mono: true },
        {
          label: `${ui.sataLabel} ${t("catalog.colDriveLock")}`,
          value: formatDriveLockStatus(nas.sata_drive_lock_policy),
        },
        {
          label: `${ui.m2Label} ${t("catalog.colDriveLock")}`,
          value: formatDriveLockStatus(nas.m2_drive_lock_policy),
        },
        {
          label: t("detail.specExpansionPort"),
          value: expansionPortDisplay,
        },
        { label: "Max Bays (Expanded)", value: String(nas.max_bays_with_expansion), mono: true },
      ],
    },
    {
      id: "memory",
      title: t("detail.specGroupMemory"),
      confidence: nas.ram_confidence,
      sourceUrl: primarySourceUrl,
      verifiedDate: nas.verified_date,
      rows: [
        { label: "Stock RAM", value: `${String(nas.ram_stock_gb)} GB (${ramTypeLabel})`, mono: true },
        { label: t("detail.ramOfficial"), value: `${String(nas.ram_official_max_gb)} GB`, mono: true },
        {
          label: t("detail.ramCommunity"),
          value: nas.ram_community_max_gb !== null ? `${String(nas.ram_community_max_gb)} GB` : "—",
          mono: true,
        },
        {
          label: t("catalog.colFormFactor"),
          value: `${ramFormFactorLabel} · ${t("detail.ramSlotsTotal", { count: nas.ram_slots_total })} · ${t("detail.ramSoldered", { gb: nas.ram_soldered_gb })}`,
        },
        { label: "ECC", value: nas.ram_ecc_supported ? t("detail.ramEccYes") : t("detail.ramEccNo") },
      ],
    },
    {
      id: "network",
      title: t("detail.specGroupNetwork"),
      confidence: nas.confidence,
      sourceUrl: primarySourceUrl,
      verifiedDate: nas.verified_date,
      rows: [
        { label: t("catalog.colLan"), value: lanSummary, mono: true },
        {
          label: t("detail.specPcieSlot"),
          value:
            localizedPcieNote !== null && localizedPcieNote.trim().length > 0
              ? `${formatPcieExpansionSlot(nas.pcie_expansion_slot, t)} — ${localizedPcieNote}`
              : formatPcieExpansionSlot(nas.pcie_expansion_slot, t),
        },
        { label: t("detail.specUsbPorts"), value: nas.usb_ports_summary ?? t("missing.undisclosed") },
        { label: t("detail.specHdmi"), value: nas.hdmi_port ?? t("detail.expansionNone") },
      ],
    },
    {
      id: "power",
      title: t("detail.specGroupPowerNoise"),
      confidence: nas.power_confidence,
      sourceUrl: primarySourceUrl,
      verifiedDate: nas.verified_date,
      rows: [
        {
          label: t("detail.specSleepW"),
          value:
            nas.power_sleep_w !== null
              ? `${nas.power_sleep_w.toFixed(1)} W`
              : formatMissingLabel(nas.power_missing_reason, t),
          mono: nas.power_sleep_w !== null,
        },
        {
          label: t("detail.specIdleW"),
          value:
            nas.power_idle_w !== null
              ? `${nas.power_idle_w.toFixed(1)} W`
              : formatMissingLabel(nas.power_missing_reason, t),
          mono: nas.power_idle_w !== null,
        },
        {
          label: t("detail.specLoadW"),
          value:
            nas.power_load_w !== null
              ? `${nas.power_load_w.toFixed(1)} W`
              : formatMissingLabel(nas.power_missing_reason, t),
          mono: nas.power_load_w !== null,
        },
        {
          label: t("detail.specPsuW"),
          value: nas.power_psu_w !== null ? `${String(nas.power_psu_w)} W` : t("missing.undisclosed"),
          mono: nas.power_psu_w !== null,
        },
        {
          label: t("detail.specNoiseIdle"),
          value:
            nas.noise_idle_dba !== null
              ? `${nas.noise_idle_dba.toFixed(1)} dBA`
              : formatMissingLabel(nas.noise_missing_reason, t),
          mono: nas.noise_idle_dba !== null,
        },
        {
          label: t("detail.specNoiseLoad"),
          value:
            nas.noise_load_dba !== null
              ? `${nas.noise_load_dba.toFixed(1)} dBA`
              : formatMissingLabel(nas.noise_missing_reason, t),
          mono: nas.noise_load_dba !== null,
        },
      ],
    },
    {
      id: "physical",
      title: t("detail.specGroupPhysical"),
      confidence: nas.confidence,
      sourceUrl: primarySourceUrl,
      verifiedDate: nas.verified_date,
      rows: [
        {
          label: t("detail.specDimensions"),
          value:
            nas.dimensions_mm !== null
              ? `${String(nas.dimensions_mm.width)} × ${String(nas.dimensions_mm.height)} × ${String(nas.dimensions_mm.depth)} mm`
              : t("missing.undisclosed"),
          mono: nas.dimensions_mm !== null,
        },
        {
          label: t("detail.specWeight"),
          value: nas.weight_kg !== null ? `${nas.weight_kg.toFixed(2)} kg` : t("missing.undisclosed"),
          mono: nas.weight_kg !== null,
        },
      ],
    },
  ];

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: nas.full_name,
    sku: nas.id,
    model: nas.model_name,
    category: "Network Attached Storage",
    url: canonicalUrl,
    description: `${factHeadline}. ${factSummary}`,
    brand: {
      "@type": "Brand",
      name: brand.name,
    },
    ...(nas.msrp_usd !== null
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "USD",
            price: String(nas.msrp_usd),
            url: canonicalUrl,
            availability:
              nas.status === "discontinued" ? "https://schema.org/Discontinued" : "https://schema.org/InStock",
          },
        }
      : {}),
  };

  return (
    <div className="flex flex-col gap-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />

      {/* Top Breadcrumb + Title Row (grinderwiki product-desktop.png layout) */}
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link href={localeHref(locale, "/nas/")} className="hover:text-foreground hover:underline">
            {t("nav.catalog")}
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={localeHref(locale, `/brands/${brand.id}/`)} className="hover:text-foreground hover:underline">
            {brand.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-foreground">{nas.model_name}</span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <h1 className="break-long-word text-[26px] leading-[32px] font-bold tracking-tight text-foreground sm:text-[30px] sm:leading-[36px]">
              {nas.full_name}
            </h1>
            {statusTag !== null && <Badge variant="neutral">{statusTag}</Badge>}
          </div>

          <div className="flex shrink-0 items-center gap-4 text-sm font-medium text-foreground">
            <Link
              href={localeHref(locale, `/compare/?models=${nas.id}`)}
              className="inline-flex items-center gap-1.5 underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
            >
              <Scale className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>{t("catalog.addToCompare")}</span>
            </Link>
            <Link
              href={localeHref(locale, `/tco-calculator/?a=${nas.id}`)}
              className="inline-flex items-center gap-1.5 underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
            >
              <Calculator className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>{t("nav.tco")}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Width Centered High-Res Product Stage */}
      <LightboxImageStage image={getNasImage(nas.id)} name={nas.full_name} fallbackKind="nas" />

      {/* Main 2-column detail grid below stage (left clean editorial specs + right 360px sticky rail) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-8">
          {/* Clean Fact Summary Block */}
          <div className="flex flex-col gap-2">
            <h2 className="text-[22px] leading-7 font-semibold tracking-tight text-foreground">{factHeadline}</h2>
            <p className="break-long-word text-sm leading-6 text-muted-foreground">{factSummary}</p>
            {localizedNote !== null && (
              <p className="break-long-word pt-1 text-sm leading-6 text-foreground/90">{localizedNote}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground">
              <span className="spec-mono">{t("detail.lastVerified", { date: nas.verified_date })}</span>
              <span className="spec-mono">{nas.release_year}</span>
              {predecessor !== undefined && (
                <span>
                  {ui.predecessorLabel}:{" "}
                  <Link
                    href={localeHref(locale, `/nas/${predecessor.id}/`)}
                    className="font-medium text-foreground underline decoration-border underline-offset-2 hover:text-brand"
                  >
                    {predecessor.model_name}
                  </Link>
                </span>
              )}
              <SourceCitationPopover
                sourceUrl={primarySourceUrl}
                verifiedDate={nas.verified_date}
                confidence={nas.confidence}
                confidenceLabel={t(`confidence.${nas.confidence}`)}
                policyVersion={nas.drive_lock_min_os_ver}
                titleLabel={t("confidence.sourcePopoverTitle")}
                verifiedLabel={t("confidence.verifiedDate", { date: nas.verified_date })}
                openSourceLabel={t("confidence.openSource")}
              />
            </div>
          </div>

          {/* Brand Row ("Made by {brand.name}", aligned with grinderwiki) */}
          <div className="flex items-center gap-4 border-y border-border py-5">
            <Link href={localeHref(locale, `/brands/${brand.id}/`)} className="shrink-0">
              <BrandAvatar name={brand.name} icon={getBrandIcon(brand.id)} />
            </Link>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">
                {locale === "zh" ? "品牌：" : locale === "ja" ? "メーカー: " : `${t("catalog.filterBrand")}: `}
                <Link
                  href={localeHref(locale, `/brands/${brand.id}/`)}
                  className="font-semibold underline decoration-border underline-offset-4 hover:decoration-foreground"
                >
                  {brand.name}
                </Link>
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                <span>{countryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{t("brands.modelCount", { count: brandModelCount })}</span>
                <span aria-hidden="true">·</span>
                <a
                  href={brand.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline decoration-border underline-offset-2 hover:text-foreground"
                >
                  <span>{brandDomain}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </p>
            </div>
          </div>

          {/* 4 Critical Pitfall Checks */}
          <PitfallSummaryGrid nas={nas} cpu={cpu} m2Slots={m2Slots} locale={locale} />

          {/* Per-Slot M.2 NVMe Table */}
          <M2SlotTable nas={nas} m2Slots={m2Slots} locale={locale} />

          {/* Dual-Limit RAM Card */}
          <RamDualLimitCard nas={nas} compatibleRam={compatibleRam} locale={locale} />

          {/* Community & Official Compatibility Reports */}
          <section aria-labelledby="compat-reports-heading" className="flex flex-col gap-3">
            <div className="flex items-baseline gap-2">
              <h2
                id="compat-reports-heading"
                className="text-[18px] leading-[24px] font-semibold tracking-tight text-foreground"
              >
                {ui.compatReportsHeading}
              </h2>
              <span className="spec-mono text-xs text-muted-foreground">({compatReports.length})</span>
            </div>

            {compatReports.length === 0 ? (
              <Card>
                <CardContent className="py-4 text-sm text-muted-foreground">{ui.compatEmpty}</CardContent>
              </Card>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="px-2.5">{ui.compatPart}</TableHead>
                    <TableHead className="px-2.5">{ui.compatOfficial}</TableHead>
                    <TableHead className="px-2.5">{ui.compatCommunity}</TableHead>
                    <TableHead className="px-2.5">{ui.compatNotes}</TableHead>
                    <TableHead className="w-12 px-2 text-right">{t("confidence.sourceUrl")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {compatReports.map((rep) => (
                    <TableRow key={rep.id}>
                      <TableCell className="px-2.5 align-top">
                        <div className="flex flex-col gap-0.5">
                          <span className="break-long-word text-xs font-medium text-foreground">{rep.part_label}</span>
                          <span className="text-[11px] text-muted-foreground">
                            {formatPartCategory(rep.part_category)}
                            {rep.min_os_ver !== null ? ` · ${rep.min_os_ver}` : ""}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-2.5 align-top whitespace-nowrap">
                        <Badge
                          variant={
                            rep.official_status === "hcl_verified" || rep.official_status === "supported"
                              ? "safe"
                              : "neutral"
                          }
                        >
                          {formatCompatStatus(rep.official_status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-2.5 align-top whitespace-nowrap">
                        <StatusBadge
                          status={communityStatusTone(rep.community_status)}
                          label={formatCompatStatus(rep.community_status)}
                        />
                      </TableCell>
                      <TableCell className="px-2.5 align-top text-xs leading-5 text-muted-foreground">
                        <span className="break-long-word">{rep.notes ?? "—"}</span>
                      </TableCell>
                      <TableCell className="px-2 text-right align-top">
                        <SourceCitationPopover
                          sourceUrl={rep.source_url}
                          verifiedDate={rep.verified_date}
                          confidence={rep.confidence}
                          confidenceLabel={t(`confidence.${rep.confidence}`)}
                          policyVersion={rep.min_os_ver}
                          note={rep.notes}
                          titleLabel={t("confidence.sourcePopoverTitle")}
                          verifiedLabel={t("confidence.verifiedDate", { date: rep.verified_date })}
                          openSourceLabel={t("confidence.openSource")}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>

          {/* Grouped 2-Column Verified Specifications */}
          <section aria-labelledby="full-specs-heading" className="flex flex-col gap-5 border-t border-border pt-6">
            <h2
              id="full-specs-heading"
              className="text-[18px] leading-[24px] font-semibold tracking-tight text-foreground"
            >
              {ui.specsHeading}
            </h2>

            <div className="flex flex-col gap-6">
              {specGroups.map((group) => (
                <div key={group.id} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                    <h3 className="text-sm font-semibold text-foreground">{group.title}</h3>
                    <div className="flex items-center gap-1.5">
                      <ConfidenceBadge tier={group.confidence} label={t(`confidence.${group.confidence}`)} />
                      <SourceCitationPopover
                        sourceUrl={group.sourceUrl}
                        verifiedDate={group.verifiedDate}
                        confidence={group.confidence}
                        confidenceLabel={t(`confidence.${group.confidence}`)}
                        policyVersion={group.policyVersion ?? null}
                        titleLabel={t("confidence.sourcePopoverTitle")}
                        verifiedLabel={t("confidence.verifiedDate", { date: group.verifiedDate })}
                        openSourceLabel={t("confidence.openSource")}
                      />
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2">
                    {group.rows.map((row) => (
                      <div
                        key={row.label}
                        className="flex flex-col gap-0.5 border-b border-dashed border-border/80 pb-2.5 text-sm"
                      >
                        <dt className="text-xs text-muted-foreground">{row.label}</dt>
                        <dd className={cn("break-long-word font-medium text-foreground", row.mono && "spec-mono")}>
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT STICKY RAIL (360px) */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[88px]">
          {/* Sticky Summary Spec Card + Primary Teal CTA */}
          <NasStickyOverviewCard nas={nas} cpu={cpu} m2Slots={m2Slots} locale={locale} />

          {/* Dual-Tier Regional Buy Card + Zero-Pitfall Companion Kit */}
          <DualTierBuyCard nas={nas} brand={brand} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
