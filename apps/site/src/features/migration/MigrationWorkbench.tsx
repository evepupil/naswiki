"use client";

import type { MarketRegion, NasModel } from "@homenas/catalog";
import {
  DEFAULT_MIGRATION_STATE,
  decodeMigrationState,
  encodeMigrationState,
  evaluateSynologyMigration,
  exportMigrationMarkdown,
  type MigrationShareState,
  type SynologyEcosystemDependency,
} from "@homenas/nas-core";
import { AlertTriangle, Check, FileText, Link2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import { cpuProfiles, getHddById, getNasModelById, nasM2Slots, nasModels } from "@/lib/catalog-data";
import { createTranslator, getLocaleMeta, type Locale } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences-context";
import { getMigrationExtraCopy } from "./migration-copy";
import { MigrationChecklist } from "./MigrationChecklist";
import { MigrationControlsPanel } from "./MigrationControlsPanel";
import { MigrationRamScriptMatrix } from "./MigrationRamScriptMatrix";
import { MigrationScorecard } from "./MigrationScorecard";

const DEFAULT_WORKBENCH_CANDIDATES: readonly string[] = [
  "synology-ds925-plus",
  "ugreen-dxp4800-plus",
  "qnap-ts-464",
  "terramaster-f4-424-pro",
];

const INITIAL_WORKBENCH_STATE: MigrationShareState = {
  ...DEFAULT_MIGRATION_STATE,
  candidateNasIds: DEFAULT_WORKBENCH_CANDIDATES,
};

const POPULAR_LEGACY_ORDER: Readonly<Record<string, number>> = {
  "synology-ds920-plus": 1,
  "synology-ds923-plus": 2,
  "synology-ds423-plus": 3,
  "synology-ds220-plus": 4,
  "synology-ds720-plus": 5,
  "synology-ds1522-plus": 6,
  "synology-ds1621-plus": 7,
  "synology-ds1821-plus": 8,
  "synology-ds224-plus": 9,
  "synology-ds723-plus": 10,
};

interface MigrationStoreSnapshot {
  readonly state: MigrationShareState;
  readonly existingHddId: string | null;
  readonly hasExplicitRegion: boolean;
  readonly recoveredFromInvalid: boolean;
  readonly invalidParams: readonly string[];
}

const SERVER_SNAPSHOT: MigrationStoreSnapshot = {
  state: INITIAL_WORKBENCH_STATE,
  existingHddId: null,
  hasExplicitRegion: false,
  recoveredFromInvalid: false,
  invalidParams: [],
};

let clientSnapshot: MigrationStoreSnapshot = SERVER_SNAPSHOT;
let isStoreInitialized = false;
let lastObservedSearch: string | null = null;
let urlSyncTimer: number | null = null;
const storeListeners = new Set<() => void>();

function notifyStoreListeners(): void {
  for (const listener of storeListeners) {
    listener();
  }
}

function sanitizeMigrationState(
  decodedState: MigrationShareState,
  rawParams: URLSearchParams,
  baseInvalid: readonly string[],
): {
  readonly state: MigrationShareState;
  readonly existingHddId: string | null;
  readonly recoveredFromInvalid: boolean;
  readonly invalidParams: readonly string[];
} {
  const invalidParams = [...baseInvalid];

  let sourceNasId = decodedState.sourceNasId;
  if (getNasModelById(sourceNasId) === undefined) {
    invalidParams.push("src");
    sourceNasId = INITIAL_WORKBENCH_STATE.sourceNasId;
  }

  const sourceBrandId = getNasModelById(sourceNasId)?.brand_id ?? "synology";

  const hasExplicitTgt = rawParams.has("tgt");
  let candidateIds: string[] = hasExplicitTgt
    ? decodedState.candidateNasIds.filter((id) => getNasModelById(id) !== undefined && id !== sourceNasId)
    : [...DEFAULT_WORKBENCH_CANDIDATES].filter((id) => id !== sourceNasId);

  if (hasExplicitTgt && candidateIds.length !== decodedState.candidateNasIds.length) {
    invalidParams.push("tgt");
  }

  // Support `?to=<nasId>` deep-link preselection from `/nas/[slug]/` detail pages
  const toParam = rawParams.get("to")?.trim();
  if (toParam !== undefined && toParam.length > 0) {
    const targetModel = getNasModelById(toParam);
    if (targetModel === undefined) {
      invalidParams.push("to");
    } else if (targetModel.id !== sourceNasId) {
      if (targetModel.brand_id === sourceBrandId) {
        const crossOnly = candidateIds.filter((id) => getNasModelById(id)?.brand_id !== sourceBrandId);
        candidateIds = [targetModel.id, ...crossOnly];
      } else {
        const withoutTo = candidateIds.filter((id) => id !== targetModel.id);
        const stayOnly = withoutTo.filter((id) => getNasModelById(id)?.brand_id === sourceBrandId);
        const otherCross = withoutTo.filter((id) => getNasModelById(id)?.brand_id !== sourceBrandId).slice(0, 2);
        candidateIds = [...stayOnly, targetModel.id, ...otherCross];
      }
    }
  }

  const rawHdd = rawParams.get("hdd")?.trim() ?? "";
  let existingHddId: string | null = null;
  if (rawHdd.length > 0) {
    if (getHddById(rawHdd) !== undefined) {
      existingHddId = rawHdd;
    } else {
      invalidParams.push("hdd");
    }
  }

  if (candidateIds.length === 0) {
    candidateIds = DEFAULT_WORKBENCH_CANDIDATES.filter((id) => id !== sourceNasId);
  }

  return {
    state: {
      ...decodedState,
      sourceNasId,
      candidateNasIds: candidateIds,
    },
    existingHddId,
    recoveredFromInvalid: invalidParams.length > 0,
    invalidParams,
  };
}

function readSnapshotFromUrl(): MigrationStoreSnapshot {
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }
  const search = window.location.search;
  if (search.length === 0) {
    return SERVER_SNAPSHOT;
  }
  const decoded = decodeMigrationState(search);
  const rawParams = new URLSearchParams(search);
  const sanitized = sanitizeMigrationState(decoded.state, rawParams, decoded.invalidParams);

  return {
    state: sanitized.state,
    existingHddId: sanitized.existingHddId,
    hasExplicitRegion: rawParams.has("reg"),
    recoveredFromInvalid: decoded.recoveredFromInvalid || sanitized.recoveredFromInvalid,
    invalidParams: sanitized.invalidParams,
  };
}

function ensureClientSnapshot(): MigrationStoreSnapshot {
  if (!isStoreInitialized && typeof window !== "undefined") {
    isStoreInitialized = true;
    lastObservedSearch = window.location.search;
    clientSnapshot = readSnapshotFromUrl();
  }
  return clientSnapshot;
}

function syncMigrationFromCurrentUrl(): void {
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

function buildEncodedQuery(state: MigrationShareState, existingHddId: string | null): string {
  const params = new URLSearchParams(encodeMigrationState(state));
  if (existingHddId !== null && existingHddId.length > 0) {
    params.set("hdd", existingHddId);
  }
  return params.toString();
}

function scheduleUrlReplace(state: MigrationShareState, existingHddId: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  if (urlSyncTimer !== null) {
    window.clearTimeout(urlSyncTimer);
  }
  urlSyncTimer = window.setTimeout(() => {
    urlSyncTimer = null;
    try {
      const encoded = buildEncodedQuery(state, existingHddId);
      const nextUrl = encoded.length > 0 ? `${window.location.pathname}?${encoded}` : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
      lastObservedSearch = window.location.search;
    } catch {
      // Ignore History API exceptions
    }
  }, 120);
}

function updateMigrationStore(
  nextState: MigrationShareState,
  existingHddId: string | null,
  explicitRegion: boolean,
): void {
  clientSnapshot = {
    state: nextState,
    existingHddId,
    hasExplicitRegion: explicitRegion,
    recoveredFromInvalid: false,
    invalidParams: [],
  };
  isStoreInitialized = true;
  scheduleUrlReplace(nextState, existingHddId);
  notifyStoreListeners();
}

function subscribeMigrationStore(listener: () => void): () => void {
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

function getClientSnapshot(): MigrationStoreSnapshot {
  return ensureClientSnapshot();
}

function getServerSnapshot(): MigrationStoreSnapshot {
  return SERVER_SNAPSHOT;
}

async function copyToClipboard(text: string): Promise<boolean> {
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

export interface MigrationWorkbenchProps {
  readonly locale: Locale;
}

export function MigrationWorkbench({ locale }: MigrationWorkbenchProps) {
  const t = createTranslator(locale);
  const extra = getMigrationExtraCopy(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;
  const { region, currency } = usePreferences();

  const snapshot = useSyncExternalStore(subscribeMigrationStore, getClientSnapshot, getServerSnapshot);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<"idle" | "link" | "markdown" | "error">("idle");

  useEffect(() => {
    syncMigrationFromCurrentUrl();
  }, []);

  const activeRegion: MarketRegion = snapshot.hasExplicitRegion ? snapshot.state.region : region;
  const effectiveState = useMemo<MigrationShareState>(
    () => ({
      ...snapshot.state,
      region: activeRegion,
    }),
    [snapshot.state, activeRegion],
  );

  const sourceNasObj = getNasModelById(effectiveState.sourceNasId);
  const sourceBrandId = sourceNasObj?.brand_id ?? "synology";

  const allSourceModels = useMemo<readonly NasModel[]>(() => {
    return nasModels.slice().sort((a, b) => {
      const priA = POPULAR_LEGACY_ORDER[a.id] ?? 999;
      const priB = POPULAR_LEGACY_ORDER[b.id] ?? 999;
      if (priA !== priB) {
        return priA - priB;
      }
      return a.full_name.localeCompare(b.full_name);
    });
  }, []);

  const stayOptions = useMemo<readonly NasModel[]>(() => {
    return nasModels
      .filter((n) => n.brand_id === sourceBrandId && n.status !== "discontinued" && n.id !== effectiveState.sourceNasId)
      .slice()
      .sort((a, b) => {
        if (a.id === "synology-ds925-plus") {
          return -1;
        }
        if (b.id === "synology-ds925-plus") {
          return 1;
        }
        return b.release_year - a.release_year || a.model_name.localeCompare(b.model_name);
      });
  }, [effectiveState.sourceNasId, sourceBrandId]);

  const crossBrandOptions = useMemo<readonly NasModel[]>(() => {
    return nasModels
      .filter((n) => n.brand_id !== sourceBrandId && n.status !== "discontinued")
      .slice()
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [sourceBrandId]);

  const activeStayId = useMemo<string | null>(() => {
    const found = effectiveState.candidateNasIds.find((id) => getNasModelById(id)?.brand_id === sourceBrandId);
    return found ?? stayOptions[0]?.id ?? null;
  }, [effectiveState.candidateNasIds, stayOptions, sourceBrandId]);

  const activeCrossBrandIds = useMemo<readonly string[]>(() => {
    return effectiveState.candidateNasIds.filter((id) => getNasModelById(id)?.brand_id !== sourceBrandId);
  }, [effectiveState.candidateNasIds, sourceBrandId]);

  const existingHdd = useMemo(
    () => (snapshot.existingHddId !== null ? (getHddById(snapshot.existingHddId) ?? null) : null),
    [snapshot.existingHddId],
  );

  const analysis = useMemo(
    () =>
      evaluateSynologyMigration(
        {
          sourceNasId: effectiveState.sourceNasId,
          candidateNasIds: effectiveState.candidateNasIds,
          dependencies: effectiveState.dependencies,
          existingDataTb: effectiveState.existingDataTb,
          existingHdd,
          hasSpareBackupDrives: effectiveState.hasSpareBackupDrives,
          willingToRunScript: effectiveState.willingToRunScript,
          region: activeRegion,
          ...(!snapshot.hasExplicitRegion ? { currency } : {}),
        },
        {
          nasModels,
          cpuProfiles,
          nasM2Slots,
        },
      ),
    [effectiveState, existingHdd, activeRegion, currency, snapshot.hasExplicitRegion],
  );

  const orderedCandidates = useMemo(
    () => [...analysis.sameBrandCandidates, ...analysis.crossBrandCandidates],
    [analysis],
  );

  const updateState = useCallback(
    (updater: (prev: MigrationShareState) => MigrationShareState) => {
      const next = updater(effectiveState);
      updateMigrationStore(next, snapshot.existingHddId, snapshot.hasExplicitRegion);
    },
    [effectiveState, snapshot.existingHddId, snapshot.hasExplicitRegion],
  );

  const handleChangeExistingHdd = useCallback(
    (hddId: string | null) => {
      updateMigrationStore(effectiveState, hddId, snapshot.hasExplicitRegion);
    },
    [effectiveState, snapshot.hasExplicitRegion],
  );

  const handleChangeSource = useCallback(
    (sourceNasId: string) => {
      updateState((prev) => {
        const nextSource = getNasModelById(sourceNasId);
        const nextBrand = nextSource?.brand_id ?? "synology";
        const filteredTargets = prev.candidateNasIds.filter((id) => id !== sourceNasId);
        const hasStay = filteredTargets.some((id) => getNasModelById(id)?.brand_id === nextBrand);
        const defaultStay =
          nextBrand === "synology"
            ? sourceNasId === "synology-ds925-plus"
              ? "synology-ds1525-plus"
              : "synology-ds925-plus"
            : nasModels.find((n) => n.brand_id === nextBrand && n.status !== "discontinued" && n.id !== sourceNasId)
                ?.id;
        const nextTargets = hasStay || defaultStay === undefined ? filteredTargets : [defaultStay, ...filteredTargets];
        return {
          ...prev,
          sourceNasId,
          candidateNasIds: nextTargets,
        };
      });
    },
    [updateState],
  );

  const handleApplySynologyPreset = useCallback(() => {
    updateMigrationStore({ ...INITIAL_WORKBENCH_STATE, region: activeRegion }, null, snapshot.hasExplicitRegion);
  }, [activeRegion, snapshot.hasExplicitRegion]);

  const handleToggleDependency = useCallback(
    (dep: SynologyEcosystemDependency) => {
      updateState((prev) => {
        const exists = prev.dependencies.includes(dep);
        const nextDeps = exists ? prev.dependencies.filter((d) => d !== dep) : [...prev.dependencies, dep];
        return { ...prev, dependencies: nextDeps };
      });
    },
    [updateState],
  );

  const handleChangeStayTarget = useCallback(
    (stayId: string) => {
      updateState((prev) => {
        const crossOnly = prev.candidateNasIds.filter((id) => getNasModelById(id)?.brand_id !== sourceBrandId);
        return {
          ...prev,
          candidateNasIds: [stayId, ...crossOnly],
        };
      });
    },
    [updateState, sourceBrandId],
  );

  const handleAddCrossBrandTarget = useCallback(
    (nasId: string) => {
      updateState((prev) => {
        if (prev.candidateNasIds.includes(nasId)) {
          return prev;
        }
        return {
          ...prev,
          candidateNasIds: [...prev.candidateNasIds, nasId],
        };
      });
    },
    [updateState],
  );

  const handleRemoveCrossBrandTarget = useCallback(
    (nasId: string) => {
      updateState((prev) => ({
        ...prev,
        candidateNasIds: prev.candidateNasIds.filter((id) => id !== nasId),
      }));
    },
    [updateState],
  );

  const handleReset = useCallback(() => {
    updateMigrationStore({ ...INITIAL_WORKBENCH_STATE, region }, null, false);
  }, [region]);

  const buildShareUrl = useCallback((): string => {
    const encoded = buildEncodedQuery(effectiveState, snapshot.existingHddId);
    if (typeof window === "undefined") {
      return encoded.length > 0 ? `/migration/?${encoded}` : "/migration/";
    }
    const base = `${window.location.origin}${window.location.pathname}`;
    return encoded.length > 0 ? `${base}?${encoded}` : base;
  }, [effectiveState, snapshot.existingHddId]);

  const handleCopyShareLink = useCallback(async () => {
    const ok = await copyToClipboard(buildShareUrl());
    setShareFeedback(ok ? "link" : "error");
    window.setTimeout(() => setShareFeedback("idle"), 2000);
  }, [buildShareUrl]);

  const handleCopyMarkdown = useCallback(async () => {
    const md = exportMigrationMarkdown(analysis, effectiveState.candidateNasIds, {
      shareUrl: buildShareUrl(),
      locale: bcp47,
      includeChecklist: true,
    });
    const ok = await copyToClipboard(md);
    setShareFeedback(ok ? "markdown" : "error");
    window.setTimeout(() => setShareFeedback("idle"), 2000);
  }, [analysis, effectiveState.candidateNasIds, buildShareUrl, bcp47]);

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
        {/* Left Baseline Card — natural flow, zero inner-scroll truncation */}
        <MigrationControlsPanel
          locale={locale}
          state={effectiveState}
          existingHddId={snapshot.existingHddId}
          sourceNas={analysis.sourceNas}
          sourceCpu={analysis.sourceCpu}
          allSourceModels={allSourceModels}
          stayOptions={stayOptions}
          crossBrandOptions={crossBrandOptions}
          activeStayId={activeStayId}
          activeCrossBrandIds={activeCrossBrandIds}
          onChangeSource={handleChangeSource}
          onChangeExistingHdd={handleChangeExistingHdd}
          onApplySynologyPreset={handleApplySynologyPreset}
          onToggleDependency={handleToggleDependency}
          onChangeDataTb={(tb) => updateState((prev) => ({ ...prev, existingDataTb: tb }))}
          onToggleSpareDrives={(hasSpare) => updateState((prev) => ({ ...prev, hasSpareBackupDrives: hasSpare }))}
          onToggleScript={(willing) => updateState((prev) => ({ ...prev, willingToRunScript: willing }))}
          onChangeStayTarget={handleChangeStayTarget}
          onAddCrossBrandTarget={handleAddCrossBrandTarget}
          onRemoveCrossBrandTarget={handleRemoveCrossBrandTarget}
          onReset={handleReset}
        />

        {/* Right Live Scorecard, RAM/Script Matrix & Checklist */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* Concise Context & Share Bar */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="neutral">
                  {extra.sourceTag}: {analysis.sourceNas.model_name}
                </Badge>
                <span className="spec-mono text-muted-foreground">
                  {effectiveState.existingDataTb} TB · {orderedCandidates.length} {extra.targetTag}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => void handleCopyShareLink()}>
                  {shareFeedback === "link" ? (
                    <Check className="h-3.5 w-3.5 text-safe-accent" aria-hidden="true" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {shareFeedback === "link" ? t("shell.copied") : t("screener.copyLink")}
                </Button>

                <Button variant="brand" size="sm" onClick={() => void handleCopyMarkdown()}>
                  {shareFeedback === "markdown" ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {shareFeedback === "markdown" ? t("shell.copied") : t("screener.copyMarkdown")}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 1. Stay vs Switch Scorecard + Reverse Downgrade & SMR Alerts */}
          <MigrationScorecard locale={locale} analysis={analysis} />

          {/* 2. Official vs Unofficial RAM Ceilings, Physical Slots & M.2 007revad Script Table */}
          <MigrationRamScriptMatrix
            locale={locale}
            sourceNasId={effectiveState.sourceNasId}
            targetNasIds={effectiveState.candidateNasIds}
            willingToRunScript={effectiveState.willingToRunScript}
          />

          {/* 3. Interactive Checkable Migration Steps Checklist */}
          <MigrationChecklist
            locale={locale}
            candidates={orderedCandidates}
            onCopyShareLink={handleCopyShareLink}
            onCopyMarkdown={handleCopyMarkdown}
            shareFeedback={shareFeedback}
          />
        </div>
      </div>
    </div>
  );
}
