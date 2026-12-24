"use client";

import { formatCurrency } from "@homenas/catalog";
import type { SmrDangerAlert as SmrDangerAlertData } from "@homenas/nas-core";
import { ArrowRightLeft, XCircle } from "lucide-react";
import { Badge, Button, Card, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, getLocaleMeta, type Locale } from "@/lib/i18n";

export interface SmrDangerAlertProps {
  readonly planSlot: "A" | "B";
  readonly planLabel: string;
  readonly hddDisplayName: string;
  readonly alert: SmrDangerAlertData;
  readonly locale: Locale;
  readonly onSwapToCmr: (planSlot: "A" | "B", replacementHddId: string) => void;
  readonly className?: string;
}

function formatSignedCurrency(amount: number, currency: Parameters<typeof formatCurrency>[1], bcp47: string): string {
  const formatted = formatCurrency(Math.abs(amount), currency, {
    locale: bcp47,
    maximumFractionDigits: currency === "JPY" ? 0 : 0,
    minimumFractionDigits: 0,
  });
  if (amount > 0) {
    return `+${formatted}`;
  }
  if (amount < 0) {
    return `-${formatted}`;
  }
  return formatted;
}

export function SmrDangerAlert({
  planSlot,
  planLabel,
  hddDisplayName,
  alert,
  locale,
  onSwapToCmr,
  className,
}: SmrDangerAlertProps) {
  const t = createTranslator(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;
  const replacement = alert.replacement;

  return (
    <Card
      role="alert"
      className={cn("overflow-hidden border-danger-accent/80 bg-card", className)}
      data-slot="smr-danger-alert"
    >
      <div className="danger-stripe flex flex-wrap items-center justify-between gap-2 border-b border-danger-accent/50 px-5 py-3">
        <div className="flex items-center gap-2 text-danger-fg">
          <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="text-sm font-bold">{t("tco.smrDangerTitle")}</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="border-danger-accent/50 bg-card text-danger-fg">
            {planLabel}
          </Badge>
          <StatusBadge status="danger" striped label={`${alert.recordingTech} · ${t("status.blocked")}`} />
        </div>
      </div>

      <div className="flex flex-col gap-3 px-5 py-4">
        <p className="break-long-word text-sm leading-5 text-foreground">
          {t("tco.smrDangerDesc", { model: hddDisplayName, code: alert.modelCode })}
        </p>
        <p className="text-xs leading-5 text-muted-foreground">{alert.reason}</p>

        {replacement !== null && (
          <div className="flex flex-col justify-between gap-3 rounded-[var(--radius-card)] border border-safe-accent/40 bg-safe-bg/40 p-3.5 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status="safe" label={t("detail.wdRedPlusBadge")} />
                <span className="text-sm font-semibold text-foreground">
                  {replacement.replacementHdd.brand} {replacement.replacementHdd.series}{" "}
                  {replacement.replacementHdd.capacity_tb}TB ({replacement.replacementHdd.model_code})
                </span>
              </div>
              <span className="spec-mono text-xs text-muted-foreground">
                {t("tco.smrSwapDelta", {
                  delta: formatSignedCurrency(replacement.totalHardwareDelta, replacement.currency, bcp47),
                  tcoDelta: formatSignedCurrency(replacement.estimated3YrTcoDelta, replacement.currency, bcp47),
                })}
              </span>
            </div>

            <Button
              variant="brand"
              size="sm"
              className="shrink-0"
              onClick={() => onSwapToCmr(planSlot, replacement.replacementHdd.id)}
            >
              <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {t("tco.smrSwapBtn", {
                  model: `${replacement.replacementHdd.series} ${String(replacement.replacementHdd.capacity_tb)}TB`,
                })}
              </span>
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
