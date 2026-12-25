"use client";

import type { NasModel } from "@homenas/catalog";
import { DEFAULT_SYNOLOGY_M2_SCRIPT_URL, evaluateDriveLock } from "@homenas/nas-core";
import { ExternalLink, Info } from "lucide-react";
import Link from "next/link";
import { formatDriveLockStatus, formatRamType } from "@/components/catalog/format-helpers";
import { ProductTile } from "@/components/catalog/ProductTile";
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
import { getNasModelById, nasM2Slots } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { getConfidenceLabel } from "../screener/screener-copy";
import { getMigrationExtraCopy } from "./migration-copy";

const BENCHMARK_MODEL_IDS: readonly string[] = [
  "synology-ds423-plus",
  "synology-ds224-plus",
  "synology-ds920-plus",
  "synology-ds923-plus",
  "synology-ds925-plus",
  "terramaster-f4-424-pro",
  "ugreen-dxp4800-plus",
];

export interface MigrationRamScriptMatrixProps {
  readonly locale: Locale;
  readonly sourceNasId: string;
  readonly targetNasIds: readonly string[];
  readonly willingToRunScript: boolean;
}

export function MigrationRamScriptMatrix({
  locale,
  sourceNasId,
  targetNasIds,
  willingToRunScript,
}: MigrationRamScriptMatrixProps) {
  const t = createTranslator(locale);
  const extra = getMigrationExtraCopy(locale);

  const orderedIds: string[] = [];
  const seen = new Set<string>();
  const pushUnique = (id: string): void => {
    if (!seen.has(id) && getNasModelById(id) !== undefined) {
      seen.add(id);
      orderedIds.push(id);
    }
  };

  pushUnique(sourceNasId);
  for (const id of targetNasIds) {
    pushUnique(id);
  }
  for (const id of BENCHMARK_MODEL_IDS) {
    pushUnique(id);
  }

  const models: readonly NasModel[] = orderedIds
    .map((id) => getNasModelById(id))
    .filter((n): n is NasModel => n !== undefined);

  const targetSet = new Set(targetNasIds);

  return (
    <section aria-labelledby="migration-ram-matrix-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="migration-ram-matrix-heading"
          className="text-[18px] leading-6 font-semibold tracking-tight text-foreground"
        >
          {t("migration.scriptTableHeading")}
        </h2>
        <a
          href={DEFAULT_SYNOLOGY_M2_SCRIPT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline decoration-border underline-offset-2 hover:text-brand"
        >
          <span>007revad / Synology_enable_M2_volume</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>

      {/* Zero horizontal overflow at 1440px desktop; M.2 policy and 007revad script columns remain 100% visible */}
      <Table stickyFirstCol className="min-w-[740px] xl:min-w-0 xl:table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[23%] px-2.5 py-2.5 whitespace-normal">{t("migration.colChassis")}</TableHead>
            <TableHead className="w-[10%] px-2 py-2.5 whitespace-normal">{t("migration.colOffRam")}</TableHead>
            <TableHead className="w-[14%] px-2 py-2.5 whitespace-normal">{t("migration.colUnoffRam")}</TableHead>
            <TableHead className="w-[14%] px-2 py-2.5 whitespace-normal">{t("migration.colSlots")}</TableHead>
            <TableHead className="w-[12%] px-2 py-2.5 whitespace-normal">{t("migration.colSataPolicy")}</TableHead>
            <TableHead className="w-[14%] px-2 py-2.5 whitespace-normal">{t("migration.colM2Policy")}</TableHead>
            <TableHead className="w-[13%] px-2.5 py-2.5 whitespace-normal">{t("migration.colScript")}</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {models.map((nas) => {
            const driveLock = evaluateDriveLock(nas, nasM2Slots, {
              freedomPolicy: willingToRunScript ? "require_open_sata" : "require_open_m2_no_script",
              allowCommunityScript: willingToRunScript,
            });
            const commMax = nas.ram_community_max_gb ?? nas.ram_official_max_gb;
            const hasUnofficialHeadroom = commMax > nas.ram_official_max_gb;
            const isSource = nas.id === sourceNasId;
            const isTarget = targetSet.has(nas.id);
            const sourceUrl = nas.source_urls[0] ?? nas.official_product_url;

            return (
              <TableRow key={nas.id}>
                {/* Sticky Model with 36px real chassis thumbnail */}
                <TableCell className="px-2.5 py-2.5 align-top">
                  <div className="flex items-start gap-2">
                    <Link href={localeHref(locale, `/nas/${nas.id}/`)} className="shrink-0">
                      <ProductTile
                        image={getNasImage(nas.id)}
                        alt={nas.full_name}
                        fit="contain"
                        sizes="36px"
                        fallbackKind="nas"
                        className="size-9 rounded-lg border border-border/70"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-col gap-1">
                      <Link
                        href={localeHref(locale, `/nas/${nas.id}/`)}
                        className="line-clamp-2 text-xs leading-4 font-semibold text-foreground hover:text-brand hover:underline"
                      >
                        {nas.full_name}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1">
                        {isSource && (
                          <Badge variant="brand" className="px-1 py-0 text-[10px]">
                            {extra.sourceTag}
                          </Badge>
                        )}
                        {isTarget && (
                          <Badge variant="outline" className="px-1 py-0 text-[10px]">
                            {extra.targetTag}
                          </Badge>
                        )}
                        <ConfidenceBadge
                          tier={nas.ram_confidence}
                          label={getConfidenceLabel(locale, nas.ram_confidence)}
                        />
                      </div>
                    </div>
                  </div>
                </TableCell>

                {/* Official RAM */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-col gap-0.5">
                    <span className="spec-mono text-xs font-semibold text-foreground">
                      {nas.ram_official_max_gb} GB
                    </span>
                    <span className="spec-mono text-[11px] leading-3.5 text-muted-foreground">
                      {nas.ram_stock_gb}G {extra.stockShort}
                    </span>
                  </div>
                </TableCell>

                {/* Community Tested RAM */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-wrap items-center gap-1">
                    {hasUnofficialHeadroom ? (
                      <Badge variant="caution" className="spec-mono px-1.5 py-0 text-[11px] font-semibold">
                        {nas.ram_official_max_gb}→{commMax}G
                      </Badge>
                    ) : (
                      <span className="spec-mono text-xs font-semibold text-foreground">{commMax} GB</span>
                    )}
                    <SourceCitationPopover
                      sourceUrl={sourceUrl}
                      verifiedDate={nas.verified_date}
                      confidence={nas.ram_confidence}
                      confidenceLabel={getConfidenceLabel(locale, nas.ram_confidence)}
                      note={
                        nas.ram_notes ??
                        `${nas.model_name}: ${String(nas.ram_official_max_gb)}GB official / ${String(commMax)}GB community max (${String(nas.ram_slots_total)} slots).`
                      }
                      titleLabel={t("confidence.sourcePopoverTitle")}
                      verifiedLabel={t("confidence.verifiedDate", { date: nas.verified_date })}
                      openSourceLabel={t("confidence.openSource")}
                    />
                  </div>
                </TableCell>

                {/* Physical Slots + Soldered + Clean RAM Type */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-col gap-0.5">
                    <span className="spec-mono text-[11px] leading-4 font-medium text-foreground">
                      {nas.ram_slots_total} {extra.slotsShort}
                      {nas.ram_soldered_gb > 0 ? ` + ${String(nas.ram_soldered_gb)}G ${extra.solderedShort}` : ""}
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[11px] text-muted-foreground">{formatRamType(nas.ram_type)}</span>
                      {nas.ram_ecc_supported && (
                        <Badge variant="neutral" className="px-1 py-0 text-[10px]">
                          {extra.eccTag}
                        </Badge>
                      )}
                    </div>
                  </div>
                </TableCell>

                {/* SATA Policy */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-wrap items-center gap-1">
                    <StatusBadge
                      status={driveLock.sata.status}
                      label={formatDriveLockStatus(driveLock.sata.policy)}
                      className="px-1.5 py-0 text-[11px]"
                    />
                    {driveLock.sata.versionBadge !== null && (
                      <Badge variant="caution" className="px-1 py-0 text-[10px]">
                        {driveLock.sata.versionBadge}
                      </Badge>
                    )}
                  </div>
                </TableCell>

                {/* M.2 Policy */}
                <TableCell className="px-2 py-2.5 align-top">
                  <div className="flex flex-wrap items-center gap-1">
                    <StatusBadge
                      status={driveLock.m2.status}
                      striped={driveLock.m2.status === "danger"}
                      label={
                        driveLock.m2.policy === "not_applicable"
                          ? t("missing.not_applicable")
                          : formatDriveLockStatus(driveLock.m2.policy)
                      }
                      className="px-1.5 py-0 text-[11px]"
                    />
                    <SourceCitationPopover
                      sourceUrl={driveLock.sourceUrl}
                      verifiedDate={driveLock.verifiedDate}
                      confidence={driveLock.confidence}
                      confidenceLabel={getConfidenceLabel(locale, driveLock.confidence)}
                      {...(driveLock.sata.versionBadge !== null ? { policyVersion: driveLock.sata.versionBadge } : {})}
                      note={driveLock.m2.note}
                      titleLabel={t("confidence.sourcePopoverTitle")}
                      verifiedLabel={t("confidence.verifiedDate", { date: driveLock.verifiedDate })}
                      openSourceLabel={t("confidence.openSource")}
                    />
                  </div>
                </TableCell>

                {/* 007revad Script Applicability */}
                <TableCell className="px-2.5 py-2.5 align-top">
                  {driveLock.m2.policy === "open" || driveLock.m2.policy === "not_applicable" ? (
                    <span className="text-[11px] leading-4 text-muted-foreground">
                      {t("migration.scriptNotNeeded")}
                    </span>
                  ) : driveLock.m2.scriptWorkaroundAvailable ? (
                    <a
                      href={driveLock.m2.scriptUrl ?? DEFAULT_SYNOLOGY_M2_SCRIPT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] leading-4 font-medium break-words text-foreground underline decoration-border underline-offset-2 hover:text-brand"
                    >
                      <span>{t("migration.scriptAvailable")}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-[11px] leading-4 text-danger-fg">{t("migration.scriptNone")}</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <p className="flex items-start gap-1.5 text-xs leading-5 text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{extra.warrantyFootnote}</span>
      </p>
    </section>
  );
}
