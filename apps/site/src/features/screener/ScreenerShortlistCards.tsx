"use client";

import { formatCurrency } from "@homenas/catalog";
import type { ScreenerModelEvaluation } from "@homenas/nas-core";
import { ArrowRight, Calculator, Cpu, HardDrive, MemoryStick, Network, Volume2 } from "lucide-react";
import Link from "next/link";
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
import { getScreenerExtraCopy, getTrafficStatusLabel } from "./screener-copy";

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
        <h2 id="screener-top3-heading" className="text-[18px] leading-6 font-semibold text-foreground">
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

          return (
            <Card key={item.nas.id} variant="interactive" className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={idx === 0 ? "brand" : "neutral"}>
                    {extra.rankLabel} #{idx + 1}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    <span className="spec-mono text-xs font-semibold text-muted-foreground">
                      {extra.scoreBadge} {item.score.toFixed(0)}
                    </span>
                    <StatusBadge
                      status={item.overallStatus}
                      label={getTrafficStatusLabel(locale, item.overallStatus)}
                    />
                  </div>
                </div>

                <CardTitle className="mt-2 text-[16px] leading-6">
                  <Link href={detailHref} className="hover:text-brand hover:underline">
                    {item.nas.full_name}
                  </Link>
                </CardTitle>

                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-xs text-muted-foreground">{item.cpu.name}</span>
                  <span className="spec-mono shrink-0 text-sm font-bold text-foreground">{priceLabel}</span>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-2 py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 rounded-lg bg-background/80 px-2.5 py-1.5">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t("screener.colTranscode")}</span>
                  </span>
                  <StatusBadge
                    status={item.cells.transcode.status}
                    label={item.transcode.hasIgpu ? `~${String(item.transcode.est4kStreams)}× 4K` : "Direct Play"}
                    className="max-w-[140px]"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg bg-background/80 px-2.5 py-1.5">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t("screener.colSataLock")}</span>
                  </span>
                  <div className="flex items-center gap-1">
                    {item.driveLock.sata.versionBadge !== null && (
                      <Badge variant="caution" className="px-1.5 py-0 text-[10px]">
                        {item.driveLock.sata.versionBadge}
                      </Badge>
                    )}
                    <StatusBadge
                      status={item.cells.drive_lock.status}
                      label={
                        item.driveLock.overallStatus === "safe"
                          ? t("status.open")
                          : item.driveLock.m2.scriptWorkaroundAvailable
                            ? extra.scriptUnlockTag
                            : t("status.conditional")
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg bg-background/80 px-2.5 py-1.5">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <MemoryStick className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{extra.dimLabels.memory}</span>
                  </span>
                  <span className="spec-mono text-foreground">
                    {item.nas.ram_official_max_gb}GB / {ramComm}GB ({item.nas.ram_slots_total} {extra.slotsShort})
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
                  <span className="spec-mono inline-flex items-center gap-1">
                    <Network className="h-3 w-3" aria-hidden="true" />
                    {item.cells.network.summary}
                  </span>
                  <span className="spec-mono inline-flex items-center gap-1">
                    <Volume2 className="h-3 w-3" aria-hidden="true" />
                    {item.nas.noise_idle_dba !== null ? `${String(item.nas.noise_idle_dba)} dBA` : "N/A"}
                  </span>
                </div>
              </CardContent>

              <CardFooter className="flex flex-wrap gap-2 pt-3">
                <Link href={detailHref} className={cn(buttonVariants({ variant: "outline", size: "xs" }), "flex-1")}>
                  {t("screener.actionViewSpecs")}
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link href={tcoHref} className={cn(buttonVariants({ variant: "brand", size: "xs" }), "flex-1")}>
                  <Calculator className="h-3 w-3" aria-hidden="true" />
                  {t("screener.actionSendToTco")}
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
