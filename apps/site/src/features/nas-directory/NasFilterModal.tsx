"use client";

import type { CurrencyCode, Locale, NasModel } from "@homenas/catalog";
import { resolveRegionalPrice } from "@homenas/nas-core";
import { Check, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getCatalogUiCopy } from "@/components/catalog/format-helpers";
import { Switch } from "@/components/ui";
import { brands } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator } from "@/lib/i18n";

export type LanFilter = "all" | "1" | "2.5" | "10";
export type RamSlotsFilter = "all" | "0" | "1plus" | "2plus";
export type TranscodeFilter = "any" | "igpu" | "av1";
export type NoiseFilter = "any" | "bedroom" | "living";

export interface NumericRange {
  readonly min: number | null;
  readonly max: number | null;
}

export interface NasFilterModalState {
  readonly brandIds: readonly string[];
  readonly baysRange: NumericRange;
  readonly priceRange: NumericRange;
  readonly idlePowerRange: NumericRange;
  readonly minLan: LanFilter;
  readonly ramSlots: RamSlotsFilter;
  readonly transcode: TranscodeFilter;
  readonly noise: NoiseFilter;
  readonly eccOnly: boolean;
  readonly noLockOnly: boolean;
}

export const EMPTY_NAS_MODAL_FILTERS: NasFilterModalState = {
  brandIds: [],
  baysRange: { min: null, max: null },
  priceRange: { min: null, max: null },
  idlePowerRange: { min: null, max: null },
  minLan: "all",
  ramSlots: "all",
  transcode: "any",
  noise: "any",
  eccOnly: false,
  noLockOnly: false,
};

export interface FilterableNasRow {
  readonly nas: NasModel;
  readonly brandName: string;
  readonly cpuName: string;
  readonly totalBays: number;
  readonly hasIgpu: boolean;
  readonly est4kStreams: number;
  readonly av1Decode: boolean;
  readonly isCompletelyOpen: boolean;
}

export function countActiveModalFilters(state: NasFilterModalState): number {
  let count = 0;
  if (state.brandIds.length > 0) count += 1;
  if (state.baysRange.min !== null || state.baysRange.max !== null) count += 1;
  if (state.priceRange.min !== null || state.priceRange.max !== null) count += 1;
  if (state.idlePowerRange.min !== null || state.idlePowerRange.max !== null) count += 1;
  if (state.minLan !== "all") count += 1;
  if (state.ramSlots !== "all") count += 1;
  if (state.transcode !== "any") count += 1;
  if (state.noise !== "any") count += 1;
  if (state.eccOnly) count += 1;
  if (state.noLockOnly) count += 1;
  return count;
}

export function matchesModalFilters(
  row: FilterableNasRow,
  filters: NasFilterModalState,
  currency: CurrencyCode,
  excludeFacet?: "brands" | "bays" | "price" | "power",
): boolean {
  const { nas } = row;

  if (excludeFacet !== "brands" && filters.brandIds.length > 0 && !filters.brandIds.includes(nas.brand_id)) {
    return false;
  }

  if (excludeFacet !== "bays") {
    if (filters.baysRange.min !== null && row.totalBays < filters.baysRange.min) {
      return false;
    }
    if (filters.baysRange.max !== null && row.totalBays > filters.baysRange.max) {
      return false;
    }
  }

  if (excludeFacet !== "price" && (filters.priceRange.min !== null || filters.priceRange.max !== null)) {
    const price = resolveRegionalPrice(nas, currency);
    if (price <= 0) {
      return false;
    }
    if (filters.priceRange.min !== null && price < filters.priceRange.min) {
      return false;
    }
    if (filters.priceRange.max !== null && price > filters.priceRange.max) {
      return false;
    }
  }

  if (excludeFacet !== "power" && (filters.idlePowerRange.min !== null || filters.idlePowerRange.max !== null)) {
    if (nas.power_idle_w === null) {
      return false;
    }
    if (filters.idlePowerRange.min !== null && nas.power_idle_w < filters.idlePowerRange.min) {
      return false;
    }
    if (filters.idlePowerRange.max !== null && nas.power_idle_w > filters.idlePowerRange.max) {
      return false;
    }
  }

  if (filters.minLan === "2.5" && nas.max_native_lan_gbps < 2.5) {
    return false;
  }
  if (filters.minLan === "10" && nas.max_native_lan_gbps < 10 && nas.pcie_expansion_slot === "none") {
    return false;
  }

  if (filters.ramSlots === "0" && nas.ram_slots_total !== 0) {
    return false;
  }
  if (filters.ramSlots === "1plus" && nas.ram_slots_total < 1) {
    return false;
  }
  if (filters.ramSlots === "2plus" && nas.ram_slots_total < 2) {
    return false;
  }

  if (filters.transcode === "igpu" && (!row.hasIgpu || row.est4kStreams < 1)) {
    return false;
  }
  if (filters.transcode === "av1" && (!row.hasIgpu || !row.av1Decode)) {
    return false;
  }

  if (filters.noise === "bedroom" && (nas.noise_idle_dba === null || nas.noise_idle_dba > 21)) {
    return false;
  }
  if (filters.noise === "living" && (nas.noise_idle_dba === null || nas.noise_idle_dba > 24)) {
    return false;
  }

  if (filters.eccOnly && !nas.ram_ecc_supported) {
    return false;
  }
  if (filters.noLockOnly && !row.isCompletelyOpen) {
    return false;
  }

  return true;
}

function buildHistogramBuckets(
  values: readonly number[],
  min: number,
  max: number,
  bucketCount = 12,
): readonly number[] {
  const counts = new Array<number>(bucketCount).fill(0);
  if (values.length === 0 || max <= min) {
    return counts;
  }
  const span = max - min;
  for (const val of values) {
    const normalized = Math.max(0, Math.min(0.9999, (val - min) / span));
    const idx = Math.floor(normalized * bucketCount);
    counts[idx] = (counts[idx] ?? 0) + 1;
  }
  return counts;
}

interface HistogramRangeProps {
  readonly title: string;
  readonly unit: string;
  readonly minBound: number;
  readonly maxBound: number;
  readonly step: number;
  readonly buckets: readonly number[];
  readonly range: NumericRange;
  readonly onChange: (next: NumericRange) => void;
  readonly minLabel: string;
  readonly maxLabel: string;
}

function HistogramRangeSection({
  title,
  unit,
  minBound,
  maxBound,
  step,
  buckets,
  range,
  onChange,
  minLabel,
  maxLabel,
}: HistogramRangeProps) {
  const maxBucket = Math.max(1, ...buckets);
  const effMin = range.min ?? minBound;
  const effMax = range.max ?? maxBound;
  const span = Math.max(1, maxBound - minBound);

  return (
    <section className="border-b border-border py-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
        <span className="text-xs text-muted-foreground tabular-nums">
          {Math.round(effMin)}–{Math.round(effMax)} {unit}
        </span>
      </div>

      {/* 12-Bar Mini Distribution Histogram */}
      <div className="mb-3 flex h-12 items-end gap-1 rounded-xl border border-border bg-card px-2.5 pt-2 pb-1.5">
        {buckets.map((count, idx) => {
          const bucketStart = minBound + (idx / buckets.length) * span;
          const bucketEnd = minBound + ((idx + 1) / buckets.length) * span;
          const inRange = bucketEnd >= effMin && bucketStart <= effMax;
          const heightPct = count === 0 ? 4 : Math.max(14, Math.round((count / maxBucket) * 100));
          return (
            <div key={idx} className="flex h-full flex-1 items-end">
              <div
                className={cn(
                  "w-full rounded-t-[2px] transition-colors",
                  count === 0 ? "bg-border" : inRange ? "bg-foreground/80" : "bg-muted",
                )}
                style={{ height: `${String(heightPct)}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* Min / Max Inputs */}
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-muted-foreground">{minLabel}</span>
          <div className="flex h-10 items-center rounded-lg border border-input bg-card px-3 focus-within:border-foreground">
            <input
              type="number"
              min={minBound}
              max={maxBound}
              step={step}
              placeholder={String(Math.round(minBound))}
              value={range.min === null ? "" : String(range.min)}
              onChange={(event) => {
                const raw = event.target.value.trim();
                if (raw === "") {
                  onChange({ ...range, min: null });
                  return;
                }
                const parsed = Number(raw);
                if (Number.isFinite(parsed)) {
                  onChange({ ...range, min: Math.max(minBound, Math.min(maxBound, parsed)) });
                }
              }}
              className="w-full bg-transparent text-sm font-medium text-foreground tabular-nums outline-none"
            />
            {unit ? <span className="ml-1 shrink-0 text-xs text-muted-foreground">{unit}</span> : null}
          </div>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-muted-foreground">{maxLabel}</span>
          <div className="flex h-10 items-center rounded-lg border border-input bg-card px-3 focus-within:border-foreground">
            <input
              type="number"
              min={minBound}
              max={maxBound}
              step={step}
              placeholder={String(Math.round(maxBound))}
              value={range.max === null ? "" : String(range.max)}
              onChange={(event) => {
                const raw = event.target.value.trim();
                if (raw === "") {
                  onChange({ ...range, max: null });
                  return;
                }
                const parsed = Number(raw);
                if (Number.isFinite(parsed)) {
                  onChange({ ...range, max: Math.max(minBound, Math.min(maxBound, parsed)) });
                }
              }}
              className="w-full bg-transparent text-sm font-medium text-foreground tabular-nums outline-none"
            />
            {unit ? <span className="ml-1 shrink-0 text-xs text-muted-foreground">{unit}</span> : null}
          </div>
        </label>
      </div>
    </section>
  );
}

interface SegmentedOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

function ModalSegmentedGroup<T extends string>({
  title,
  value,
  options,
  onChange,
}: {
  readonly title: string;
  readonly value: T;
  readonly options: readonly SegmentedOption<T>[];
  readonly onChange: (next: T) => void;
}) {
  return (
    <section className="border-b border-border py-5">
      <h3 className="mb-3 text-[15px] font-semibold text-foreground">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                "h-9 rounded-full border px-4 text-xs font-medium transition-colors",
                active
                  ? "border-foreground bg-foreground text-background font-semibold"
                  : "border-input bg-card text-foreground hover:border-foreground",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface ModalCopy {
  readonly title: string;
  readonly clearAll: string;
  readonly showResults: string;
  readonly noMatches: string;
  readonly minLabel: string;
  readonly maxLabel: string;
  readonly baysUnit: string;
  readonly featuresTitle: string;
}

const MODAL_COPY: Readonly<Record<Locale, ModalCopy>> = {
  en: {
    title: "Filters",
    clearAll: "Clear all",
    showResults: "Show {count} NAS",
    noMatches: "No matches",
    minLabel: "Minimum",
    maxLabel: "Maximum",
    baysUnit: "bays",
    featuresTitle: "Features & Policy",
  },
  de: {
    title: "Filter",
    clearAll: "Alle löschen",
    showResults: "{count} NAS anzeigen",
    noMatches: "Keine Treffer",
    minLabel: "Minimum",
    maxLabel: "Maximum",
    baysUnit: "Bays",
    featuresTitle: "Funktionen & Richtlinie",
  },
  ja: {
    title: "フィルター",
    clearAll: "すべてクリア",
    showResults: "{count} 件のNASを表示",
    noMatches: "該当なし",
    minLabel: "最小",
    maxLabel: "最大",
    baysUnit: "ベイ",
    featuresTitle: "機能・ドライブ制限",
  },
  fr: {
    title: "Filtres",
    clearAll: "Tout effacer",
    showResults: "Afficher {count} NAS",
    noMatches: "Aucun résultat",
    minLabel: "Minimum",
    maxLabel: "Maximum",
    baysUnit: "baies",
    featuresTitle: "Fonctionnalités & Politique",
  },
  es: {
    title: "Filtros",
    clearAll: "Borrar todo",
    showResults: "Mostrar {count} NAS",
    noMatches: "Sin resultados",
    minLabel: "Mínimo",
    maxLabel: "Máximo",
    baysUnit: "bahías",
    featuresTitle: "Funciones y política",
  },
  zh: {
    title: "筛选条件",
    clearAll: "清空全部",
    showResults: "显示 {count} 款 NAS",
    noMatches: "无匹配机型",
    minLabel: "最小值",
    maxLabel: "最大值",
    baysUnit: "盘位",
    featuresTitle: "特性与盘锁策略",
  },
};

export interface NasFilterModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly locale: Locale;
  readonly currency: CurrencyCode;
  readonly scopeRows: readonly FilterableNasRow[];
  readonly allRows: readonly FilterableNasRow[];
  readonly filters: NasFilterModalState;
  readonly onApply: (next: NasFilterModalState) => void;
}

export function NasFilterModal({
  open,
  onClose,
  locale,
  currency,
  scopeRows,
  allRows,
  filters,
  onApply,
}: NasFilterModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={MODAL_COPY[locale].title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-0 backdrop-blur-[2px] sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <NasFilterModalBody
        locale={locale}
        currency={currency}
        scopeRows={scopeRows}
        allRows={allRows}
        initialFilters={filters}
        onApply={(next) => {
          onApply(next);
          onClose();
        }}
        onClose={onClose}
      />
    </div>
  );
}

function NasFilterModalBody({
  locale,
  currency,
  scopeRows,
  allRows,
  initialFilters,
  onApply,
  onClose,
}: {
  readonly locale: Locale;
  readonly currency: CurrencyCode;
  readonly scopeRows: readonly FilterableNasRow[];
  readonly allRows: readonly FilterableNasRow[];
  readonly initialFilters: NasFilterModalState;
  readonly onApply: (next: NasFilterModalState) => void;
  readonly onClose: () => void;
}) {
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);
  const copy = MODAL_COPY[locale];

  const [draft, setDraft] = useState<NasFilterModalState>(initialFilters);

  const bounds = useMemo(() => {
    const bayVals = allRows.map((r) => r.totalBays);
    const priceVals = allRows.map((r) => resolveRegionalPrice(r.nas, currency)).filter((p) => p > 0);
    const powerVals = allRows.map((r) => r.nas.power_idle_w).filter((w): w is number => w !== null);

    return {
      baysMin: Math.min(0, ...bayVals),
      baysMax: Math.max(8, ...bayVals),
      priceMin: priceVals.length > 0 ? Math.floor(Math.min(...priceVals) / 50) * 50 : 0,
      priceMax: priceVals.length > 0 ? Math.ceil(Math.max(...priceVals) / 50) * 50 : 3000,
      powerMin: powerVals.length > 0 ? Math.floor(Math.min(...powerVals)) : 0,
      powerMax: powerVals.length > 0 ? Math.ceil(Math.max(...powerVals)) : 80,
    };
  }, [allRows, currency]);

  const baysBuckets = useMemo(() => {
    const vals = scopeRows.filter((r) => matchesModalFilters(r, draft, currency, "bays")).map((r) => r.totalBays);
    return buildHistogramBuckets(vals, bounds.baysMin, bounds.baysMax, 12);
  }, [scopeRows, draft, currency, bounds.baysMin, bounds.baysMax]);

  const priceBuckets = useMemo(() => {
    const vals = scopeRows
      .filter((r) => matchesModalFilters(r, draft, currency, "price"))
      .map((r) => resolveRegionalPrice(r.nas, currency))
      .filter((p) => p > 0);
    return buildHistogramBuckets(vals, bounds.priceMin, bounds.priceMax, 12);
  }, [scopeRows, draft, currency, bounds.priceMin, bounds.priceMax]);

  const powerBuckets = useMemo(() => {
    const vals = scopeRows
      .filter((r) => matchesModalFilters(r, draft, currency, "power"))
      .map((r) => r.nas.power_idle_w)
      .filter((w): w is number => w !== null);
    return buildHistogramBuckets(vals, bounds.powerMin, bounds.powerMax, 12);
  }, [scopeRows, draft, currency, bounds.powerMin, bounds.powerMax]);

  const brandCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of scopeRows) {
      if (matchesModalFilters(row, draft, currency, "brands")) {
        map.set(row.nas.brand_id, (map.get(row.nas.brand_id) ?? 0) + 1);
      }
    }
    return map;
  }, [scopeRows, draft, currency]);

  const sortedBrands = useMemo(() => brands.slice().sort((a, b) => a.name.localeCompare(b.name)), []);

  const matchCount = useMemo(
    () => scopeRows.filter((row) => matchesModalFilters(row, draft, currency)).length,
    [scopeRows, draft, currency],
  );

  const activeDraftCount = countActiveModalFilters(draft);

  function toggleBrand(id: string): void {
    setDraft((prev) => ({
      ...prev,
      brandIds: prev.brandIds.includes(id) ? prev.brandIds.filter((b) => b !== id) : [...prev.brandIds, id],
    }));
  }

  return (
    <div
      className="flex h-dvh max-h-dvh w-full flex-col overflow-hidden bg-popover text-popover-foreground shadow-[var(--shadow-float)] sm:h-auto sm:max-h-[min(90dvh,840px)] sm:max-w-[700px] sm:rounded-2xl sm:border sm:border-border"
      onMouseDown={(event) => event.stopPropagation()}
    >
      {/* Header */}
      <header className="relative flex h-16 shrink-0 items-center justify-center border-b border-border px-6">
        <button
          type="button"
          onClick={onClose}
          aria-label={t("shell.close")}
          className="absolute left-4 grid size-8 place-items-center rounded-full text-foreground transition-colors hover:bg-muted"
        >
          <X className="size-4" strokeWidth={2.5} aria-hidden="true" />
        </button>
        <h2 className="text-base font-semibold text-foreground">{copy.title}</h2>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-6">
        {/* 1. Bays Distribution Histogram */}
        <HistogramRangeSection
          title={t("catalog.filterBays")}
          unit={copy.baysUnit}
          minBound={bounds.baysMin}
          maxBound={bounds.baysMax}
          step={1}
          buckets={baysBuckets}
          range={draft.baysRange}
          onChange={(baysRange) => setDraft((prev) => ({ ...prev, baysRange }))}
          minLabel={copy.minLabel}
          maxLabel={copy.maxLabel}
        />

        {/* 2. Reference Price Distribution Histogram */}
        <HistogramRangeSection
          title={t("catalog.colPrice")}
          unit={currency}
          minBound={bounds.priceMin}
          maxBound={bounds.priceMax}
          step={currency === "JPY" ? 5000 : 50}
          buckets={priceBuckets}
          range={draft.priceRange}
          onChange={(priceRange) => setDraft((prev) => ({ ...prev, priceRange }))}
          minLabel={copy.minLabel}
          maxLabel={copy.maxLabel}
        />

        {/* 3. Idle Power Distribution Histogram */}
        <HistogramRangeSection
          title={t("detail.specIdleW")}
          unit="W"
          minBound={bounds.powerMin}
          maxBound={bounds.powerMax}
          step={1}
          buckets={powerBuckets}
          range={draft.idlePowerRange}
          onChange={(idlePowerRange) => setDraft((prev) => ({ ...prev, idlePowerRange }))}
          minLabel={copy.minLabel}
          maxLabel={copy.maxLabel}
        />

        {/* 4. Multi-Select Brands */}
        <section className="border-b border-border py-5">
          <h3 className="mb-3.5 text-[15px] font-semibold text-foreground">{t("catalog.filterBrand")}</h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {sortedBrands.map((brand) => {
              const count = brandCounts.get(brand.id) ?? 0;
              const checked = draft.brandIds.includes(brand.id);
              const disabled = count === 0 && !checked;
              return (
                <button
                  key={brand.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={checked}
                  onClick={() => toggleBrand(brand.id)}
                  className={cn(
                    "flex items-center gap-3 text-left text-sm transition-opacity",
                    disabled && "cursor-not-allowed opacity-40",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                      checked
                        ? "border-foreground bg-foreground text-background"
                        : "border-input bg-card text-transparent",
                    )}
                  >
                    <Check className="size-3.5" strokeWidth={2.75} />
                  </span>
                  <span className="flex-1 truncate font-medium text-foreground">{brand.name}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. Minimum LAN */}
        <ModalSegmentedGroup<LanFilter>
          title={t("catalog.filterLan")}
          value={draft.minLan}
          onChange={(minLan) => setDraft((prev) => ({ ...prev, minLan }))}
          options={[
            { value: "all", label: ui.allOption },
            { value: "1", label: "1GbE+" },
            { value: "2.5", label: "2.5GbE+" },
            { value: "10", label: "10GbE+" },
          ]}
        />

        {/* 6. RAM Slots */}
        <ModalSegmentedGroup<RamSlotsFilter>
          title={ui.ramSlotsFilter}
          value={draft.ramSlots}
          onChange={(ramSlots) => setDraft((prev) => ({ ...prev, ramSlots }))}
          options={[
            { value: "all", label: ui.allOption },
            { value: "0", label: ui.ramSlots0 },
            { value: "1plus", label: ui.ramSlots1Plus },
            { value: "2plus", label: ui.ramSlots2Plus },
          ]}
        />

        {/* 7. 4K Transcode */}
        <ModalSegmentedGroup<TranscodeFilter>
          title={t("catalog.filterTranscode")}
          value={draft.transcode}
          onChange={(transcode) => setDraft((prev) => ({ ...prev, transcode }))}
          options={[
            { value: "any", label: ui.transcodeAny },
            { value: "igpu", label: ui.transcodeIgpu },
            { value: "av1", label: ui.transcodeAv1 },
          ]}
        />

        {/* 8. Noise */}
        <ModalSegmentedGroup<NoiseFilter>
          title={ui.noiseFilter}
          value={draft.noise}
          onChange={(noise) => setDraft((prev) => ({ ...prev, noise }))}
          options={[
            { value: "any", label: t("screener.noiseAny") },
            { value: "bedroom", label: t("screener.noiseBedroom") },
            { value: "living", label: t("screener.noiseLiving") },
          ]}
        />

        {/* 9. Features & Policy Switches */}
        <section className="py-5">
          <h3 className="mb-3.5 text-[15px] font-semibold text-foreground">{copy.featuresTitle}</h3>
          <div className="flex flex-col gap-4">
            <label className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium text-foreground">
              <span>{t("catalog.filterEcc")}</span>
              <Switch
                checked={draft.eccOnly}
                onCheckedChange={(eccOnly) => setDraft((prev) => ({ ...prev, eccOnly }))}
                label={t("catalog.filterEcc")}
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium text-foreground">
              <span>{t("catalog.filterNoLock")}</span>
              <Switch
                checked={draft.noLockOnly}
                onCheckedChange={(noLockOnly) => setDraft((prev) => ({ ...prev, noLockOnly }))}
                label={t("catalog.filterNoLock")}
              />
            </label>
          </div>
        </section>
      </div>

      {/* Footer: Clear all + Solid #222222 Primary Action */}
      <footer className="flex shrink-0 items-center justify-between border-t border-border px-6 py-4">
        <button
          type="button"
          disabled={activeDraftCount === 0}
          onClick={() => setDraft(EMPTY_NAS_MODAL_FILTERS)}
          className="rounded-lg px-2 py-2 text-sm font-semibold text-foreground underline underline-offset-2 transition-colors disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
        >
          {copy.clearAll}
        </button>
        <button
          type="button"
          disabled={matchCount === 0}
          onClick={() => onApply(draft)}
          className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {matchCount === 0 ? copy.noMatches : copy.showResults.replace("{count}", String(matchCount))}
        </button>
      </footer>
    </div>
  );
}
