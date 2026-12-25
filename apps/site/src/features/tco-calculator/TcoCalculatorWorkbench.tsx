"use client";

import { ELECTRICITY_PRESETS, convertCurrency, type CurrencyCode, type MarketRegion } from "@homenas/catalog";
import { DEFAULT_TCO_STATE, encodeTcoState, type TcoScenarioShareState, type TcoShareState } from "@homenas/nas-core";
import { AlertTriangle, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CapacityTibGauge } from "@/components/charts/CapacityTibGauge";
import { SmrDangerAlert } from "@/components/charts/SmrDangerAlert";
import { UpsRuntimeMeter } from "@/components/charts/UpsRuntimeMeter";
import { Badge, Button } from "@/components/ui";
import { calcPresets } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, type Locale } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences-context";
import { tWithFallback, type LocalizedFallbackMap } from "../shared/t-fallback";
import { ToolWorkbenchTabs } from "../shared/ToolWorkbenchTabs";
import { TcoActionBar } from "./TcoActionBar";
import { TcoConfigPanel } from "./TcoConfigPanel";
import { TcoPitfallMatrix } from "./TcoPitfallMatrix";
import { TcoStackedBarCard } from "./TcoStackedBarCard";
import { evaluateTcoWorkbench, parseTcoQueryString, presetToTcoShareState } from "./tco-workbench-helpers";

export interface TcoCalculatorWorkbenchProps {
  readonly locale: Locale;
}

const FEATURED_PRESET_IDS: readonly string[] = [
  "ds925-plus-vs-dxp4800-plus-de",
  "smr-trap-wd60efax-vs-wd80efpx-us",
  "ds923-plus-vs-f4-424-pro-us",
  "ds423-plus-vs-ts-464-jp",
  "f4-424-pro-vs-dxp4800-plus-us",
];

const FEATURED_PRESET_SHORT_LABELS: Readonly<Record<string, string>> = {
  "ds925-plus-vs-dxp4800-plus-de": "DS925+ vs DXP4800+",
  "smr-trap-wd60efax-vs-wd80efpx-us": "SMR Trap Demo",
  "ds923-plus-vs-f4-424-pro-us": "DS923+ vs F4-424 Pro",
  "ds423-plus-vs-ts-464-jp": "DS423+ vs TS-464",
  "f4-424-pro-vs-dxp4800-plus-us": "F4-424 Pro vs DXP4800+",
};

const PRESETS_LABEL_FALLBACKS: LocalizedFallbackMap = {
  en: "Presets:",
  de: "Vorlagen:",
  ja: "プリセット:",
  fr: "Préréglages :",
  es: "Preajustes:",
  zh: "快捷对比：",
};

const PRESET_SMR_TRAP_FALLBACKS: LocalizedFallbackMap = {
  en: "SMR Trap Demo",
  de: "SMR-Falle testen",
  ja: "SMR 注意デモ",
  fr: "Démo piège SMR",
  es: "Demo trampa SMR",
  zh: "叠瓦盘陷阱演示",
};

function convertScenarioNvmeUnit(
  scenario: TcoScenarioShareState,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
): TcoScenarioShareState {
  if (fromCurrency === toCurrency || scenario.nvmeUnitUsd <= 0) {
    return scenario;
  }
  const raw = convertCurrency(scenario.nvmeUnitUsd, fromCurrency, toCurrency);
  const rounded = toCurrency === "JPY" ? Math.round(raw / 500) * 500 : Math.round(raw / 5) * 5;
  return {
    ...scenario,
    nvmeUnitUsd: Math.max(0, rounded),
  };
}

export function TcoCalculatorWorkbench({ locale }: TcoCalculatorWorkbenchProps) {
  const t = createTranslator(locale);
  const { region: prefRegion, currency: prefCurrency, setRegion: setPrefRegion } = usePreferences();

  const [state, setState] = useState<TcoShareState>(() => ({
    ...DEFAULT_TCO_STATE,
    region: prefRegion,
  }));
  const [explicitCurrency, setExplicitCurrency] = useState<CurrencyCode | null>(null);
  const [hasExplicitRegion, setHasExplicitRegion] = useState(false);
  const [activeTab, setActiveTab] = useState<"A" | "B">("A");
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [peakHoursPerDay, setPeakHoursPerDay] = useState(12);
  const [extraUpsGearW, setExtraUpsGearW] = useState(0);
  const [showInvalidBanner, setShowInvalidBanner] = useState(false);

  const hasHydratedUrlRef = useRef(false);
  const shouldSyncUrlRef = useRef(false);

  // Hydrate initial state from URL query string; when no URL params exist, follow top-bar usePreferences()
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const applyFromLocation = (): void => {
      const parsed = parseTcoQueryString(window.location.search, prefRegion);
      setState(parsed.state);
      setActivePresetId(parsed.activePresetId);
      setShowInvalidBanner(parsed.recoveredFromInvalid);
      setHasExplicitRegion(parsed.hasExplicitRegion);
      setExplicitCurrency(parsed.explicitCurrency);
      shouldSyncUrlRef.current = parsed.hadQueryParams;
      hasHydratedUrlRef.current = true;
    };

    applyFromLocation();
    window.addEventListener("popstate", applyFromLocation);
    return () => window.removeEventListener("popstate", applyFromLocation);
    // Intentionally run once on mount & popstate; prefRegion changes handled below when not overridden
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow top-bar region changes when user hasn't pinned a URL/preset region
  const effectiveRegion: MarketRegion = hasExplicitRegion ? state.region : prefRegion;
  const activeCurrency: CurrencyCode =
    explicitCurrency ?? (hasExplicitRegion ? ELECTRICITY_PRESETS[effectiveRegion].currency : prefCurrency);

  const effectiveState = useMemo<TcoShareState>(
    () => (effectiveRegion === state.region ? state : { ...state, region: effectiveRegion }),
    [state, effectiveRegion],
  );

  // Bidirectional URL sync without polluting browser history stack
  useEffect(() => {
    if (typeof window === "undefined" || !hasHydratedUrlRef.current || !shouldSyncUrlRef.current) {
      return;
    }
    const query = encodeTcoState(effectiveState);
    const nextUrl = `${window.location.pathname}?${query}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [effectiveState]);

  const evaluated = useMemo(
    () =>
      evaluateTcoWorkbench(effectiveState, {
        peakHoursPerDay,
        extraUpsGearW,
        currencyOverride: activeCurrency,
      }),
    [effectiveState, peakHoursPerDay, extraUpsGearW, activeCurrency],
  );

  const quickPresets = useMemo(() => {
    const ordered = FEATURED_PRESET_IDS.map((id) => calcPresets.find((p) => p.id === id)).filter(
      (p): p is NonNullable<typeof p> => p !== undefined,
    );
    return ordered.length > 0 ? ordered : calcPresets.slice(0, 5);
  }, []);

  const handleUpdateState = useCallback(
    (updater: (prev: TcoShareState) => TcoShareState) => {
      shouldSyncUrlRef.current = true;
      setActivePresetId(null);
      setState((prev) => updater({ ...prev, region: effectiveRegion }));
    },
    [effectiveRegion],
  );

  const handleSelectRegion = useCallback(
    (nextRegion: MarketRegion) => {
      const prevCurrency = activeCurrency;
      const nextCurrency = ELECTRICITY_PRESETS[nextRegion].currency;
      shouldSyncUrlRef.current = true;
      setActivePresetId(null);
      setHasExplicitRegion(true);
      setExplicitCurrency(nextCurrency);
      setPrefRegion(nextRegion);
      setState((prev) => ({
        ...prev,
        region: nextRegion,
        flatRateOverride: null,
        peakRateOverride: null,
        offPeakRateOverride: null,
        scenarioA: convertScenarioNvmeUnit(prev.scenarioA, prevCurrency, nextCurrency),
        scenarioB: convertScenarioNvmeUnit(prev.scenarioB, prevCurrency, nextCurrency),
      }));
    },
    [activeCurrency, setPrefRegion],
  );

  const handleUpdateScenario = useCallback(
    (slot: "A" | "B", updater: (prev: TcoScenarioShareState) => TcoScenarioShareState) => {
      shouldSyncUrlRef.current = true;
      setActivePresetId(null);
      setState((prev) => ({
        ...prev,
        region: effectiveRegion,
        scenarioA: slot === "A" ? updater(prev.scenarioA) : prev.scenarioA,
        scenarioB: slot === "B" ? updater(prev.scenarioB) : prev.scenarioB,
      }));
    },
    [effectiveRegion],
  );

  const handleSyncDrivesAndUps = useCallback(
    (fromSlot: "A" | "B") => {
      shouldSyncUrlRef.current = true;
      setActivePresetId(null);
      setState((prev) => {
        const source = fromSlot === "A" ? prev.scenarioA : prev.scenarioB;
        const target = fromSlot === "A" ? prev.scenarioB : prev.scenarioA;
        const synced: TcoScenarioShareState = {
          ...target,
          hddId: source.hddId,
          driveCount: source.driveCount,
          raidMode: source.raidMode,
          filesystem: source.filesystem,
          upsId: source.upsId,
        };
        return {
          ...prev,
          region: effectiveRegion,
          scenarioA: fromSlot === "A" ? prev.scenarioA : synced,
          scenarioB: fromSlot === "A" ? synced : prev.scenarioB,
        };
      });
    },
    [effectiveRegion],
  );

  const handleSwapSmrToCmr = useCallback(
    (planSlot: "A" | "B", replacementHddId: string) => {
      shouldSyncUrlRef.current = true;
      setActivePresetId(null);
      setState((prev) => ({
        ...prev,
        region: effectiveRegion,
        scenarioA: planSlot === "A" ? { ...prev.scenarioA, hddId: replacementHddId } : prev.scenarioA,
        scenarioB: planSlot === "B" ? { ...prev.scenarioB, hddId: replacementHddId } : prev.scenarioB,
      }));
    },
    [effectiveRegion],
  );

  const handleSelectPreset = useCallback((presetId: string) => {
    const found = calcPresets.find((p) => p.id === presetId);
    if (found === undefined) {
      return;
    }
    const nextState = presetToTcoShareState(found);
    const nextCurrency = ELECTRICITY_PRESETS[nextState.region].currency;
    shouldSyncUrlRef.current = true;
    setActivePresetId(found.id);
    setHasExplicitRegion(true);
    setExplicitCurrency(nextCurrency);
    setShowInvalidBanner(false);
    setState({
      ...nextState,
      scenarioA: convertScenarioNvmeUnit(nextState.scenarioA, "USD", nextCurrency),
      scenarioB: convertScenarioNvmeUnit(nextState.scenarioB, "USD", nextCurrency),
    });
  }, []);

  const handleReset = useCallback(() => {
    shouldSyncUrlRef.current = false;
    setHasExplicitRegion(false);
    setExplicitCurrency(null);
    setState({ ...DEFAULT_TCO_STATE, region: prefRegion });
    setActivePresetId(null);
    setPeakHoursPerDay(12);
    setExtraUpsGearW(0);
    setShowInvalidBanner(false);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [prefRegion]);

  const { planA, planB } = evaluated.comparison;
  const presetsLabel = tWithFallback(t, locale, "tco.presetsLabel", PRESETS_LABEL_FALLBACKS);
  const smrTrapLabel = tWithFallback(t, locale, "tco.presetSmrTrap", PRESET_SMR_TRAP_FALLBACKS);

  return (
    <div className="flex flex-col gap-6">
      {/* Unified 3-Tool Top Switcher Pill */}
      <ToolWorkbenchTabs locale={locale} activeTool="tco" />

      {/* Page Title & Single-Row Preset Strip */}
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] leading-[30px] font-bold tracking-tight text-foreground sm:text-[28px] sm:leading-[34px]">
            {t("tco.title")}
          </h1>
          <p className="max-w-3xl text-sm leading-5 text-muted-foreground sm:text-base sm:leading-6">
            {t("tco.subtitle")}
          </p>
        </div>

        {/* One-Click Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>{presetsLabel}</span>
          </span>
          {quickPresets.map((preset) => {
            const isActive = activePresetId === preset.id;
            const isSmrDemo = preset.id.includes("smr-trap");
            const shortLabel = isSmrDemo ? smrTrapLabel : (FEATURED_PRESET_SHORT_LABELS[preset.id] ?? preset.title_en);
            return (
              <button
                key={preset.id}
                type="button"
                title={shortLabel}
                onClick={() => handleSelectPreset(preset.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-pill)] border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isActive
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-input bg-card text-foreground hover:border-foreground/40",
                )}
              >
                {isSmrDemo && (
                  <Badge variant={isActive ? "outline" : "danger"} className="px-1.5 py-0 text-[10px]">
                    SMR
                  </Badge>
                )}
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Corrupted URL Fallback Banner */}
      {showInvalidBanner && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-[var(--radius-card)] border border-dashed border-caution-accent bg-caution-bg px-4 py-3 text-xs leading-5 text-caution-fg"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("tco.invalidUrlFallback")}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 shrink-0 text-caution-fg hover:bg-caution-accent/20"
            aria-label={t("shell.close")}
            onClick={() => setShowInvalidBanner(false)}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      )}

      {/* Responsive 2-Column Workbench: Conclusions First on Mobile (<1024px) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[350px_minmax(0,1fr)]">
        {/* Left Sticky Config Card */}
        <div className="order-2 lg:order-1">
          <TcoConfigPanel
            locale={locale}
            state={effectiveState}
            activeCurrency={activeCurrency}
            planA={planA}
            planB={planB}
            nasA={evaluated.nasA}
            nasB={evaluated.nasB}
            hddA={evaluated.hddA}
            hddB={evaluated.hddB}
            activeTab={activeTab}
            peakHoursPerDay={peakHoursPerDay}
            extraUpsGearW={extraUpsGearW}
            onActiveTabChange={setActiveTab}
            onUpdateScenario={handleUpdateScenario}
            onSyncDrivesAndUps={handleSyncDrivesAndUps}
            onSelectRegion={handleSelectRegion}
            onUpdateState={handleUpdateState}
            onPeakHoursChange={setPeakHoursPerDay}
            onExtraUpsGearWChange={setExtraUpsGearW}
            onReset={handleReset}
          />
        </div>

        {/* Right Results Workspace */}
        <div className="order-1 flex min-w-0 flex-col gap-5 lg:order-2">
          {/* Pinned High-Risk SMR Danger Alerts */}
          {planA.capacity.smrDanger !== null && (
            <SmrDangerAlert
              planSlot="A"
              planLabel={`${t("tco.planA")} · ${planA.nasName}`}
              hddDisplayName={`${evaluated.hddA.brand} ${evaluated.hddA.series} ${String(evaluated.hddA.capacity_tb)}TB`}
              alert={planA.capacity.smrDanger}
              locale={locale}
              onSwapToCmr={handleSwapSmrToCmr}
            />
          )}
          {planB.capacity.smrDanger !== null && (
            <SmrDangerAlert
              planSlot="B"
              planLabel={`${t("tco.planB")} · ${planB.nasName}`}
              hddDisplayName={`${evaluated.hddB.brand} ${evaluated.hddB.series} ${String(evaluated.hddB.capacity_tb)}TB`}
              alert={planB.capacity.smrDanger}
              locale={locale}
              onSwapToCmr={handleSwapSmrToCmr}
            />
          )}

          {/* 1. Dual 6-Segment Stacked TCO Bar (Plan A/B labeled, SMR redline, crisp mobile text) */}
          <TcoStackedBarCard comparison={evaluated.comparison} locale={locale} />

          {/* 2. Real Binary TiB Capacity Gauge + UPS Peak Load & Runtime Meter */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <CapacityTibGauge planA={planA} planB={planB} locale={locale} />
            <UpsRuntimeMeter planA={planA} planB={planB} locale={locale} />
          </div>

          {/* 3. Real Capacity & Pitfall Matrix (0px overflow at 1440px, symmetric vs asymmetric M.2) */}
          <TcoPitfallMatrix evaluated={evaluated} locale={locale} />

          {/* 4. Clean Share & Export Bar (Zero Affiliate Links, 6-lang PNG export) */}
          <TcoActionBar locale={locale} state={effectiveState} evaluated={evaluated} />
        </div>
      </div>
    </div>
  );
}
