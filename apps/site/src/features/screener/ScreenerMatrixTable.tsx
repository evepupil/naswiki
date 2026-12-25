"use client";

import { formatCurrency } from "@homenas/catalog";
import type { ScreenerModelEvaluation } from "@homenas/nas-core";
import { Calculator, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProductTile } from "@/components/catalog/ProductTile";
import {
  Badge,
  buttonVariants,
  PillGroup,
  SourceCitationPopover,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, getLocaleMeta, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import {
  formatScreenerBaySummary,
  getConfidenceLabel,
  getScreenerExtraCopy,
  getTrafficStatusLabel,
} from "./screener-copy";

export interface ScreenerMatrixTableProps {
  readonly locale: Locale;
  readonly recommended: readonly ScreenerModelEvaluation[];
  readonly allEvaluations: readonly ScreenerModelEvaluation[];
}

type MatrixScope = "matching" | "all";

export function ScreenerMatrixTable({ locale, recommended, allEvaluations }: ScreenerMatrixTableProps) {
  const t = createTranslator(locale);
  const extra = getScreenerExtraCopy(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;
  const [scope, setScope] = useState<MatrixScope>("matching");

  const rows = scope === "matching" && recommended.length > 0 ? recommended : allEvaluations.slice(0, 40);
  const effectiveScope: MatrixScope = recommended.length === 0 ? "all" : scope;
  const topComparisonId = recommended[0]?.nas.id ?? "ugreen-dxp4800-plus";

  const popoverTitle = t("confidence.sourcePopoverTitle");
  const openSourceLabel = t("confidence.openSource");

  return (
    <section aria-labelledby="screener-matrix-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2
            id="screener-matrix-heading"
            className="text-[18px] leading-6 font-semibold tracking-tight text-foreground"
          >
            {t("screener.matrixHeading")}
          </h2>
          <span className="spec-mono text-xs text-muted-foreground">({rows.length})</span>
        </div>

        {recommended.length > 0 && (
          <PillGroup<MatrixScope>
            ariaLabel={t("screener.matrixHeading")}
            variant="segmented"
            size="xs"
            value={effectiveScope}
            onValueChange={setScope}
            options={[
              { value: "matching", label: `${extra.showMatchingOnly} (${String(recommended.length)})` },
              { value: "all", label: `${extra.showAllModels} (${String(Math.min(allEvaluations.length, 40))})` },
            ]}
          />
        )}
      </div>

      {/* Zero horizontal overflow at 1440px desktop via compact columns & 2-line wrapping; horizontal scroll kept on mobile */}
      <Table stickyFirstCol className="min-w-[780px] xl:min-w-0 xl:table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[23%] px-2.5 py-2.5 whitespace-normal">{t("screener.colModel")}</TableHead>
            <TableHead className="w-[13%] px-2 py-2.5 whitespace-normal">{t("screener.colTranscode")}</TableHead>
            <TableHead className="w-[18%] px-2 py-2.5 whitespace-normal">
              {t("screener.colSataLock")} / {t("screener.colM2Lock")}
            </TableHead>
            <TableHead className="w-[13%] px-2 py-2.5 whitespace-normal">{t("screener.colRam")}</TableHead>
            <TableHead className="w-[12%] px-2 py-2.5 whitespace-normal">{t("screener.colM2Speed")}</TableHead>
            <TableHead className="w-[11%] px-2 py-2.5 whitespace-normal">
              {t("screener.colLan")} · {t("screener.colNoise")}
            </TableHead>
            <TableHead className="w-[10%] px-2.5 py-2.5 text-right whitespace-normal">
              {t("catalog.colPrice")}
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {rows.map((item) => {
            const { nas, cpu, cells, driveLock, transcode } = item;
            const detailHref = localeHref(locale, `/nas/${nas.id}/`);
            const comparePartner =
              nas.id === topComparisonId
                ? (recommended[1]?.nas.id ??
                  (nas.id === "synology-ds925-plus" ? "ugreen-dxp4800-plus" : "synology-ds925-plus"))
                : topComparisonId;
            const tcoHref = localeHref(locale, `/tco-calculator/?a=${nas.id}&b=${comparePartner}`);

            const ramComm = nas.ram_community_max_gb ?? nas.ram_official_max_gb;
            const baySummary = formatScreenerBaySummary(nas, driveLock.m2SlotAnalysis.slotCount, locale);
            const priceLabel =
              item.priceInBudgetCurrency > 0
                ? formatCurrency(item.priceInBudgetCurrency, item.budgetCurrency, {
                    locale: bcp47,
                    maximumFractionDigits: 0,
                  })
                : "—";

            const m2SlotSummary =
              driveLock.m2SlotAnalysis.slotCount === 0
                ? extra.m2NoSlots
                : driveLock.m2SlotAnalysis.isAsymmetric
                  ? driveLock.m2SlotAnalysis.slots
                      .map((slot) =>
                        slot.interfaceType === "sata_m2"
                          ? "SATA"
                          : `G${String(slot.pcieGen ?? 3)}×${String(slot.pcieLanes ?? 2)}`,
                      )
                      .join(" / ")
                  : `${String(driveLock.m2SlotAnalysis.slotCount)}× ${
                      driveLock.m2SlotAnalysis.slots[0]?.interfaceType === "sata_m2"
                        ? "SATA"
                        : `Gen${String(driveLock.m2SlotAnalysis.slots[0]?.pcieGen ?? 3)}×${String(driveLock.m2SlotAnalysis.slots[0]?.pcieLanes ?? 2)}`
                    }`;

            return (
              <TableRow key={nas.id}>
                {/* Sticky Model Column with 36px real product thumbnail */}
                <TableCell className="px-2.5 py-2.5 align-top">
                  <div className="flex items-start gap-2">
                    <Link href={detailHref} className="shrink-0">
                      <ProductTile
                        image={getNasImage(nas.id)}
                        alt={nas.full_name}
                        fit="contain"
                        sizes="36px"
                        fallbackKind="nas"
                        className="size-9 rounded-lg border border-border/70"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Link
                        href={detailHref}
                        className="line-clamp-2 text-xs leading-4 font-semibold text-foreground hover:text-brand hover:underline"
                      >
                        {nas.full_name}
                      </Link>
                      <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[11px] leading-3.5 text-muted-foreground">
                        <span className="max-w-full truncate">{cpu.name}</span>
                        <span className="spec-mono">
                          · {baySummary} · {item.score.toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </TableCell>

                {/* 4K Transcode */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge
                        status={cells.transcode.status}
                        striped={cells.transcode.status === "danger"}
                        label={transcode.hasIgpu ? `~${String(transcode.est4kStreams)}× 4K` : t("status.blocked")}
                        className="px-1.5 py-0 text-[11px]"
                      />
                      <SourceCitationPopover
                        sourceUrl={cells.transcode.sourceUrl}
                        verifiedDate={cells.transcode.verifiedDate}
                        confidence={cells.transcode.confidence}
                        confidenceLabel={getConfidenceLabel(locale, cells.transcode.confidence)}
                        note={cells.transcode.detail}
                        titleLabel={popoverTitle}
                        verifiedLabel={t("confidence.verifiedDate", { date: cells.transcode.verifiedDate })}
                        openSourceLabel={openSourceLabel}
                        align="start"
                      />
                    </div>
                    <span className="line-clamp-2 text-[11px] leading-3.5 text-muted-foreground">
                      {transcode.hasIgpu ? (transcode.igpuName ?? "iGPU") : extra.noIgpuShort}
                    </span>
                  </div>
                </TableCell>

                {/* Separated SATA / M.2 Drive Lock */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge
                        status={driveLock.sata.status}
                        striped={driveLock.sata.status === "danger"}
                        label={`SATA: ${getTrafficStatusLabel(locale, driveLock.sata.status)}`}
                        className="px-1.5 py-0 text-[11px]"
                      />
                      {driveLock.sata.versionBadge !== null && (
                        <Badge variant="caution" className="px-1 py-0 text-[10px]">
                          {driveLock.sata.versionBadge}
                        </Badge>
                      )}
                      <SourceCitationPopover
                        sourceUrl={cells.drive_lock.sourceUrl}
                        verifiedDate={cells.drive_lock.verifiedDate}
                        confidence={cells.drive_lock.confidence}
                        confidenceLabel={getConfidenceLabel(locale, cells.drive_lock.confidence)}
                        {...(driveLock.sata.versionBadge !== null
                          ? { policyVersion: driveLock.sata.versionBadge }
                          : {})}
                        note={cells.drive_lock.detail}
                        titleLabel={popoverTitle}
                        verifiedLabel={t("confidence.verifiedDate", { date: cells.drive_lock.verifiedDate })}
                        openSourceLabel={openSourceLabel}
                        align="start"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge
                        status={driveLock.m2.status}
                        striped={driveLock.m2.status === "danger"}
                        label={`M.2: ${getTrafficStatusLabel(locale, driveLock.m2.status)}`}
                        className="px-1.5 py-0 text-[11px]"
                      />
                      {driveLock.m2.scriptWorkaroundAvailable && driveLock.m2.scriptUrl !== null && (
                        <a
                          href={driveLock.m2.scriptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[10px] font-medium text-foreground underline decoration-border underline-offset-2 hover:text-brand"
                        >
                          <span>007revad</span>
                          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </TableCell>

                {/* RAM Official / Community + Slots */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge
                        status={cells.memory.status}
                        striped={cells.memory.status === "danger"}
                        label={`${String(nas.ram_official_max_gb)}/${String(ramComm)}G`}
                        className="px-1.5 py-0 text-[11px]"
                      />
                      <SourceCitationPopover
                        sourceUrl={cells.memory.sourceUrl}
                        verifiedDate={cells.memory.verifiedDate}
                        confidence={cells.memory.confidence}
                        confidenceLabel={getConfidenceLabel(locale, cells.memory.confidence)}
                        note={cells.memory.detail}
                        titleLabel={popoverTitle}
                        verifiedLabel={t("confidence.verifiedDate", { date: cells.memory.verifiedDate })}
                        openSourceLabel={openSourceLabel}
                      />
                    </div>
                    <div className="spec-mono text-[11px] leading-3.5 text-muted-foreground">
                      {nas.ram_slots_total} {extra.slotsShort} · {nas.ram_stock_gb}G
                      {nas.ram_ecc_supported ? ` · ${extra.eccTag}` : ""}
                    </div>
                  </div>
                </TableCell>

                {/* M.2 Lanes */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="spec-mono text-[11px] leading-4 font-medium break-words text-foreground">
                        {m2SlotSummary}
                      </span>
                      {driveLock.m2SlotAnalysis.slotCount > 0 && (
                        <SourceCitationPopover
                          sourceUrl={driveLock.sourceUrl}
                          verifiedDate={driveLock.verifiedDate}
                          confidence={driveLock.confidence}
                          confidenceLabel={getConfidenceLabel(locale, driveLock.confidence)}
                          note={
                            driveLock.m2SlotAnalysis.warnings.length > 0
                              ? driveLock.m2SlotAnalysis.warnings.join(" ")
                              : driveLock.m2SlotAnalysis.slots
                                  .map((s) => `Slot ${String(s.slotIndex)}: ${s.label}`)
                                  .join(" · ")
                          }
                          titleLabel={popoverTitle}
                          verifiedLabel={t("confidence.verifiedDate", { date: driveLock.verifiedDate })}
                          openSourceLabel={openSourceLabel}
                        />
                      )}
                    </div>
                    {driveLock.m2SlotAnalysis.isAsymmetric && (
                      <Badge variant="caution" className="w-fit px-1 py-0 text-[10px]">
                        {extra.m2AsymmetricTag}
                      </Badge>
                    )}
                    {driveLock.m2SlotAnalysis.hasPcie3x1Bottleneck && (
                      <Badge variant="caution" className="w-fit px-1 py-0 text-[10px]">
                        {extra.m2Gen3x1Tag}
                      </Badge>
                    )}
                  </div>
                </TableCell>

                {/* LAN & Noise */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge
                        status={cells.network.status}
                        label={`${String(nas.max_native_lan_gbps)}GbE`}
                        showIcon={false}
                        className="px-1.5 py-0 text-[11px]"
                      />
                      <SourceCitationPopover
                        sourceUrl={cells.network.sourceUrl}
                        verifiedDate={cells.network.verifiedDate}
                        confidence={cells.network.confidence}
                        confidenceLabel={getConfidenceLabel(locale, cells.network.confidence)}
                        note={`${cells.network.detail} ${cells.noise.detail}`}
                        titleLabel={popoverTitle}
                        verifiedLabel={t("confidence.verifiedDate", { date: cells.network.verifiedDate })}
                        openSourceLabel={openSourceLabel}
                      />
                    </div>
                    <div className="spec-mono text-[11px] leading-3.5 text-muted-foreground">
                      {nas.noise_idle_dba !== null ? `${String(nas.noise_idle_dba)} dBA` : "—"} ·{" "}
                      {nas.power_idle_w !== null ? `${String(nas.power_idle_w)}W` : "—"}
                    </div>
                  </div>
                </TableCell>

                {/* MSRP & TCO Action */}
                <TableCell className="px-2.5 py-2.5 text-right align-top">
                  <div className="flex flex-col items-end gap-1">
                    <span className="spec-mono text-xs font-semibold whitespace-nowrap text-foreground">
                      {priceLabel}
                    </span>
                    <Link
                      href={tcoHref}
                      className={cn(buttonVariants({ variant: "outline", size: "xs" }), "h-6 px-2 text-[11px]")}
                    >
                      <Calculator className="h-3 w-3" aria-hidden="true" />
                      TCO
                    </Link>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </section>
  );
}
