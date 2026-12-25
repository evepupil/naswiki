"use client";

import type { CurrencyCode } from "@homenas/catalog";
import {
  DEFAULT_SCREENER_STATE,
  decodeScreenerState,
  encodeScreenerState,
  exportScreenerMarkdown,
  runNasScreener,
  type ScreenerConstraints,
  type ScreenerDimension,
} from "@homenas/nas-core";
import { AlertTriangle, Check, Copy, FileText, Link2, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Badge, Button, Card, CardContent, StatusBadge } from "@/components/ui";
import { cpuProfiles, nasM2Slots, nasModels } from "@/lib/catalog-data";
import { createTranslator, getLocaleMeta, type Locale } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences-context";
import { getScreenerExtraCopy } from "./screener-copy";
import { ScreenerControlsPanel } from "./ScreenerControlsPanel";
import { ScreenerExcludedAccordion } from "./ScreenerExcludedAccordion";
import { ScreenerMatrixTable } from "./ScreenerMatrixTable";
import { ScreenerShortlistCards } from "./ScreenerShortlistCards";

interface ScreenerStoreSnapshot {
  readonly state: ScreenerConstraints;
  readonly hasExplicitCurrency: boolean;
  readonly recoveredFromInvalid: boolean;
  readonly invalidParams: readonly string[];
}

const SERVER_SNAPSHOT: ScreenerStoreSnapshot = {
  state: DEFAULT_SCREENER_STATE,
  hasExplicitCurrency: false,
  recoveredFromInvalid: false,
  invalidParams: [],
};

let clientSnapshot: ScreenerStoreSnapshot = SERVER_SNAPSHOT;
let isStoreInitialized = false;
let lastObservedSearch: string | null = null;
let urlSyncTimer: number | null = null;
const storeListeners = new Set<() => void>();

function notifyStoreListeners(): void {
  for (const listener of storeListeners) {
    listener();
  }
}

function readSnapshotFromUrl(): ScreenerStoreSnapshot {
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }
  const search = window.location.search;
  if (search.length === 0) {
    return SERVER_SNAPSHOT;
  }
  const decoded = decodeScreenerState(search);
  const rawParams = new URLSearchParams(search);
  return {
    state: decoded.state,
    hasExplicitCurrency: rawParams.has("cur"),
    recoveredFromInvalid: decoded.recoveredFromInvalid,
    invalidParams: decoded.invalidParams,
  };
}

function ensureClientSnapshot(): ScreenerStoreSnapshot {
  if (!isStoreInitialized && typeof window !== "undefined") {
    isStoreInitialized = true;
    lastObservedSearch = window.location.search;
    clientSnapshot = readSnapshotFromUrl();
  }
  return clientSnapshot;
}

function syncScreenerFromCurrentUrl(): void {
  if (typeof window === "undefined") {
    return;
  }
  const currentSearch = window.location.search;
  if (isStoreInitialized && lastObservedSearch === currentSearch) {
    return;
  }
  if (urlSyncTimer !== null) {
    window.clearTimeout(urlSyncTimer);
    urlSyncTimer = null;
  }
  isStoreInitialized = true;
  lastObservedSearch = currentSearch;
  clientSnapshot = readSnapshotFromUrl();
  notifyStoreListeners();
}

function scheduleUrlReplace(state: ScreenerConstraints): void {
  if (typeof window === "undefined") {
    return;
  }
  if (urlSyncTimer !== null) {
    window.clearTimeout(urlSyncTimer);
  }
  urlSyncTimer = window.setTimeout(() => {
    urlSyncTimer = null;
    try {
      const encoded = encodeScreenerState(state);
      const nextUrl = encoded.length > 0 ? `${window.location.pathname}?${encoded}` : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
      lastObservedSearch = window.location.search;
    } catch {
      // Ignore History API rate-limit or security exceptions
    }
  }, 120);
}

function updateScreenerStore(nextState: ScreenerConstraints, explicitCurrency: boolean): void {
  clientSnapshot = {
    state: nextState,
    hasExplicitCurrency: explicitCurrency,
    recoveredFromInvalid: false,
    invalidParams: [],
  };
  isStoreInitialized = true;
  scheduleUrlReplace(nextState);
  notifyStoreListeners();
}

function subscribeScreenerStore(listener: () => void): () => void {
  storeListeners.add(listener);
  if (typeof window !== "undefined") {
    const handlePopState = (): void => {
      lastObservedSearch = window.location.search;
      clientSnapshot = readSnapshotFromUrl();
      notifyStoreListeners();
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      storeListeners.delete(listener);
      window.removeEventListener("popstate", handlePopState);
    };
  }
  return () => {
    storeListeners.delete(listener);
  };
}

function getClientSnapshot(): ScreenerStoreSnapshot {
  return ensureClientSnapshot();
}

function getServerSnapshot(): ScreenerStoreSnapshot {
  return SERVER_SNAPSHOT;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || navigator.clipboard === undefined) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export interface ScreenerWorkbenchProps {
  readonly locale: Locale;
}

export function ScreenerWorkbench({ locale }: ScreenerWorkbenchProps) {
  const t = createTranslator(locale);
  const extra = getScreenerExtraCopy(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;
  const { currency } = usePreferences();

  const snapshot = useSyncExternalStore(subscribeScreenerStore, getClientSnapshot, getServerSnapshot);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<"idle" | "link" | "markdown" | "error">("idle");

  useEffect(() => {
    syncScreenerFromCurrentUrl();
  }, []);

  const activeCurrency: CurrencyCode = snapshot.hasExplicitCurrency
    ? (snapshot.state.budgetCurrency ?? currency)
    : currency;

  const effectiveConstraints = useMemo<ScreenerConstraints>(
    () => ({
      ...snapshot.state,
      budgetCurrency: activeCurrency,
    }),
    [snapshot.state, activeCurrency],
  );

  const result = useMemo(
    () =>
      runNasScreener(effectiveConstraints, {
        nasModels,
        cpuProfiles,
        nasM2Slots,
      }),
    [effectiveConstraints],
  );

  const allEvaluations = useMemo(
    () => [...result.recommended, ...result.excludedModels.map((item) => item.evaluation)],
    [result],
  );

  const tightestDimension = useMemo<ScreenerDimension | null>(() => {
    if (result.recommended.length > 0 || result.excludedModels.length === 0) {
      return null;
    }
    const counts = new Map<ScreenerDimension, number>();
    for (const item of result.excludedModels) {
      for (const flag of item.redFlags) {
        counts.set(flag.dimension, (counts.get(flag.dimension) ?? 0) + 1);
      }
    }
    let worstDim: ScreenerDimension | null = null;
    let maxCount = -1;
    for (const [dim, count] of counts.entries()) {
      if (count > maxCount) {
        maxCount = count;
        worstDim = dim;
      }
    }
    return worstDim;
  }, [result]);

  const handlePatch = useCallback(
    (patch: Partial<ScreenerConstraints>) => {
      const next: ScreenerConstraints = {
        ...effectiveConstraints,
        ...patch,
      };
      const explicitCur = patch.budgetCurrency !== undefined ? true : snapshot.hasExplicitCurrency;
      updateScreenerStore(next, explicitCur);
    },
    [effectiveConstraints, snapshot.hasExplicitCurrency],
  );

  const handleReset = useCallback(() => {
    updateScreenerStore({ ...DEFAULT_SCREENER_STATE, budgetCurrency: currency }, false);
  }, [currency]);

  const buildShareUrl = useCallback((): string => {
    const encoded = encodeScreenerState(effectiveConstraints);
    if (typeof window === "undefined") {
      return encoded.length > 0 ? `/screener/?${encoded}` : "/screener/";
    }
    const base = `${window.location.origin}${window.location.pathname}`;
    return encoded.length > 0 ? `${base}?${encoded}` : base;
  }, [effectiveConstraints]);

  const handleCopyShareLink = useCallback(async () => {
    const ok = await copyTextToClipboard(buildShareUrl());
    setCopyFeedback(ok ? "link" : "error");
    window.setTimeout(() => setCopyFeedback("idle"), 2000);
  }, [buildShareUrl]);

  const handleCopyMarkdown = useCallback(async () => {
    const md = exportScreenerMarkdown(result, {
      shareUrl: buildShareUrl(),
      locale: bcp47,
    });
    const ok = await copyTextToClipboard(md);
    setCopyFeedback(ok ? "markdown" : "error");
    window.setTimeout(() => setCopyFeedback("idle"), 2000);
  }, [result, buildShareUrl, bcp47]);

  return (
    <div className="flex flex-col gap-6">
      {snapshot.recoveredFromInvalid && !bannerDismissed && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-dashed border-caution-accent bg-caution-bg px-4 py-2.5 text-xs text-caution-fg"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{extra.invalidUrlNotice}</span>
          </div>
          <button
            type="button"
            aria-label={extra.dismiss}
            onClick={() => setBannerDismissed(true)}
            className="rounded p-1 hover:bg-caution-accent/15"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-col items-start gap-5 lg:flex-row">
        {/* Left Constraint Card — natural flow, zero inner-scroll truncation */}
        <ScreenerControlsPanel
          locale={locale}
          constraints={effectiveConstraints}
          currency={activeCurrency}
          onChange={handlePatch}
          onReset={handleReset}
        />

        {/* Right Live Results Area */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* Concise Summary & Share Bar */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={result.recommended.length > 0 ? "safe" : "danger"}
                  label={t("screener.matchCount", { count: result.recommended.length })}
                />
                <Badge variant="neutral">{t("screener.excludedCount", { count: result.excludedModels.length })}</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => void handleCopyShareLink()}>
                  {copyFeedback === "link" ? (
                    <Check className="h-3.5 w-3.5 text-safe-accent" aria-hidden="true" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copyFeedback === "link" ? t("shell.copied") : t("screener.copyLink")}
                </Button>

                <Button variant="brand" size="sm" onClick={() => void handleCopyMarkdown()}>
                  {copyFeedback === "markdown" ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copyFeedback === "markdown" ? t("shell.copied") : t("screener.copyMarkdown")}
                </Button>

                {copyFeedback === "error" && (
                  <span className="inline-flex items-center gap-1 text-xs text-danger-fg">
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {t("shell.copyFailed")}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 0-Match Friendly Empty State with One-Click Redline Relaxation */}
          {result.recommended.length === 0 && (
            <Card variant="panel" className="border-dashed border-caution-accent bg-caution-bg/35">
              <CardContent className="flex flex-col gap-3 pt-5">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-caution-accent" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <h2 className="text-base font-semibold text-foreground">{t("screener.noResultsTitle")}</h2>
                    <p className="text-sm text-muted-foreground">{t("screener.noResultsDesc")}</p>
                    {tightestDimension !== null && (
                      <p className="text-xs font-medium text-caution-fg">
                        {extra.tightestRedlinePrefix} {extra.dimLabels[tightestDimension]}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(effectiveConstraints.driveFreedom === "require_open_m2_no_script" ||
                    effectiveConstraints.allowDriveLockScript !== true) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePatch({ driveFreedom: "require_open_sata", allowDriveLockScript: true })}
                    >
                      {t("screener.relaxLockBtn")}
                    </Button>
                  )}

                  {effectiveConstraints.noisePreset !== "unlimited" && (
                    <Button variant="outline" size="sm" onClick={() => handlePatch({ noisePreset: "unlimited" })}>
                      {t("screener.relaxNoiseBtn")}
                    </Button>
                  )}

                  {effectiveConstraints.maxBudget !== null && effectiveConstraints.maxBudget !== undefined && (
                    <Button variant="outline" size="sm" onClick={() => handlePatch({ maxBudget: null })}>
                      {t("screener.relaxBudgetBtn")}
                    </Button>
                  )}

                  {effectiveConstraints.requireEccRam === true && (
                    <Button variant="outline" size="sm" onClick={() => handlePatch({ requireEccRam: false })}>
                      {extra.relaxEccBtn}
                    </Button>
                  )}

                  {effectiveConstraints.required4kStreams >= 4 && (
                    <Button variant="outline" size="sm" onClick={() => handlePatch({ required4kStreams: 2 })}>
                      {extra.relaxStreamsBtn}
                    </Button>
                  )}

                  {effectiveConstraints.storageType !== undefined && effectiveConstraints.storageType !== "any" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePatch({ storageType: "any", minBays: 0, maxBays: 24 })}
                    >
                      {extra.relaxStorageTypeBtn}
                    </Button>
                  )}

                  <Button variant="brand" size="sm" onClick={handleReset}>
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("screener.relaxAllBtn")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Top 3 Green-Light Shortlist Cards */}
          <ScreenerShortlistCards locale={locale} top3={result.top3} />

          {/* Multi-Column Hardware Pitfall Traffic-Light Matrix */}
          <ScreenerMatrixTable locale={locale} recommended={result.recommended} allEvaluations={allEvaluations} />

          {/* "Why wasn't X recommended?" Accordion */}
          <ScreenerExcludedAccordion locale={locale} excludedModels={result.excludedModels} />
        </div>
      </div>
    </div>
  );
}
