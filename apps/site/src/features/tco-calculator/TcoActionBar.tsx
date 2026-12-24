"use client";

import { ELECTRICITY_PRESETS } from "@homenas/catalog";
import { encodeTcoState, exportTcoMarkdown, type TcoShareState } from "@homenas/nas-core";
import { Check, Download, FileCode2, Link2, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { exportTcoCardPng } from "@/components/charts";
import { Button, Card } from "@/components/ui";
import { createTranslator, getLocaleMeta, localeHref, type Locale } from "@/lib/i18n";
import type { EvaluatedTcoWorkbench } from "./tco-workbench-helpers";

export interface TcoActionBarProps {
  readonly locale: Locale;
  readonly state: TcoShareState;
  readonly evaluated: EvaluatedTcoWorkbench;
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard !== undefined) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === "undefined") {
    return false;
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function TcoActionBar({ locale, state, evaluated }: TcoActionBarProps) {
  const t = createTranslator(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;
  const [linkStatus, setLinkStatus] = useState<"idle" | "copied" | "error">("idle");
  const [mdStatus, setMdStatus] = useState<"idle" | "copied" | "error">("idle");
  const [pngLoading, setPngLoading] = useState(false);
  const [pngError, setPngError] = useState(false);

  const buildShareUrl = (): string => {
    const query = encodeTcoState(state);
    const path = localeHref(locale, "/tco-calculator/");
    if (typeof window !== "undefined") {
      return `${window.location.origin}${path}?${query}`;
    }
    return `https://homenaswiki.com${path}?${query}`;
  };

  const handleCopyLink = async (): Promise<void> => {
    const ok = await copyText(buildShareUrl());
    setLinkStatus(ok ? "copied" : "error");
    window.setTimeout(() => setLinkStatus("idle"), 2200);
  };

  const handleCopyMarkdown = async (): Promise<void> => {
    const markdown = exportTcoMarkdown(evaluated.comparison, {
      shareUrl: buildShareUrl(),
      locale: bcp47,
    });
    const ok = await copyText(markdown);
    setMdStatus(ok ? "copied" : "error");
    window.setTimeout(() => setMdStatus("idle"), 2200);
  };

  const handleExportPng = async (): Promise<void> => {
    setPngLoading(true);
    setPngError(false);
    try {
      const preset = ELECTRICITY_PRESETS[state.region];
      const electricityLabel = t(preset.labelI18nKey);
      await exportTcoCardPng({
        comparison: evaluated.comparison,
        locale,
        pitfalls: {
          transcodeA: evaluated.transcodeA,
          transcodeB: evaluated.transcodeB,
          driveLockA: evaluated.driveLockA,
          driveLockB: evaluated.driveLockB,
          ramA: evaluated.ramLimitSummaryA,
          ramB: evaluated.ramLimitSummaryB,
          m2LanesA: evaluated.m2LanesSummaryA,
          m2LanesB: evaluated.m2LanesSummaryB,
          electricityLabel,
        },
      });
    } catch {
      setPngError(true);
    } finally {
      setPngLoading(false);
    }
  };

  return (
    <Card variant="panel" className="px-5 py-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0 text-safe-fg" aria-hidden="true" />
          <span>{t("shell.cleanToolNotice")}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="md" error={linkStatus === "error"} onClick={() => void handleCopyLink()}>
            {linkStatus === "copied" ? (
              <Check className="h-4 w-4 text-safe-fg" aria-hidden="true" />
            ) : (
              <Link2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {linkStatus === "copied"
                ? t("shell.copied")
                : linkStatus === "error"
                  ? t("shell.copyFailed")
                  : t("tco.copyLink")}
            </span>
          </Button>

          <Button variant="outline" size="md" error={mdStatus === "error"} onClick={() => void handleCopyMarkdown()}>
            {mdStatus === "copied" ? (
              <Check className="h-4 w-4 text-safe-fg" aria-hidden="true" />
            ) : (
              <FileCode2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {mdStatus === "copied"
                ? t("shell.copied")
                : mdStatus === "error"
                  ? t("shell.copyFailed")
                  : t("tco.copyMarkdown")}
            </span>
          </Button>

          <Button
            variant="brand"
            size="md"
            loading={pngLoading}
            error={pngError}
            onClick={() => void handleExportPng()}
          >
            {!pngLoading && <Download className="h-4 w-4" aria-hidden="true" />}
            <span>{pngLoading ? t("tco.exportingPng") : t("tco.exportPng")}</span>
          </Button>
        </div>
      </div>

      {pngError && (
        <p role="alert" className="mt-2 text-right text-xs font-medium text-danger-fg">
          {t("tco.exportPngFailed")}
        </p>
      )}
    </Card>
  );
}
