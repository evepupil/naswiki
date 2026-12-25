"use client";

import { formatCurrency } from "@homenas/catalog";
import type { ScreenerModelEvaluation } from "@homenas/nas-core";
import { ArrowRight, Calculator } from "lucide-react";
import Link from "next/link";
import { ProductTile } from "@/components/catalog/ProductTile";
import {
  Badge,
  buttonVariants,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  StatusBadge,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, getLocaleMeta, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { formatScreenerBaySummary, getScreenerExtraCopy, getTrafficStatusLabel } from "./screener-copy";

export interface ScreenerShortlistCardsProps {
  readonly locale: Locale;
  readonly top3: readonly ScreenerModelEvaluation[];
}

export function ScreenerShortlistCards({ locale, top3 }: ScreenerShortlistCardsProps) {
  const t = createTranslator(locale);
  const extra = getScreenerExtraCopy(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;

  if (top3.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="screener-top3-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="screener-top3-heading" className="text-[18px] leading-6 font-semibold tracking-tight text-foreground">
          {t("screener.topShortlistHeading")}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {top3.map((item, idx) => {
          const companionId =
            idx === 0
              ? (top3[1]?.nas.id ??
                (item.nas.id === "ugreen-dxp4800-plus" ? "synology-ds925-plus" : "ugreen-dxp4800-plus"))
              : (top3[0]?.nas.id ?? "synology-ds925-plus");
          const tcoHref = localeHref(locale, `/tco-calculator/?a=${item.nas.id}&b=${companionId}`);
          const detailHref = localeHref(locale, `/nas/${item.nas.id}/`);
          const priceLabel =
            item.priceInBudgetCurrency > 0
              ? formatCurrency(item.priceInBudgetCurrency, item.budgetCurrency, {
                  locale: bcp47,
                  maximumFractionDigits: 0,
                })
              : "—";
          const ramComm = item.nas.ram_community_max_gb ?? item.nas.ram_official_max_gb;
          const bayLabel = formatScreenerBaySummary(item.nas, item.driveLock.m2SlotAnalysis.slotCount, locale);
          const driveLockLabel =
            item.driveLock.overallStatus === "safe"
              ? t("status.open")
              : item.driveLock.m2.scriptWorkaroundAvailable
                ? extra.scriptUnlockTag
                : t("status.conditional");

          return (
            <Card key={item.nas.id} variant="interactive" className="flex flex-col justify-between overflow-hidden">
              <div>
                <CardHeader className="gap-2.5 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={idx === 0 ? "brand" : "neutral"}>
                        {extra.rankLabel} #{idx + 1}
                      </Badge>
                      <span className="spec-mono text-[11px] font-medium text-muted-foreground">
                        {extra.scoreBadge} {item.score.toFixed(0)}
                      </span>
                    </div>
                    <StatusBadge
                      status={item.overallStatus}
                      label={getTrafficStatusLabel(locale, item.overallStatus)}
                    />
                  </div>

                  {/* High-res real NAS chassis photo */}
                  <Link href={detailHref} className="block">
                    <ProductTile
                      image={getNasImage(item.nas.id)}
                      alt={item.nas.full_name}
                      fit="contain"
                      sizes="(min-width: 1024px) 260px, (min-width: 768px) 30vw, 90vw"
                      fallbackKind="nas"
                      className="aspect-[16/10] w-full rounded-lg border border-border/70"
                    />
                  </Link>

                  <div className="flex flex-col gap-0.5">
                    <CardTitle className="text-[15px] leading-5">
                      <Link href={detailHref} className="hover:text-brand hover:underline">
                        {item.nas.full_name}
                      </Link>
                    </CardTitle>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-xs text-muted-foreground">{item.cpu.name}</span>
                      <span className="spec-mono shrink-0 text-sm font-bold text-foreground">{priceLabel}</span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 pb-3.5 text-xs">
                  <dl className="divide-y divide-border/70 border-t border-border/70">
                    <div className="flex items-center justify-between gap-2 py-2">
                      <dt className="text-muted-foreground">{t("catalog.colBays")}</dt>
                      <dd className="spec-mono font-medium text-foreground">{bayLabel}</dd>
                    </div>

                    <div className="flex items-center justify-between gap-2 py-2">
                      <dt className="text-muted-foreground">{t("screener.colTranscode")}</dt>
                      <dd className="spec-mono font-medium text-foreground">
                        {item.transcode.hasIgpu ? `~${String(item.transcode.est4kStreams)}× 4K` : extra.noIgpuShort}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-2 py-2">
                      <dt className="text-muted-foreground">{t("screener.colSataLock")}</dt>
                      <dd className="text-right font-medium text-foreground">
                        {driveLockLabel}
                        {item.driveLock.sata.versionBadge !== null ? ` (${item.driveLock.sata.versionBadge})` : ""}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-2 py-2">
                      <dt className="text-muted-foreground">{extra.dimLabels.memory}</dt>
                      <dd className="spec-mono text-right font-medium text-foreground">
                        {item.nas.ram_official_max_gb}GB / {ramComm}GB
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 text-[11px] text-muted-foreground">
                      <span className="spec-mono">{item.cells.network.summary}</span>
                      <span className="spec-mono">
                        {item.nas.noise_idle_dba !== null ? `${String(item.nas.noise_idle_dba)} dBA` : "—"}
                      </span>
                    </div>
                  </dl>
                </CardContent>
              </div>

              <CardFooter className="flex flex-col gap-2 pt-3">
                <Link
                  href={detailHref}
                  className={cn(buttonVariants({ variant: "outline", size: "xs" }), "h-8 w-full")}
                >
                  <span>{t("screener.actionViewSpecs")}</span>
                  <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </Link>
                <Link href={tcoHref} className={cn(buttonVariants({ variant: "brand", size: "xs" }), "h-8 w-full")}>
                  <Calculator className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{t("screener.actionSendToTco")}</span>
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
