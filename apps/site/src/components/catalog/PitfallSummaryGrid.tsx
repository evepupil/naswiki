import type { CpuProfile, Locale, NasM2Slot, NasModel } from "@homenas/catalog";
import { evaluateDriveLock, gradeTranscode } from "@homenas/nas-core";
import { Cpu, ExternalLink, HardDrive, MemoryStick, Zap } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle, SourceCitationPopover, StatusBadge } from "@/components/ui";
import { createTranslator } from "@/lib/i18n";
import { formatMissingLabel, getCatalogUiCopy } from "./format-helpers";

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

  const immichLabel =
    cpu.immich_accel === "openvino_igpu"
      ? t("screener.immichOpenVino")
      : cpu.immich_accel === "cuda"
        ? t("screener.immichCuda")
        : t("screener.immichCpu");

  return (
    <section aria-labelledby="pitfalls-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="pitfalls-heading" className="text-[18px] leading-[24px] font-semibold text-foreground">
          {t("detail.pitfallsHeading")}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. 4K HDR Codec & Transcode Card */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Cpu className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <CardTitle className="truncate">{t("detail.pitfallTranscode")}</CardTitle>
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
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <p className="break-long-word text-sm font-medium text-foreground">
                {cpu.name}
                {cpu.igpu_name !== null ? ` · ${cpu.igpu_name}` : ""}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant={cpu.codec_hevc_10bit ? "safe" : "neutral"}>
                  HEVC 10-bit {cpu.codec_hevc_10bit ? "✓" : "—"}
                </Badge>
                <Badge variant={cpu.codec_av1_decode ? "safe" : "neutral"}>
                  AV1 Dec {cpu.codec_av1_decode ? "✓" : "—"}
                </Badge>
                <Badge variant={cpu.immich_accel === "cpu_only" ? "neutral" : "safe"}>{immichLabel}</Badge>
              </div>
            </div>
            <p className="break-long-word text-xs leading-5 text-muted-foreground">{t("screener.plexNote")}</p>
          </CardContent>
        </Card>

        {/* 2. Separated SATA & M.2 Drive Lock + DSM Version Badge */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <HardDrive className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <CardTitle className="truncate">{t("detail.pitfallDriveLock")}</CardTitle>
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
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-2.5">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-muted-foreground">{ui.sataLabel}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge
                    status={driveLock.sata.status}
                    label={
                      driveLock.sata.policy === "open"
                        ? t("status.open")
                        : driveLock.sata.policy === "warn_only"
                          ? t("status.conditional")
                          : t("status.locked")
                    }
                  />
                  {driveLock.sata.versionBadge !== null && (
                    <Badge variant="caution" className="spec-mono text-[11px]">
                      {driveLock.sata.versionBadge}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-muted-foreground">{ui.m2Label}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge
                    status={driveLock.m2.status}
                    label={
                      driveLock.m2.policy === "open"
                        ? t("status.open")
                        : driveLock.m2.policy === "not_applicable"
                          ? t("missing.not_applicable")
                          : driveLock.m2.scriptWorkaroundAvailable
                            ? t("status.conditional")
                            : t("status.locked")
                    }
                  />
                  {driveLock.m2.scriptWorkaroundAvailable && driveLock.m2.scriptUrl !== null && (
                    <a
                      href={driveLock.m2.scriptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline"
                    >
                      <span>{ui.scriptLinkLabel}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            {nas.drive_lock_notes !== null && (
              <p className="break-long-word line-clamp-2 text-xs leading-5 text-muted-foreground">
                {nas.drive_lock_notes}
              </p>
            )}
          </CardContent>
        </Card>

        {/* 3. Official vs Community Unofficial RAM + Physical Slots */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <MemoryStick className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <CardTitle className="truncate">{t("detail.pitfallRam")}</CardTitle>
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
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-2.5">
            <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-md)] border border-border bg-background p-2.5">
              <div>
                <div className="text-[11px] text-muted-foreground">{t("detail.ramOfficial")}</div>
                <div className="spec-mono text-sm font-semibold text-foreground">{nas.ram_official_max_gb} GB</div>
              </div>
              <div>
                <div className="text-[11px] text-muted-foreground">{t("detail.ramCommunity")}</div>
                <div className="spec-mono text-sm font-semibold text-foreground">
                  {nas.ram_community_max_gb !== null ? `${String(nas.ram_community_max_gb)} GB` : "—"}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge variant="neutral">{t("detail.ramSlotsTotal", { count: nas.ram_slots_total })}</Badge>
              {nas.ram_soldered_gb > 0 && (
                <Badge variant="outline">{t("detail.ramSoldered", { gb: nas.ram_soldered_gb })}</Badge>
              )}
              <Badge variant={nas.ram_ecc_supported ? "safe" : "neutral"}>
                {nas.ram_ecc_supported ? t("detail.ramEccYes") : t("detail.ramEccNo")}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* 4. Per-Slot M.2 PCIe Speed & Measured Idle Power */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Zap className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <CardTitle className="truncate">{t("detail.pitfallM2Power")}</CardTitle>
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
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-2.5">
            <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-md)] border border-border bg-background p-2.5">
              <div>
                <div className="text-[11px] text-muted-foreground">
                  {t("detail.specIdleW")} / {t("detail.specLoadW")}
                </div>
                <div className="spec-mono text-sm font-semibold text-foreground">
                  {nas.power_idle_w !== null
                    ? `${nas.power_idle_w.toFixed(1)}W / ${nas.power_load_w !== null ? `${nas.power_load_w.toFixed(1)}W` : "—"}`
                    : formatMissingLabel(nas.power_missing_reason, t)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-muted-foreground">{t("detail.m2MaxSpeed")}</div>
                <div className="spec-mono text-sm font-semibold text-foreground">
                  {m2Analysis.slotCount > 0 &&
                  m2Analysis.minEffectiveMbps !== null &&
                  m2Analysis.maxEffectiveMbps !== null
                    ? m2Analysis.minEffectiveMbps === m2Analysis.maxEffectiveMbps
                      ? `${String(m2Analysis.maxEffectiveMbps)} MB/s`
                      : `${String(m2Analysis.minEffectiveMbps)}–${String(m2Analysis.maxEffectiveMbps)} MB/s`
                    : "—"}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge variant="neutral">
                {t("detail.specNoiseIdle")}:{" "}
                <span className="spec-mono ml-1">
                  {nas.noise_idle_dba !== null
                    ? `${nas.noise_idle_dba.toFixed(1)} dBA`
                    : formatMissingLabel(nas.noise_missing_reason, t)}
                </span>
              </Badge>
              {m2Analysis.slotCount > 0 && (
                <Badge variant={m2Analysis.isAsymmetric || m2Analysis.hasPcie3x1Bottleneck ? "caution" : "safe"}>
                  {String(m2Analysis.slotCount)}× M.2
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
