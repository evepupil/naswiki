"use client";

import type { DdrGeneration, Locale, NasModel, RefRamModule } from "@homenas/catalog";
import { resolveRegionalPrice } from "@homenas/nas-core";
import { ArrowUpRight, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatCatalogPrice, formatRamFormFactor, getCatalogUiCopy } from "@/components/catalog/format-helpers";
import { ConfidenceBadge, Input, PillGroup, Select, Switch } from "@/components/ui";
import { nasModels, refRamModules } from "@/lib/catalog-data";
import { createTranslator, localeHref } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences-context";
import { tWithFallback, type LocalizedFallbackMap } from "../shared/t-fallback";

const MEMORY_SEARCH_FALLBACKS: LocalizedFallbackMap = {
  en: "Filter by part number, DDR gen, capacity, or ECC",
  de: "Nach Teilenummer, DDR-Generation, Kapazität oder ECC filtern",
  ja: "型番・DDR 世代・容量・ECC で絞り込み",
  fr: "Filtrer par référence, DDR, capacité ou ECC",
  es: "Filtrar por referencia, DDR, capacidad o ECC",
  zh: "按型号、DDR 代数、容量或 ECC 筛选",
};

export interface MemoryDirectoryClientProps {
  readonly locale: Locale;
}

type DdrFilter = "all" | DdrGeneration;
type OriginFilter = "all" | "vendor" | "third_party";
type CapacityFilter = "all" | "8" | "16" | "32" | "64";
type RamSort = "default" | "price_asc" | "capacity_desc";

function findMatchedNasModels(ram: RefRamModule): readonly NasModel[] {
  return nasModels
    .filter((nas) => {
      if (nas.ram_form_factor === "soldered_only" || nas.ram_slots_total === 0) {
        return false;
      }
      if (nas.ram_form_factor !== ram.form_factor) {
        return false;
      }
      const nasDdr = nas.ram_type.startsWith("DDR5") ? "DDR5" : nas.ram_type.startsWith("DDR4") ? "DDR4" : "DDR3";
      if (nasDdr !== ram.ddr_gen) {
        return false;
      }
      if (ram.ecc && !nas.ram_ecc_supported) {
        return false;
      }
      const maxGb = nas.ram_community_max_gb ?? nas.ram_official_max_gb;
      return ram.capacity_gb <= maxGb;
    })
    .sort((a, b) => {
      const aCur = a.status === "current" ? 0 : 1;
      const bCur = b.status === "current" ? 0 : 1;
      if (aCur !== bCur) {
        return aCur - bCur;
      }
      return b.release_year - a.release_year || a.full_name.localeCompare(b.full_name);
    })
    .slice(0, 6);
}

export function MemoryDirectoryClient({ locale }: MemoryDirectoryClientProps) {
  const { currency } = usePreferences();
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const [query, setQuery] = useState("");
  const [ddr, setDdr] = useState<DdrFilter>("all");
  const [eccOnly, setEccOnly] = useState(false);
  const [origin, setOrigin] = useState<OriginFilter>("all");
  const [capacity, setCapacity] = useState<CapacityFilter>("all");
  const [sortBy, setSortBy] = useState<RamSort>("default");

  const enriched = useMemo(() => {
    return refRamModules.map((ram) => {
      const matchedNas = findMatchedNasModels(ram);
      return {
        ram,
        matchedNas,
        haystack: [
          ram.brand,
          ram.part_number,
          `${String(ram.capacity_gb)}gb`,
          ram.ddr_gen,
          formatRamFormFactor(ram.form_factor),
          ram.ecc ? "ecc" : "non-ecc",
          ...matchedNas.map((n) => n.full_name),
        ]
          .join(" ")
          .toLowerCase(),
      };
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = enriched.filter(({ ram, haystack }) => {
      if (q.length > 0 && !haystack.includes(q)) {
        return false;
      }
      if (ddr !== "all" && ram.ddr_gen !== ddr) {
        return false;
      }
      if (eccOnly && !ram.ecc) {
        return false;
      }
      if (origin === "vendor" && !ram.is_vendor_original) {
        return false;
      }
      if (origin === "third_party" && ram.is_vendor_original) {
        return false;
      }
      if (capacity !== "all" && ram.capacity_gb !== Number(capacity)) {
        return false;
      }
      return true;
    });

    return matched.slice().sort((a, b) => {
      if (sortBy === "price_asc") {
        return (
          resolveRegionalPrice(a.ram, currency) - resolveRegionalPrice(b.ram, currency) ||
          a.ram.part_number.localeCompare(b.ram.part_number)
        );
      }
      if (sortBy === "capacity_desc") {
        return b.ram.capacity_gb - a.ram.capacity_gb || a.ram.msrp_usd - b.ram.msrp_usd;
      }
      if (a.ram.ddr_gen !== b.ram.ddr_gen) {
        return b.ram.ddr_gen.localeCompare(a.ram.ddr_gen);
      }
      if (a.ram.ecc !== b.ram.ecc) {
        return a.ram.ecc ? -1 : 1;
      }
      return a.ram.capacity_gb - b.ram.capacity_gb;
    });
  }, [enriched, query, ddr, eccOnly, origin, capacity, sortBy, currency]);

  const hasActiveFilters =
    query.trim().length > 0 || ddr !== "all" || eccOnly || origin !== "all" || capacity !== "all";

  function clearFilters(): void {
    setQuery("");
    setDdr("all");
    setEccOnly(false);
    setOrigin("all");
    setCapacity("all");
    setSortBy("default");
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Restrained Filter Panel */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tWithFallback(t, locale, "memory.searchPlaceholder", MEMORY_SEARCH_FALLBACKS)}
              aria-label={tWithFallback(t, locale, "memory.searchPlaceholder", MEMORY_SEARCH_FALLBACKS)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-4">
            <span className="shrink-0 text-xs font-medium text-muted-foreground">{t("catalog.filterDdr")}:</span>
            <PillGroup<DdrFilter>
              ariaLabel={t("catalog.filterDdr")}
              value={ddr}
              onValueChange={setDdr}
              size="xs"
              options={[
                { value: "all", label: ui.allOption },
                { value: "DDR5", label: "DDR5" },
                { value: "DDR4", label: "DDR4" },
                { value: "DDR3", label: "DDR3" },
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label={t("catalog.sortLabel")}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as RamSort)}
            >
              <option value="default">{t("catalog.sortDefault")}</option>
              <option value="price_asc">{t("catalog.sortPriceAsc")}</option>
              <option value="capacity_desc">{t("catalog.colCapacity")} ↓</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-border pt-3.5 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="ram-origin" className="text-xs font-medium text-muted-foreground">
              {t("catalog.colVendorOrig")}
            </label>
            <Select id="ram-origin" value={origin} onChange={(e) => setOrigin(e.target.value as OriginFilter)}>
              <option value="all">{ui.ramAllVendors}</option>
              <option value="vendor">{t("catalog.vendorOriginal")}</option>
              <option value="third_party">{t("catalog.thirdParty")}</option>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="ram-cap" className="text-xs font-medium text-muted-foreground">
              {t("catalog.colCapacity")}
            </label>
            <Select id="ram-cap" value={capacity} onChange={(e) => setCapacity(e.target.value as CapacityFilter)}>
              <option value="all">{ui.allOption}</option>
              <option value="8">8 GB</option>
              <option value="16">16 GB</option>
              <option value="32">32 GB</option>
              <option value="64">64 GB</option>
            </Select>
          </div>

          <div className="flex items-end pb-1.5">
            <label className="inline-flex w-full cursor-pointer items-center justify-between gap-2 text-xs font-medium text-foreground">
              <span>{t("catalog.filterEcc")}</span>
              <Switch checked={eccOnly} onCheckedChange={setEccOnly} label={t("catalog.filterEcc")} />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <span className="text-sm font-semibold text-foreground tabular-nums">
            {t("catalog.resultsCount", { count: filtered.length })}
          </span>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-full border border-input bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>{t("catalog.clearFilters")}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Memory Cards */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-14 text-center">
          <p className="text-base font-semibold text-foreground">{ui.noMatchesTitle}</p>
          <p className="max-w-md text-sm text-muted-foreground">{ui.noMatchesHint}</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-1 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>{t("catalog.clearFilters")}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map(({ ram, matchedNas }) => {
            const priceStr = formatCatalogPrice(ram, currency, locale);
            const formFactorLabel = formatRamFormFactor(ram.form_factor);

            return (
              <article
                key={ram.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-foreground">
                        {ram.brand} <span className="spec-mono">{ram.part_number}</span>
                      </h2>
                      <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
                        {ram.capacity_gb} GB · {ram.ddr_gen} {formFactorLabel} ·{" "}
                        {ram.ecc ? "ECC" : t("detail.ramEccNo")} ·{" "}
                        {ram.is_vendor_original ? t("catalog.vendorOriginal") : t("catalog.thirdParty")}
                      </p>
                    </div>
                    {priceStr !== null ? (
                      <span className="spec-mono shrink-0 text-sm font-semibold text-foreground">{priceStr}</span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {ui.ramSpeedLabel}: <strong className="spec-mono text-foreground">{ram.speed_mts} MT/s</strong>
                    </span>
                    <span>
                      {ui.ramVoltageLabel}: <strong className="spec-mono text-foreground">{ram.voltage_v}V</strong>
                    </span>
                    <ConfidenceBadge tier={ram.confidence} label={t(`confidence.${ram.confidence}`)} />
                  </div>

                  {ram.notes !== null ? (
                    <p className="break-long-word text-xs leading-5 text-muted-foreground">{ram.notes}</p>
                  ) : null}
                </div>

                {/* Compatible Popular NAS Links */}
                <div className="border-t border-border pt-3">
                  <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {ui.compatibleNasHeading}
                  </div>
                  {matchedNas.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{ui.compatibleNasEmpty}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {matchedNas.map((nas) => (
                        <Link
                          key={nas.id}
                          href={localeHref(locale, `/nas/${nas.id}/`)}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground"
                        >
                          <span className="max-w-[180px] truncate">{nas.full_name}</span>
                          <ArrowUpRight className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
