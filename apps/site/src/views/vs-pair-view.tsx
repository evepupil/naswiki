import { formatCurrency } from "@homenas/catalog";
import type { Metadata } from "next";
import { ArrowRight, ArrowRightLeft, Calculator, ChevronRight, Zap } from "lucide-react";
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
} from "@/components/ui";
import {
  computeVsElectricityEstimate,
  evaluateNasForComparison,
  formatBaysSummary,
  formatExpansionProtocol,
  formatLanPorts,
  formatM2AllowedUsage,
  formatM2LockLabel,
  formatM2SlotCompact,
  formatNoisePair,
  formatPcieExpansionSlot,
  formatPowerTriplet,
  formatRamHeadline,
  formatSataLockLabel,
  getRecommendedWdRedPlusHdds,
  type RegionalPowerComparison,
} from "@/features/dynamic-compare/compare-helpers";
import { VsPurchasePanel } from "@/features/dynamic-compare/VsPurchasePanel";
import { curatedVsItems, getBrandById, getNasModelById, type CuratedVsItem } from "@/lib/catalog-data";
import { createTranslator, getLocaleMeta, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";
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
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-caution-accent" aria-hidden="true" />
            <span>{label}</span>
          </CardTitle>
          <Badge variant="neutral" className="spec-mono">
            {estimate.driveCount}× 8TB CMR · 3 yr
          </Badge>
        </div>
        <CardDescription className="spec-mono text-xs">4h load / 14h idle / 6h sleep · 26,280 h</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[var(--radius-md)] border border-border bg-background p-3">
            <div className="truncate text-xs font-semibold text-muted-foreground">{nasAName}</div>
            <div className="spec-mono mt-1 text-xl font-bold text-foreground">{costA}</div>
            <div className="spec-mono mt-1 text-[11px] text-muted-foreground">
              {t("tco.avgPower", { watts: estimate.powerA.averageWatts.toFixed(1) })} ·{" "}
              {t("tco.threeYearKwh", { kwh: Math.round(estimate.powerA.threeYearKwh) })}
            </div>
          </div>
          <div className="rounded-[var(--radius-md)] border border-border bg-background p-3">
            <div className="truncate text-xs font-semibold text-muted-foreground">{nasBName}</div>
            <div className="spec-mono mt-1 text-xl font-bold text-foreground">{costB}</div>
            <div className="spec-mono mt-1 text-[11px] text-muted-foreground">
              {t("tco.avgPower", { watts: estimate.powerB.averageWatts.toFixed(1) })} ·{" "}
              {t("tco.threeYearKwh", { kwh: Math.round(estimate.powerB.threeYearKwh) })}
            </div>
          </div>
        </div>
        <div className="rounded-[var(--radius-sm)] bg-secondary px-3 py-2 text-xs font-medium text-foreground">
          {winnerName !== null ? (
            <span>
              <strong className="text-brand">{winnerName}</strong> · <span className="spec-mono">-{savings}</span> (
              {t("tco.legendPower")})
            </span>
          ) : (
            <span>{t("tco.tieBanner")}</span>
          )}
        </div>
      </CardContent>
    </Card>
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
    <div className="flex flex-col gap-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href={localeHref(locale, "/")} className="hover:text-brand">
          {t("detail.breadcrumbHome")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href={localeHref(locale, "/compare/")} className="hover:text-brand">
          {t("nav.compare")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-foreground">{title}</span>
      </nav>

      {/* Hero Summary Card */}
      <Card variant="panel">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">{item.category}</Badge>
            <span className="spec-mono text-xs text-muted-foreground">
              {nasA.full_name} vs {nasB.full_name}
            </span>
          </div>
          <h1 className="break-long-word mt-1 text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="max-w-3xl text-base leading-6 text-muted-foreground">{summary}</p>
          <p className="mt-1 rounded-[var(--radius-md)] border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground">
            {item.highlight_reason}
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={tcoUrl}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground shadow-[var(--shadow-pill)] transition-[filter] duration-150 hover:brightness-92"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>{t("compare.openInTco")}</span>
            </Link>
            <Link
              href={localeHref(locale, "/migration/")}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-brand hover:text-brand"
            >
              <span>{t("detail.sendToMigration")}</span>
            </Link>
            <Link
              href={compareUrl}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-brand hover:text-brand"
            >
              <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t("home.matchupsViewAll")}</span>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* A vs B Critical Pitfall Traffic-Light Cards */}
      <section aria-labelledby="vs-pitfalls-heading" className="flex flex-col gap-4">
        <h2 id="vs-pitfalls-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
          {t("detail.pitfallsHeading")}
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[
            { bundle: evalA, brand: brandA },
            { bundle: evalB, brand: brandB },
          ].map(({ bundle, brand }) => {
            const { nas, transcode, driveLock } = bundle;
            return (
              <Card key={nas.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {brand !== undefined && (
                        <Link
                          href={localeHref(locale, `/brands/${brand.id}/`)}
                          className="text-xs font-semibold uppercase tracking-wide text-brand hover:underline"
                        >
                          {brand.name}
                        </Link>
                      )}
                      <CardTitle className="mt-0.5 text-lg">
                        <Link href={localeHref(locale, `/nas/${nas.id}/`)} className="hover:text-brand">
                          {nas.full_name}
                        </Link>
                      </CardTitle>
                      <CardDescription className="spec-mono text-xs">
                        {formatBaysSummary(nas)} · {formatLanPorts(nas)} · {nas.os_name}
                      </CardDescription>
                    </div>
                    <ConfidenceBadge tier={nas.confidence} label={t(`confidence.${nas.confidence}`)} />
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* 4K Transcode */}
                  <div className="rounded-[var(--radius-md)] border border-border bg-background p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("detail.pitfallTranscode")}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {transcode !== null && (
                        <StatusBadge
                          status={transcode.status}
                          striped={transcode.status === "danger"}
                          label={transcode.hasIgpu ? `~${String(transcode.est4kStreams)}× 4K` : t("status.blocked")}
                        />
                      )}
                      {transcode?.av1DecodeSupported && <Badge variant="neutral">AV1</Badge>}
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{transcode?.cpuName ?? nas.cpu_id}</p>
                  </div>

                  {/* SATA & M.2 Drive Lock */}
                  <div className="rounded-[var(--radius-md)] border border-border bg-background p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("detail.pitfallDriveLock")}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        status={driveLock.sata.status}
                        label={`SATA: ${formatSataLockLabel(nas.sata_drive_lock_policy, t)}`}
                        striped={driveLock.sata.status === "danger"}
                      />
                      <StatusBadge
                        status={driveLock.m2.status}
                        label={`M.2: ${formatM2LockLabel(nas.m2_drive_lock_policy, t)}`}
                        striped={driveLock.m2.status === "danger"}
                      />
                    </div>
                    {nas.drive_lock_min_os_ver !== null && (
                      <div className="mt-1.5">
                        <Badge variant="caution" className="spec-mono text-[11px]">
                          {nas.drive_lock_min_os_ver}
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Dual RAM Limits */}
                  <div className="rounded-[var(--radius-md)] border border-border bg-background p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("detail.pitfallRam")}
                    </div>
                    <div className="spec-mono mt-1.5 text-sm font-bold text-foreground">{formatRamHeadline(nas)}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <span>{t("detail.ramSlotsTotal", { count: nas.ram_slots_total })}</span>
                      <span>·</span>
                      <span>{nas.ram_ecc_supported ? t("detail.ramEccYes") : t("detail.ramEccNo")}</span>
                    </div>
                  </div>

                  {/* M.2 Speed & Power */}
                  <div className="rounded-[var(--radius-md)] border border-border bg-background p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("detail.pitfallM2Power")}
                    </div>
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
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Per-Slot M.2 & Dual-Limit RAM & Hardware Spec Matrix */}
      <section aria-labelledby="vs-matrix-heading" className="flex flex-col gap-4">
        <h2 id="vs-matrix-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
          {t("detail.m2TableHeading")} & {t("detail.specGroupMemory")}
        </h2>

        <Table stickyFirstCol>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[200px] min-w-[150px]">{t("catalog.colModel")}</TableHead>
              <TableHead className="min-w-[240px]">{nasA.full_name}</TableHead>
              <TableHead className="min-w-[240px]">{nasB.full_name}</TableHead>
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
                      {entry.nas.ram_stock_gb} GB {entry.nas.ram_type} ({entry.nas.ram_form_factor}) ·{" "}
                      {t("detail.ramSlotsTotal", { count: entry.nas.ram_slots_total })}
                      {entry.nas.ram_soldered_gb > 0
                        ? ` · ${t("detail.ramSoldered", { gb: entry.nas.ram_soldered_gb })}`
                        : ""}
                    </span>
                  </div>
                </TableCell>
              ))}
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
                    {entry.nas.expansion_unit_models.length > 0 && (
                      <span className="spec-mono text-xs text-muted-foreground">
                        {entry.nas.expansion_unit_models.join(", ")}
                      </span>
                    )}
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
                    <Badge variant={entry.nas.supports_third_party_os ? "safe" : "neutral"}>
                      {entry.nas.supports_third_party_os ? t("detail.specThirdPartyYes") : t("detail.specThirdPartyNo")}
                    </Badge>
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
      {(powerDe !== null || powerUs !== null) && (
        <section aria-labelledby="vs-power-heading" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="vs-power-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
                {t("tco.stackedHeading")} — {t("tco.electricityHeading")}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">{t("tco.subtitle")}</p>
            </div>
            <Link
              href={tcoUrl}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
            >
              <span>{t("compare.openInTco")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {powerDe !== null && (
              <PowerRegionCard
                estimate={powerDe}
                label={t("electricity.region.de")}
                nasAName={nasA.full_name}
                nasBName={nasB.full_name}
                locale={locale}
                t={t}
              />
            )}
            {powerUs !== null && (
              <PowerRegionCard
                estimate={powerUs}
                label={t("electricity.region.us")}
                nasAName={nasA.full_name}
                nasBName={nasB.full_name}
                locale={locale}
                t={t}
              />
            )}
          </div>
        </section>
      )}

      {/* Dual-Tier Regional Purchase Exits */}
      {brandA !== undefined && brandB !== undefined && (
        <VsPurchasePanel
          locale={locale}
          nasA={nasA}
          brandA={brandA}
          nasB={nasB}
          brandB={brandB}
          companionHdds={companionHdds}
        />
      )}

      {/* Related Matchups */}
      {relatedMatchups.length > 0 && (
        <section aria-labelledby="vs-related-heading" className="flex flex-col gap-4">
          <h2 id="vs-related-heading" className="text-[18px] leading-[24px] font-bold text-foreground">
            {t("home.matchupsHeading")}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedMatchups.map((rel) => (
              <Link key={rel.slug} href={localeHref(locale, `/vs/${rel.slug}/`)} className="group block">
                <Card variant="interactive" className="h-full">
                  <CardHeader className="pb-4">
                    <CardTitle className="group-hover:text-brand">{pickLocalizedText(rel.titles, locale)}</CardTitle>
                    <CardDescription className="line-clamp-2 text-xs">
                      {pickLocalizedText(rel.summaries, locale)}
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
