import { formatCurrency, type NasModel } from "@homenas/catalog";
import type { Metadata } from "next";
import { ArrowRight, ArrowRightLeft, Calculator, Zap } from "lucide-react";
import Link from "next/link";
import {
  ProductTile,
  SectionHeading,
  formatBaysBadge,
  formatDriveLockStatus,
  formatHdrToneMappingTier,
  formatImmichAccel,
  formatRamFormFactor,
  formatRamType,
} from "@/components/catalog";
import {
  Badge,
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
  computeVsElectricityEstimate,
  evaluateNasForComparison,
  formatBaysSummary,
  formatExpansionProtocol,
  formatLanPorts,
  formatM2AllowedUsage,
  formatM2SlotCompact,
  formatNoisePair,
  formatPcieExpansionSlot,
  formatPowerTriplet,
  formatRamHeadline,
  getRecommendedWdRedPlusHdds,
  type RegionalPowerComparison,
} from "@/features/dynamic-compare/compare-helpers";
import { VsPurchasePanel } from "@/features/dynamic-compare/VsPurchasePanel";
import {
  curatedVsItems,
  getBrandById,
  getCpuProfileById,
  getNasModelById,
  type CuratedVsItem,
} from "@/lib/catalog-data";
import { createTranslator, getLocaleMeta, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { buildPageMetadata } from "@/lib/metadata";

export function buildVsPairMetadata(locale: Locale, item: CuratedVsItem): Metadata {
  const t = createTranslator(locale);
  const title = pickLocalizedText(item.titles, locale);
  const summary = pickLocalizedText(item.summaries, locale);
  return buildPageMetadata({
    locale,
    pathname: `/vs/${item.slug}/`,
    title: `${title} — ${t("site.name")}`,
    description: summary,
  });
}

export interface VsPairViewProps {
  readonly locale: Locale;
  readonly item: CuratedVsItem;
}

function PowerRegionCard({
  estimate,
  label,
  nasAName,
  nasBName,
  locale,
  t,
}: {
  readonly estimate: RegionalPowerComparison;
  readonly label: string;
  readonly nasAName: string;
  readonly nasBName: string;
  readonly locale: Locale;
  readonly t: ReturnType<typeof createTranslator>;
}) {
  const bcp47 = getLocaleMeta(locale).bcp47;
  const costA = formatCurrency(estimate.powerA.threeYearElectricityCost, estimate.currency, {
    locale: bcp47,
  });
  const costB = formatCurrency(estimate.powerB.threeYearElectricityCost, estimate.currency, {
    locale: bcp47,
  });
  const savings = formatCurrency(estimate.savingsAmount, estimate.currency, {
    locale: bcp47,
  });

  const winnerName = estimate.lowerCostSide === "A" ? nasAName : estimate.lowerCostSide === "B" ? nasBName : null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Zap className="size-4 text-muted-foreground" aria-hidden="true" />
          <span>{label}</span>
        </h3>
        <span className="spec-mono text-xs text-muted-foreground">{estimate.driveCount}× 8TB CMR · 3 yr</span>
      </div>
      <p className="spec-mono text-xs text-muted-foreground">4h load / 14h idle / 6h sleep · 26,280 h</p>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-background p-3">
          <div className="truncate text-xs font-medium text-muted-foreground">{nasAName}</div>
          <div className="spec-mono mt-1 text-xl font-bold text-foreground">{costA}</div>
          <div className="spec-mono mt-1 text-[11px] text-muted-foreground">
            {t("tco.avgPower", { watts: estimate.powerA.averageWatts.toFixed(1) })} ·{" "}
            {t("tco.threeYearKwh", { kwh: Math.round(estimate.powerA.threeYearKwh) })}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-background p-3">
          <div className="truncate text-xs font-medium text-muted-foreground">{nasBName}</div>
          <div className="spec-mono mt-1 text-xl font-bold text-foreground">{costB}</div>
          <div className="spec-mono mt-1 text-[11px] text-muted-foreground">
            {t("tco.avgPower", { watts: estimate.powerB.averageWatts.toFixed(1) })} ·{" "}
            {t("tco.threeYearKwh", { kwh: Math.round(estimate.powerB.threeYearKwh) })}
          </div>
        </div>
      </div>

      <div className="rounded-lg bg-secondary px-3 py-2 text-xs font-medium text-foreground">
        {winnerName !== null ? (
          <span>
            <strong className="font-semibold">{winnerName}</strong> · <span className="spec-mono">-{savings}</span> (
            {t("tco.legendPower")})
          </span>
        ) : (
          <span>{t("tco.tieBanner")}</span>
        )}
      </div>
    </div>
  );
}

export function VsPairView({ locale, item }: VsPairViewProps) {
  const t = createTranslator(locale);
  const nasA = getNasModelById(item.nas_a_id);
  const nasB = getNasModelById(item.nas_b_id);

  if (nasA === undefined || nasB === undefined) {
    return null;
  }

  const brandA = getBrandById(nasA.brand_id);
  const brandB = getBrandById(nasB.brand_id);
  const evalA = evaluateNasForComparison(nasA);
  const evalB = evaluateNasForComparison(nasB);

  const title = pickLocalizedText(item.titles, locale);
  const summary = pickLocalizedText(item.summaries, locale);

  const powerDe = computeVsElectricityEstimate(nasA, nasB, "DE");
  const powerUs = computeVsElectricityEstimate(nasA, nasB, "US");
  const companionHdds = getRecommendedWdRedPlusHdds();

  const maxM2Slots = Math.max(evalA.m2Slots.length, evalB.m2Slots.length);

  const relatedMatchups = curatedVsItems
    .filter(
      (candidate) =>
        candidate.slug !== item.slug &&
        (candidate.nas_a_id === nasA.id ||
          candidate.nas_b_id === nasA.id ||
          candidate.nas_a_id === nasB.id ||
          candidate.nas_b_id === nasB.id),
    )
    .map((rel) => ({
      rel,
      relA: getNasModelById(rel.nas_a_id),
      relB: getNasModelById(rel.nas_b_id),
    }))
    .filter(
      (entry): entry is { rel: (typeof curatedVsItems)[number]; relA: NasModel; relB: NasModel } =>
        entry.relA !== undefined && entry.relB !== undefined,
    )
    .slice(0, 6);

  const tcoUrl = localeHref(
    locale,
    `/tco-calculator/?a=${encodeURIComponent(nasA.id)}&b=${encodeURIComponent(nasB.id)}`,
  );
  const compareUrl = localeHref(
    locale,
    `/compare/?models=${encodeURIComponent(nasA.id)},${encodeURIComponent(nasB.id)}`,
  );

  return (
    <div className="flex flex-col gap-10 pb-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={localeHref(locale, "/")} className="hover:text-foreground hover:underline">
              {t("detail.breadcrumbHome")}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={localeHref(locale, "/compare/")} className="hover:text-foreground hover:underline">
              {t("nav.compare")}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            {title}
          </li>
        </ol>
      </nav>

      {/* Hero Summary Panel with Dual Real NAS Product Photos */}
      <section className="rounded-xl border border-border bg-card p-5 md:p-6">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-7">
            <h1 className="break-long-word text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
              {title}
            </h1>
            <p className="text-sm leading-6 text-muted-foreground sm:text-base">{summary}</p>
            <p className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground">
              {item.highlight_reason}
            </p>

            <div className="mt-1 flex flex-wrap items-center gap-3">
              <Link
                href={tcoUrl}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-[var(--shadow-pill)] transition-[filter] duration-150 hover:brightness-92"
              >
                <Calculator className="size-4" aria-hidden="true" />
                <span>{t("compare.openInTco")}</span>
              </Link>
              <Link
                href={localeHref(locale, "/migration/")}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground"
              >
                <span>{t("detail.sendToMigration")}</span>
              </Link>
              <Link
                href={compareUrl}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground"
              >
                <ArrowRightLeft className="size-4" aria-hidden="true" />
                <span>{t("home.matchupsViewAll")}</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            {[nasA, nasB].map((nas) => (
              <Link
                key={nas.id}
                href={localeHref(locale, `/nas/${nas.id}/`)}
                className="group flex flex-col gap-2 rounded-xl border border-border bg-background p-2.5 transition-colors hover:border-foreground"
              >
                <ProductTile
                  image={getNasImage(nas.id)}
                  fit="contain"
                  priority
                  alt={nas.full_name}
                  sizes="(min-width: 1024px) 220px, 44vw"
                  fallbackLabel={nas.model_name}
                  fallbackKind="nas"
                  className="aspect-square w-full rounded-lg"
                  imageClassName="transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
                />
                <span className="truncate text-center text-xs font-semibold text-foreground">{nas.full_name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* A vs B Critical Pitfall Traffic-Light Cards */}
      <section aria-labelledby="vs-pitfalls-heading" className="flex flex-col gap-4">
        <SectionHeading id="vs-pitfalls-heading" title={t("detail.pitfallsHeading")} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[
            { bundle: evalA, brand: brandA },
            { bundle: evalB, brand: brandB },
          ].map(({ bundle, brand }) => {
            const { nas, transcode, driveLock } = bundle;
            const cpu = getCpuProfileById(nas.cpu_id);
            return (
              <div key={nas.id} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <ProductTile
                      image={getNasImage(nas.id)}
                      fit="contain"
                      alt=""
                      sizes="48px"
                      fallbackKind="nas"
                      className="size-12 shrink-0 rounded-lg border border-border"
                    />
                    <div className="min-w-0">
                      {brand !== undefined ? (
                        <Link
                          href={localeHref(locale, `/brands/${brand.id}/`)}
                          className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                        >
                          {brand.name}
                        </Link>
                      ) : null}
                      <h3 className="truncate text-base font-semibold text-foreground">
                        <Link href={localeHref(locale, `/nas/${nas.id}/`)} className="hover:underline">
                          {nas.full_name}
                        </Link>
                      </h3>
                      <p className="spec-mono truncate text-xs text-muted-foreground">
                        {formatBaysSummary(nas)} · {formatLanPorts(nas)} · {nas.os_name}
                      </p>
                    </div>
                  </div>
                  <ConfidenceBadge tier={nas.confidence} label={t(`confidence.${nas.confidence}`)} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* 4K Transcode */}
                  <div className="rounded-lg border border-border bg-background p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">{t("detail.pitfallTranscode")}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {transcode !== null ? (
                        <StatusBadge
                          status={transcode.status}
                          striped={transcode.status === "danger"}
                          label={transcode.hasIgpu ? `~${String(transcode.est4kStreams)}× 4K` : t("status.blocked")}
                        />
                      ) : null}
                      {transcode?.av1DecodeSupported ? <Badge variant="neutral">AV1</Badge> : null}
                    </div>
                    <p className="mt-1.5 truncate text-xs text-muted-foreground">
                      {transcode?.cpuName ?? nas.cpu_id}
                      {cpu !== undefined ? ` · ${formatHdrToneMappingTier(cpu.hdr_tone_mapping_tier)}` : ""}
                    </p>
                  </div>

                  {/* SATA & M.2 Drive Lock */}
                  <div className="rounded-lg border border-border bg-background p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">{t("detail.pitfallDriveLock")}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        status={driveLock.sata.status}
                        label={`SATA: ${formatDriveLockStatus(nas.sata_drive_lock_policy)}`}
                        striped={driveLock.sata.status === "danger"}
                      />
                      <StatusBadge
                        status={driveLock.m2.status}
                        label={`M.2: ${formatDriveLockStatus(nas.m2_drive_lock_policy)}`}
                        striped={driveLock.m2.status === "danger"}
                      />
                    </div>
                    {nas.drive_lock_min_os_ver !== null ? (
                      <div className="mt-1.5">
                        <Badge variant="outline" className="spec-mono text-[11px]">
                          {nas.drive_lock_min_os_ver}
                        </Badge>
                      </div>
                    ) : null}
                  </div>

                  {/* Dual RAM Limits */}
                  <div className="rounded-lg border border-border bg-background p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">{t("detail.pitfallRam")}</div>
                    <div className="spec-mono mt-1.5 text-sm font-bold text-foreground">{formatRamHeadline(nas)}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                      <span>{formatRamType(nas.ram_type)}</span>
                      <span>·</span>
                      <span>{formatRamFormFactor(nas.ram_form_factor)}</span>
                      <span>·</span>
                      <span>{t("detail.ramSlotsTotal", { count: nas.ram_slots_total })}</span>
                    </div>
                  </div>

                  {/* M.2 Speed & Power */}
                  <div className="rounded-lg border border-border bg-background p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">{t("detail.pitfallM2Power")}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        status={driveLock.m2SlotAnalysis.status}
                        label={
                          driveLock.m2SlotAnalysis.slotCount > 0
                            ? `${String(driveLock.m2SlotAnalysis.slotCount)}× M.2`
                            : t("missing.not_applicable")
                        }
                      />
                      <span className="spec-mono text-xs font-semibold text-foreground">
                        {nas.power_idle_w !== null ? `${nas.power_idle_w.toFixed(1)} W idle` : "—"}
                      </span>
                    </div>
                    <p className="spec-mono mt-1 text-[11px] text-muted-foreground">{formatPowerTriplet(nas, t)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Per-Slot M.2 & Dual-Limit RAM & Hardware Spec Matrix */}
      <section aria-labelledby="vs-matrix-heading" className="flex flex-col gap-4">
        <SectionHeading
          id="vs-matrix-heading"
          title={`${t("detail.m2TableHeading")} & ${t("detail.specGroupMemory")}`}
        />

        <Table stickyFirstCol>
          <TableHeader>
            <TableRow className="bg-card hover:bg-transparent">
              <TableHead className="w-[200px] min-w-[150px] align-top pt-4">{t("catalog.colModel")}</TableHead>
              {[nasA, nasB].map((nas) => (
                <TableHead key={nas.id} className="min-w-[240px] py-4 align-top whitespace-normal">
                  <div className="flex items-center gap-3">
                    <ProductTile
                      image={getNasImage(nas.id)}
                      fit="contain"
                      alt=""
                      sizes="48px"
                      fallbackKind="nas"
                      className="size-12 shrink-0 rounded-lg border border-border"
                    />
                    <Link
                      href={localeHref(locale, `/nas/${nas.id}/`)}
                      className="text-sm font-semibold text-foreground hover:underline"
                    >
                      {nas.full_name}
                    </Link>
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="text-xs font-semibold text-muted-foreground">
                {t("detail.ramOfficial")} / {t("detail.ramCommunity")}
              </TableCell>
              {[evalA, evalB].map((entry) => (
                <TableCell key={`ram-${entry.nas.id}`}>
                  <div className="flex flex-col gap-1">
                    <span className="spec-mono font-semibold text-foreground">{formatRamHeadline(entry.nas)}</span>
                    <span className="text-xs text-muted-foreground">
                      {entry.nas.ram_stock_gb} GB {formatRamType(entry.nas.ram_type)} (
                      {formatRamFormFactor(entry.nas.ram_form_factor)}) ·{" "}
                      {t("detail.ramSlotsTotal", { count: entry.nas.ram_slots_total })}
                      {entry.nas.ram_soldered_gb > 0
                        ? ` · ${t("detail.ramSoldered", { gb: entry.nas.ram_soldered_gb })}`
                        : ""}
                    </span>
                  </div>
                </TableCell>
              ))}
            </TableRow>

            <TableRow>
              <TableCell className="text-xs font-semibold text-muted-foreground">
                {t("detail.pitfallTranscode")}
              </TableCell>
              {[evalA, evalB].map((entry) => {
                const cpu = getCpuProfileById(entry.nas.cpu_id);
                return (
                  <TableCell key={`tc-${entry.nas.id}`}>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-foreground">
                        {entry.transcode?.cpuName ?? entry.nas.cpu_id}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {cpu !== undefined ? formatHdrToneMappingTier(cpu.hdr_tone_mapping_tier) : "—"}
                        {entry.transcode !== null ? ` · ${formatImmichAccel(entry.transcode.immichAccel)}` : ""}
                      </span>
                    </div>
                  </TableCell>
                );
              })}
            </TableRow>

            {Array.from({ length: Math.max(maxM2Slots, 1) }, (_, idx) => {
              const slotNum = idx + 1;
              const slotA = evalA.m2Slots[idx];
              const slotB = evalB.m2Slots[idx];
              return (
                <TableRow key={`m2-slot-${String(slotNum)}`}>
                  <TableCell className="text-xs font-semibold text-muted-foreground">
                    M.2 {t("detail.m2Slot", { index: slotNum })}
                  </TableCell>
                  {[slotA, slotB].map((slot, sideIdx) => (
                    <TableCell key={`slot-${String(slotNum)}-${String(sideIdx)}`}>
                      {slot !== undefined ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="spec-mono text-xs font-medium text-foreground">
                            {formatM2SlotCompact(slot)}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {formatM2AllowedUsage(slot.allowed_usage, t)}
                            {slot.heatsink_clearance_mm !== null ? ` · ${String(slot.heatsink_clearance_mm)} mm` : ""}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">{t("missing.not_applicable")}</span>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}

            <TableRow>
              <TableCell className="text-xs font-semibold text-muted-foreground">{t("tco.rowLan")}</TableCell>
              {[evalA, evalB].map((entry) => (
                <TableCell key={`lan-${entry.nas.id}`}>
                  <div className="flex flex-col gap-0.5">
                    <span className="spec-mono font-medium text-foreground">{formatLanPorts(entry.nas)}</span>
                    <span className="text-xs text-muted-foreground">
                      {t("detail.specPcieSlot")}: {formatPcieExpansionSlot(entry.nas.pcie_expansion_slot)}
                    </span>
                  </div>
                </TableCell>
              ))}
            </TableRow>

            <TableRow>
              <TableCell className="text-xs font-semibold text-muted-foreground">{t("tco.rowExpansion")}</TableCell>
              {[evalA, evalB].map((entry) => (
                <TableCell key={`exp-${entry.nas.id}`}>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-foreground">
                      {formatExpansionProtocol(entry.nas.expansion_port_protocol, t)}
                    </span>
                    {entry.nas.expansion_unit_models.length > 0 ? (
                      <span className="spec-mono text-xs text-muted-foreground">
                        {entry.nas.expansion_unit_models.join(", ")}
                      </span>
                    ) : null}
                  </div>
                </TableCell>
              ))}
            </TableRow>

            <TableRow>
              <TableCell className="text-xs font-semibold text-muted-foreground">
                {t("detail.specOs")} / {t("detail.specThirdPartyOs")}
              </TableCell>
              {[evalA, evalB].map((entry) => (
                <TableCell key={`os-${entry.nas.id}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{entry.nas.os_name}</span>
                    <span className="text-xs text-muted-foreground">
                      (
                      {entry.nas.supports_third_party_os ? t("detail.specThirdPartyYes") : t("detail.specThirdPartyNo")}
                      )
                    </span>
                  </div>
                </TableCell>
              ))}
            </TableRow>

            <TableRow>
              <TableCell className="text-xs font-semibold text-muted-foreground">{t("tco.rowNoise")}</TableCell>
              {[evalA, evalB].map((entry) => (
                <TableCell key={`noise-${entry.nas.id}`} className="spec-mono">
                  {formatNoisePair(entry.nas, t)}
                </TableCell>
              ))}
            </TableRow>

            <TableRow>
              <TableCell className="text-xs font-semibold text-muted-foreground">
                {t("confidence.sourcePopoverTitle")}
              </TableCell>
              {[evalA, evalB].map((entry) => (
                <TableCell key={`src-${entry.nas.id}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <ConfidenceBadge tier={entry.nas.confidence} label={t(`confidence.${entry.nas.confidence}`)} />
                    <SourceCitationPopover
                      sourceUrl={entry.nas.source_urls[0] ?? entry.nas.official_product_url}
                      verifiedDate={entry.nas.verified_date}
                      confidence={entry.nas.confidence}
                      confidenceLabel={t(`confidence.${entry.nas.confidence}`)}
                      policyVersion={entry.nas.drive_lock_min_os_ver}
                      note={entry.nas.notes}
                      titleLabel={t("confidence.sourcePopoverTitle")}
                      verifiedLabel={t("confidence.verifiedDate", { date: entry.nas.verified_date })}
                      openSourceLabel={t("confidence.openSource")}
                    />
                  </div>
                </TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </section>

      {/* 3-Year Germany & US Electricity Cost Delta */}
      {powerDe !== null || powerUs !== null ? (
        <section aria-labelledby="vs-power-heading" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <SectionHeading
              id="vs-power-heading"
              title={`${t("tco.stackedHeading")} — ${t("tco.electricityHeading")}`}
            />
            <Link
              href={tcoUrl}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-2"
            >
              <span>{t("compare.openInTco")}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {powerDe !== null ? (
              <PowerRegionCard
                estimate={powerDe}
                label={t("electricity.region.de")}
                nasAName={nasA.full_name}
                nasBName={nasB.full_name}
                locale={locale}
                t={t}
              />
            ) : null}
            {powerUs !== null ? (
              <PowerRegionCard
                estimate={powerUs}
                label={t("electricity.region.us")}
                nasAName={nasA.full_name}
                nasBName={nasB.full_name}
                locale={locale}
                t={t}
              />
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Dual-Tier Regional Purchase Exits */}
      {brandA !== undefined && brandB !== undefined ? (
        <VsPurchasePanel
          locale={locale}
          nasA={nasA}
          brandA={brandA}
          nasB={nasB}
          brandB={brandB}
          companionHdds={companionHdds}
        />
      ) : null}

      {/* Related Matchups */}
      {relatedMatchups.length > 0 ? (
        <section aria-labelledby="vs-related-heading" className="flex flex-col gap-4 border-t border-border pt-8">
          <SectionHeading
            id="vs-related-heading"
            title={t("home.matchupsHeading")}
            href={localeHref(locale, "/compare/")}
          />
          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {relatedMatchups.map(({ rel, relA, relB }) => {
              const relTitle = pickLocalizedText(rel.titles, locale);
              const caption = `${formatBaysBadge(relA, locale)} ${String(relA.max_native_lan_gbps)}GbE · ${formatBaysBadge(relB, locale)} ${String(relB.max_native_lan_gbps)}GbE`;
              return (
                <article key={rel.slug} className="group relative">
                  <div className="grid grid-cols-2 gap-0.5 overflow-hidden rounded-xl border border-border/60">
                    {[relA, relB].map((nas) => (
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
                      href={localeHref(locale, `/vs/${rel.slug}/`)}
                      className="after:absolute after:inset-0 after:rounded-xl"
                    >
                      {relTitle}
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
