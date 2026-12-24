import type { CompatibilityReport, ConfidenceTier, Locale } from "@homenas/catalog";
import { ArrowRightLeft, Calculator, ChevronRight, ExternalLink, Scale } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  DualTierBuyCard,
  M2SlotTable,
  NasChassisPlaceholder,
  PitfallSummaryGrid,
  RamDualLimitCard,
  formatBaysBadge,
  formatExpansionProtocol,
  formatLanPortsSummary,
  formatMissingLabel,
  formatPcieExpansionSlot,
  getCatalogUiCopy,
} from "@/components/catalog";
import {
  Badge,
  Card,
  CardContent,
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
  buttonVariants,
} from "@/components/ui";
import {
  getBrandById,
  getCompatReportsForNas,
  getCompatibleRamForNas,
  getCpuProfileById,
  getM2SlotsForNas,
  getNasModelById,
  getNasModelBySlug,
} from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { SITE_URL, buildPageMetadata } from "@/lib/metadata";

export function buildNasDetailMetadata(locale: Locale, slug: string): Metadata {
  const nas = getNasModelBySlug(slug);
  if (nas === undefined) {
    notFound();
  }
  const t = createTranslator(locale);
  const cpu = getCpuProfileById(nas.cpu_id);
  const baysLabel = formatBaysBadge(nas, locale);
  const ramSummary =
    nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb
      ? `${String(nas.ram_official_max_gb)}GB (${String(nas.ram_community_max_gb)}GB comm.)`
      : `${String(nas.ram_official_max_gb)}GB`;

  return buildPageMetadata({
    locale,
    pathname: `/nas/${nas.id}/`,
    title: `${nas.full_name} — ${baysLabel} NAS Specs & Pitfalls | ${t("site.name")}`,
    description: `${nas.full_name}: ${baysLabel}, ${cpu?.name ?? nas.cpu_id}, ${String(nas.max_native_lan_gbps)}GbE LAN, RAM ${ramSummary}, ${nas.os_name}. Verified specs, drive lock status, M.2 lanes, and power draw.`,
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

  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const baysLabel = formatBaysBadge(nas, locale);
  const lanSummary = formatLanPortsSummary(nas.lan_ports);
  const primarySourceUrl = nas.source_urls[0] ?? nas.official_product_url;
  const canonicalUrl = `${SITE_URL}${localeHref(locale, `/nas/${nas.id}/`)}`;

  const factSummary = [
    `${baysLabel}`,
    `${cpu.name}${cpu.igpu_name !== null ? ` (${cpu.igpu_name})` : ""}`,
    `${String(nas.ram_stock_gb)}GB → ${String(nas.ram_official_max_gb)}GB${
      nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb
        ? ` / ${String(nas.ram_community_max_gb)}GB`
        : ""
    } ${nas.ram_type}`,
    lanSummary,
    nas.os_name,
  ].join(" · ");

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
          mono: false,
        },
        { label: "iGPU", value: cpu.igpu_name ?? t("missing.not_applicable") },
        { label: t("detail.specOs"), value: nas.os_name },
        {
          label: t("detail.specThirdPartyOs"),
          value: nas.supports_third_party_os ? t("detail.specThirdPartyYes") : t("detail.specThirdPartyNo"),
        },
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
          value: `${String(nas.bays_35_sata)}× 3.5" SATA${nas.bays_25_dedicated > 0 ? ` + ${String(nas.bays_25_dedicated)}× 2.5" SATA` : ""}`,
          mono: true,
        },
        { label: "M.2 NVMe", value: `${String(m2Slots.length)}×`, mono: true },
        {
          label: t("detail.specExpansionPort"),
          value: `${formatExpansionProtocol(nas.expansion_port_protocol, t)}${
            nas.expansion_unit_models.length > 0 ? ` (${nas.expansion_unit_models.join(", ")})` : ""
          }`,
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
        { label: "Stock RAM", value: `${String(nas.ram_stock_gb)} GB (${nas.ram_type})`, mono: true },
        { label: t("detail.ramOfficial"), value: `${String(nas.ram_official_max_gb)} GB`, mono: true },
        {
          label: t("detail.ramCommunity"),
          value: nas.ram_community_max_gb !== null ? `${String(nas.ram_community_max_gb)} GB` : "—",
          mono: true,
        },
        {
          label: t("catalog.colFormFactor"),
          value: `${nas.ram_form_factor} · ${t("detail.ramSlotsTotal", { count: nas.ram_slots_total })} · ${t("detail.ramSoldered", { gb: nas.ram_soldered_gb })}`,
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
        { label: t("detail.specPcieSlot"), value: formatPcieExpansionSlot(nas.pcie_expansion_slot, t) },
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
    description: factSummary,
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

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href={localeHref(locale, "/")} className="hover:text-brand hover:underline">
          {t("detail.breadcrumbHome")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <Link href={localeHref(locale, "/nas/")} className="hover:text-brand hover:underline">
          {t("nav.catalog")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <Link href={localeHref(locale, `/brands/${brand.id}/`)} className="hover:text-brand hover:underline">
          {brand.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="font-medium text-foreground">{nas.model_name}</span>
      </nav>

      {/* Main 2-column detail grid (left specs + right 360px sticky rail) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-6">
          {/* Hero Summary Card */}
          <Card variant="panel">
            <CardContent className="grid grid-cols-1 gap-5 pt-5 md:grid-cols-[240px_minmax(0,1fr)] md:items-center">
              <NasChassisPlaceholder
                bays35Sata={nas.bays_35_sata}
                bays25Dedicated={nas.bays_25_dedicated}
                m2SlotCount={m2Slots.length}
                formFactor={nas.form_factor}
                modelName={nas.model_name}
                brandName={brand.name}
                size="lg"
              />

              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link href={localeHref(locale, `/brands/${brand.id}/`)}>
                    <Badge variant="brand">{brand.name}</Badge>
                  </Link>
                  <Badge variant="outline" className="spec-mono">
                    {baysLabel}
                  </Badge>
                  <Badge variant="neutral" className="spec-mono">
                    {nas.release_year}
                  </Badge>
                  <ConfidenceBadge tier={nas.confidence} label={t(`confidence.${nas.confidence}`)} />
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

                <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
                  {nas.full_name}
                </h1>

                <p className="break-long-word text-sm leading-6 text-foreground">{factSummary}</p>

                {nas.notes !== null && (
                  <p className="break-long-word text-xs leading-5 text-muted-foreground">{nas.notes}</p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                  <span className="spec-mono">{t("detail.lastVerified", { date: nas.verified_date })}</span>
                  {predecessor !== undefined && (
                    <span>
                      {ui.predecessorLabel}:{" "}
                      <Link
                        href={localeHref(locale, `/nas/${predecessor.id}/`)}
                        className="font-medium text-brand hover:underline"
                      >
                        {predecessor.model_name}
                      </Link>
                    </span>
                  )}
                  <a
                    href={nas.official_product_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                  >
                    <span>{t("brands.officialSite")}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 4 Critical Pitfall Cards */}
          <PitfallSummaryGrid nas={nas} cpu={cpu} m2Slots={m2Slots} locale={locale} />

          {/* Per-Slot M.2 NVMe Table */}
          <M2SlotTable nas={nas} m2Slots={m2Slots} locale={locale} />

          {/* Dual-Limit RAM Card */}
          <RamDualLimitCard nas={nas} compatibleRam={compatibleRam} locale={locale} />

          {/* Community & Official Compatibility Reports */}
          <section aria-labelledby="compat-reports-heading" className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <h2 id="compat-reports-heading" className="text-[18px] leading-[24px] font-semibold text-foreground">
                {ui.compatReportsHeading}
              </h2>
              <Badge variant="neutral" className="spec-mono">
                {compatReports.length}
              </Badge>
            </div>

            {compatReports.length === 0 ? (
              <Card>
                <CardContent className="py-5 text-sm text-muted-foreground">{ui.compatEmpty}</CardContent>
              </Card>
            ) : (
              <Table stickyFirstCol>
                <TableHeader>
                  <TableRow>
                    <TableHead>{ui.compatPart}</TableHead>
                    <TableHead>{ui.compatOfficial}</TableHead>
                    <TableHead>{ui.compatCommunity}</TableHead>
                    <TableHead>{ui.compatMinOs}</TableHead>
                    <TableHead>{ui.compatNotes}</TableHead>
                    <TableHead className="text-right">{t("confidence.sourceUrl")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {compatReports.map((rep) => (
                    <TableRow key={rep.id}>
                      <TableCell className="min-w-[180px]">
                        <div className="flex flex-col gap-0.5">
                          <span className="break-long-word font-medium text-foreground">{rep.part_label}</span>
                          <span className="spec-mono text-[11px] text-muted-foreground uppercase">
                            {rep.part_category}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant={
                            rep.official_status === "hcl_verified" || rep.official_status === "supported"
                              ? "safe"
                              : "neutral"
                          }
                        >
                          {rep.official_status.replaceAll("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <StatusBadge
                          status={communityStatusTone(rep.community_status)}
                          label={rep.community_status.replaceAll("_", " ")}
                        />
                      </TableCell>
                      <TableCell className="spec-mono whitespace-nowrap text-xs text-muted-foreground">
                        {rep.min_os_ver ?? "—"}
                      </TableCell>
                      <TableCell className="min-w-[200px] text-xs leading-5 text-muted-foreground">
                        <span className="break-long-word">{rep.notes ?? "—"}</span>
                      </TableCell>
                      <TableCell className="text-right">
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

          {/* Full Grouped Specifications Table with Source Citations */}
          <section aria-labelledby="full-specs-heading" className="flex flex-col gap-3">
            <h2 id="full-specs-heading" className="text-[18px] leading-[24px] font-semibold text-foreground">
              {ui.specsHeading}
            </h2>

            <div className="flex flex-col gap-4">
              {specGroups.map((group) => (
                <Card key={group.id}>
                  <CardHeader className="flex-row items-center justify-between gap-2 border-b border-border py-3">
                    <CardTitle className="text-sm">{group.title}</CardTitle>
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
                  </CardHeader>
                  <CardContent className="p-0">
                    <dl className="divide-y divide-border">
                      {group.rows.map((row) => (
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
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT STICKY RAIL (360px) */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[88px]">
          {/* Interactive Tools Quick Entry Card */}
          <Card variant="panel">
            <CardContent className="flex flex-col gap-2.5 pt-5">
              <Link
                href={localeHref(locale, `/tco-calculator/?a=${nas.id}`)}
                className={cn(buttonVariants({ variant: "brand", size: "md" }), "w-full justify-between")}
              >
                <span className="inline-flex items-center gap-2">
                  <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("detail.sendToTco")}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>

              <Link
                href={localeHref(locale, `/migration/?to=${nas.id}`)}
                className={cn(buttonVariants({ variant: "outline", size: "md" }), "w-full justify-between")}
              >
                <span className="inline-flex items-center gap-2">
                  <ArrowRightLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("detail.sendToMigration")}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>

              <Link
                href={localeHref(locale, `/compare/?models=${nas.id}`)}
                className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "w-full justify-between")}
              >
                <span className="inline-flex items-center gap-2">
                  <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {t("detail.addToCompare")}
                </span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          {/* Dual-Tier Regional Buy Card + Zero-Pitfall Companion Kit */}
          <DualTierBuyCard nas={nas} brand={brand} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
