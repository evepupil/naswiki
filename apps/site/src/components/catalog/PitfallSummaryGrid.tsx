import type { CpuProfile, Locale, NasM2Slot, NasModel } from "@homenas/catalog";
import { evaluateDriveLock, gradeTranscode } from "@homenas/nas-core";
import { Cpu, ExternalLink, HardDrive, MemoryStick, Zap } from "lucide-react";
import { SourceCitationPopover, StatusBadge } from "@/components/ui";
import { createTranslator } from "@/lib/i18n";
import {
  formatDriveLockStatus,
  formatHdrToneMappingTier,
  formatImmichAccel,
  formatMissingLabel,
  formatRamFormFactor,
  formatRamType,
  getCatalogUiCopy,
} from "./format-helpers";

export interface PitfallSummaryGridProps {
  readonly nas: NasModel;
  readonly cpu: CpuProfile;
  readonly m2Slots: readonly NasM2Slot[];
  readonly locale: Locale;
}

function trafficStatusLabel(status: "safe" | "caution" | "danger", t: ReturnType<typeof createTranslator>): string {
  switch (status) {
    case "safe":
      return t("status.safe");
    case "caution":
      return t("status.caution");
    case "danger":
      return t("status.danger");
  }
}

export function PitfallSummaryGrid({ nas, cpu, m2Slots, locale }: PitfallSummaryGridProps) {
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const transcode = gradeTranscode(cpu, {
    required4kStreams: 1,
    requiresHdrToneMapping: true,
    mediaServer: "both",
    requiresImmichAi: true,
  });

  const driveLock = evaluateDriveLock(nas, m2Slots, {
    freedomPolicy: "require_open_sata",
    allowCommunityScript: true,
  });

  const hasCommunityRamHeadroom =
    nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb;
  const ramStatus: "safe" | "caution" =
    nas.ram_form_factor === "soldered_only" || hasCommunityRamHeadroom ? "caution" : "safe";

  const m2Analysis = driveLock.m2SlotAnalysis;
  const m2PowerStatus: "safe" | "caution" = m2Analysis.status === "safe" ? "safe" : "caution";

  const primarySourceUrl = nas.source_urls[0] ?? nas.official_product_url;

  const sataLockLabel = formatDriveLockStatus(driveLock.sata.policy);
  const m2LockLabel = formatDriveLockStatus(driveLock.m2.policy);

  return (
    <section aria-labelledby="pitfalls-heading" className="flex flex-col gap-3.5">
      <h2 id="pitfalls-heading" className="text-[18px] leading-[24px] font-semibold tracking-tight text-foreground">
        {t("detail.pitfallsHeading")}
      </h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. 4K HDR Codec & Transcode */}
        <article className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Cpu className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <h3 className="text-sm leading-5 font-semibold text-foreground">{t("detail.pitfallTranscode")}</h3>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <StatusBadge
                  status={transcode.status}
                  striped={transcode.status === "danger"}
                  label={transcode.hasIgpu ? `${String(transcode.est4kStreams)}× 4K` : t("status.blocked")}
                />
                <SourceCitationPopover
                  sourceUrl={cpu.source_url}
                  verifiedDate={cpu.verified_date}
                  confidence={cpu.confidence}
                  confidenceLabel={t(`confidence.${cpu.confidence}`)}
                  titleLabel={t("confidence.sourcePopoverTitle")}
                  verifiedLabel={t("confidence.verifiedDate", { date: cpu.verified_date })}
                  openSourceLabel={t("confidence.openSource")}
                />
              </div>
            </div>

            <p className="break-long-word text-sm font-medium text-foreground">
              {cpu.name}
              {cpu.igpu_name !== null ? ` · ${cpu.igpu_name}` : ""}
            </p>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-border/70 pt-2.5 text-xs">
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-muted-foreground">HDR / Codec</dt>
                <dd className="font-medium text-foreground">
                  {formatHdrToneMappingTier(cpu.hdr_tone_mapping_tier)}
                  {cpu.codec_av1_decode ? " · AV1" : ""}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-muted-foreground">Immich AI</dt>
                <dd className="font-medium text-foreground">{formatImmichAccel(cpu.immich_accel)}</dd>
              </div>
            </dl>
          </div>

          <p className="text-xs leading-5 text-muted-foreground">{t("screener.plexNote")}</p>
        </article>

        {/* 2. Separated SATA & M.2 Drive Lock */}
        <article className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <HardDrive className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <h3 className="text-sm leading-5 font-semibold text-foreground">{t("detail.pitfallDriveLock")}</h3>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <StatusBadge
                  status={driveLock.overallStatus}
                  striped={driveLock.overallStatus === "danger"}
                  label={trafficStatusLabel(driveLock.overallStatus, t)}
                />
                <SourceCitationPopover
                  sourceUrl={primarySourceUrl}
                  verifiedDate={nas.verified_date}
                  confidence={nas.confidence}
                  confidenceLabel={t(`confidence.${nas.confidence}`)}
                  policyVersion={nas.drive_lock_min_os_ver}
                  note={nas.drive_lock_notes}
                  titleLabel={t("confidence.sourcePopoverTitle")}
                  verifiedLabel={t("confidence.verifiedDate", { date: nas.verified_date })}
                  openSourceLabel={t("confidence.openSource")}
                />
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-border/70 pt-2.5 text-xs">
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-muted-foreground">{ui.sataLabel}</dt>
                <dd className="flex flex-wrap items-center gap-1.5 font-medium text-foreground">
                  <span>{sataLockLabel}</span>
                  {driveLock.sata.versionBadge !== null && (
                    <span className="spec-mono text-[11px] text-muted-foreground">({driveLock.sata.versionBadge})</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-muted-foreground">{ui.m2Label}</dt>
                <dd className="flex flex-wrap items-center gap-1.5 font-medium text-foreground">
                  <span>{m2LockLabel}</span>
                  {driveLock.m2.scriptWorkaroundAvailable && driveLock.m2.scriptUrl !== null && (
                    <a
                      href={driveLock.m2.scriptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-foreground underline decoration-border underline-offset-2 hover:text-brand"
                    >
                      <span>{ui.scriptLinkLabel}</span>
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {nas.drive_lock_notes !== null && (
            <p className="break-long-word line-clamp-2 text-xs leading-5 text-muted-foreground">
              {nas.drive_lock_notes}
            </p>
          )}
        </article>

        {/* 3. Official vs Community Unofficial RAM */}
        <article className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <MemoryStick className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <h3 className="truncate text-sm font-semibold text-foreground">{t("detail.pitfallRam")}</h3>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <StatusBadge
                  status={ramStatus}
                  label={
                    hasCommunityRamHeadroom
                      ? `${String(nas.ram_official_max_gb)} / ${String(nas.ram_community_max_gb)} GB`
                      : `${String(nas.ram_official_max_gb)} GB`
                  }
                />
                <SourceCitationPopover
                  sourceUrl={primarySourceUrl}
                  verifiedDate={nas.verified_date}
                  confidence={nas.ram_confidence}
                  confidenceLabel={t(`confidence.${nas.ram_confidence}`)}
                  note={nas.ram_notes}
                  titleLabel={t("confidence.sourcePopoverTitle")}
                  verifiedLabel={t("confidence.verifiedDate", { date: nas.verified_date })}
                  openSourceLabel={t("confidence.openSource")}
                />
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-border/70 pt-2.5 text-xs">
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-muted-foreground">{t("detail.ramOfficial")}</dt>
                <dd className="spec-mono text-sm font-semibold text-foreground">{nas.ram_official_max_gb} GB</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-muted-foreground">{t("detail.ramCommunity")}</dt>
                <dd className="spec-mono text-sm font-semibold text-foreground">
                  {nas.ram_community_max_gb !== null ? `${String(nas.ram_community_max_gb)} GB` : "—"}
                </dd>
              </div>
            </dl>
          </div>

          <p className="text-xs leading-5 text-muted-foreground">
            {formatRamType(nas.ram_type)} · {formatRamFormFactor(nas.ram_form_factor)} ·{" "}
            {t("detail.ramSlotsTotal", { count: nas.ram_slots_total })} ·{" "}
            {nas.ram_ecc_supported ? t("detail.ramEccYes") : t("detail.ramEccNo")}
          </p>
        </article>

        {/* 4. Per-Slot M.2 PCIe Speed & Measured Idle Power */}
        <article className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Zap className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <h3 className="text-sm leading-5 font-semibold text-foreground">{t("detail.pitfallM2Power")}</h3>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <StatusBadge
                  status={m2PowerStatus}
                  label={
                    m2Analysis.isAsymmetric
                      ? ui.asymmetricBadge
                      : m2Analysis.hasPcie3x1Bottleneck
                        ? ui.pcie3x1Badge
                        : nas.power_idle_w !== null
                          ? `${nas.power_idle_w.toFixed(1)} W`
                          : t("status.safe")
                  }
                />
                <SourceCitationPopover
                  sourceUrl={primarySourceUrl}
                  verifiedDate={nas.verified_date}
                  confidence={nas.power_confidence}
                  confidenceLabel={t(`confidence.${nas.power_confidence}`)}
                  titleLabel={t("confidence.sourcePopoverTitle")}
                  verifiedLabel={t("confidence.verifiedDate", { date: nas.verified_date })}
                  openSourceLabel={t("confidence.openSource")}
                />
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-border/70 pt-2.5 text-xs">
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-muted-foreground">
                  {t("detail.specIdleW")} / {t("detail.specLoadW")}
                </dt>
                <dd className="spec-mono text-sm font-semibold text-foreground">
                  {nas.power_idle_w !== null
                    ? `${nas.power_idle_w.toFixed(1)}W / ${nas.power_load_w !== null ? `${nas.power_load_w.toFixed(1)}W` : "—"}`
                    : formatMissingLabel(nas.power_missing_reason, t)}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-muted-foreground">{t("detail.m2MaxSpeed")}</dt>
                <dd className="spec-mono text-sm font-semibold text-foreground">
                  {m2Analysis.slotCount > 0 &&
                  m2Analysis.minEffectiveMbps !== null &&
                  m2Analysis.maxEffectiveMbps !== null
                    ? m2Analysis.minEffectiveMbps === m2Analysis.maxEffectiveMbps
                      ? `${String(m2Analysis.maxEffectiveMbps)} MB/s`
                      : `${String(m2Analysis.minEffectiveMbps)}–${String(m2Analysis.maxEffectiveMbps)} MB/s`
                    : "—"}
                </dd>
              </div>
            </dl>
          </div>

          <p className="text-xs leading-5 text-muted-foreground">
            {t("detail.specNoiseIdle")}:{" "}
            <span className="spec-mono text-foreground">
              {nas.noise_idle_dba !== null
                ? `${nas.noise_idle_dba.toFixed(1)} dBA`
                : formatMissingLabel(nas.noise_missing_reason, t)}
            </span>
            {m2Analysis.slotCount > 0 ? ` · ${String(m2Analysis.slotCount)}× M.2 NVMe` : ""}
          </p>
        </article>
      </div>
    </section>
  );
}
