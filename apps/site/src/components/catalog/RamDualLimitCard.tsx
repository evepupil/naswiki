import type { Locale, NasModel, RefRamModule } from "@homenas/catalog";
import { AlertTriangle, ArrowRight } from "lucide-react";
import Link from "next/link";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfidenceBadge,
  SourceCitationPopover,
  StatusBadge,
} from "@/components/ui";
import { createTranslator, localeHref } from "@/lib/i18n";
import { formatRamFormFactor, formatRamType, getCatalogUiCopy } from "./format-helpers";

export interface RamDualLimitCardProps {
  readonly nas: NasModel;
  readonly compatibleRam: readonly RefRamModule[];
  readonly locale: Locale;
}

export function RamDualLimitCard({ nas, compatibleRam, locale }: RamDualLimitCardProps) {
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);
  const hasUnofficialHeadroom = nas.ram_community_max_gb !== null && nas.ram_community_max_gb > nas.ram_official_max_gb;
  const isSolderedOnly = nas.ram_form_factor === "soldered_only" || nas.ram_slots_total === 0;
  const primarySourceUrl = nas.source_urls[0] ?? nas.official_product_url;

  return (
    <section aria-labelledby="ram-dual-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="ram-dual-heading" className="text-[18px] leading-[24px] font-semibold text-foreground">
          {t("detail.pitfallRam")}
        </h2>
        <div className="flex items-center gap-1.5">
          <ConfidenceBadge tier={nas.ram_confidence} label={t(`confidence.${nas.ram_confidence}`)} />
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

      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          {/* Dual ceiling readout: Official vs Community Tested */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between gap-2 rounded-[var(--radius-card)] border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{t("detail.ramOfficial")}</span>
                <ConfidenceBadge tier="official" label={t("confidence.official")} />
              </div>
              <div className="spec-mono text-[28px] leading-[34px] font-bold text-foreground">
                {nas.ram_official_max_gb} GB
              </div>
              <div className="spec-mono text-xs text-muted-foreground">
                Stock: {nas.ram_stock_gb} GB · {formatRamType(nas.ram_type)} ({formatRamFormFactor(nas.ram_form_factor)}
                )
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2 rounded-[var(--radius-card)] border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{t("detail.ramCommunity")}</span>
                {hasUnofficialHeadroom ? (
                  <StatusBadge status="caution" label={t("confidence.community_consensus")} />
                ) : (
                  <ConfidenceBadge tier={nas.ram_confidence} label={t(`confidence.${nas.ram_confidence}`)} />
                )}
              </div>
              <div className="spec-mono text-[28px] leading-[34px] font-bold text-foreground">
                {nas.ram_community_max_gb !== null ? `${String(nas.ram_community_max_gb)} GB` : "—"}
              </div>
              <div className="text-xs text-muted-foreground">
                {isSolderedOnly
                  ? ui.solderedOnlyNote
                  : `${t("detail.ramSlotsTotal", { count: nas.ram_slots_total })} · ${t("detail.ramSoldered", { gb: nas.ram_soldered_gb })}`}
              </div>
            </div>
          </div>

          {/* Physical slot and ECC chips */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{t("detail.ramSlotsTotal", { count: nas.ram_slots_total })}</Badge>
            <Badge variant="outline">{t("detail.ramSoldered", { gb: nas.ram_soldered_gb })}</Badge>
            <Badge variant="outline" className="spec-mono">
              {formatRamType(nas.ram_type)} · {formatRamFormFactor(nas.ram_form_factor)}
            </Badge>
            <StatusBadge
              status={nas.ram_ecc_supported ? "safe" : "caution"}
              showIcon={nas.ram_ecc_supported}
              label={nas.ram_ecc_supported ? t("detail.ramEccYes") : t("detail.ramEccNo")}
            />
          </div>

          {nas.ram_notes !== null && (
            <p className="break-long-word text-sm leading-6 text-muted-foreground">{nas.ram_notes}</p>
          )}

          {/* Warranty & support risk disclaimer for unofficial RAM upgrades */}
          {hasUnofficialHeadroom && (
            <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-dashed border-caution-accent bg-caution-bg px-3.5 py-2.5 text-xs leading-5 text-caution-fg">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold">{ui.ramWarrantyTitle}</span>
                <p className="break-long-word">{t("legal.disclaimer.modificationsBody")}</p>
              </div>
            </div>
          )}

          {/* Top compatible modules preview */}
          {!isSolderedOnly && compatibleRam.length > 0 && (
            <div className="border-t border-border pt-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <CardHeader className="p-0">
                  <CardTitle className="text-xs font-semibold text-muted-foreground">
                    {ui.ramCompatiblePreview}
                  </CardTitle>
                </CardHeader>
                <Link
                  href={localeHref(locale, "/memory/")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  <span>{ui.viewAllMemory}</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {compatibleRam.slice(0, 3).map((mod) => (
                  <div
                    key={mod.id}
                    className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-foreground">
                        {mod.brand} {mod.capacity_gb}GB
                      </span>
                      <Badge variant={mod.ecc ? "safe" : "neutral"} className="text-[11px]">
                        {mod.ecc ? "ECC" : mod.ddr_gen}
                      </Badge>
                    </div>
                    <span className="spec-mono truncate text-[11px] text-muted-foreground">{mod.part_number}</span>
                    <span className="spec-mono text-[11px] text-muted-foreground">
                      {mod.speed_mts} MT/s ·{" "}
                      {mod.is_vendor_original ? t("catalog.vendorOriginal") : t("catalog.thirdParty")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
