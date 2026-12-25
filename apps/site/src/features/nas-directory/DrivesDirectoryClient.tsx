"use client";

import type { Locale, RefHdd } from "@homenas/catalog";
import { classifyDriveRecordingRisk, resolveRegionalPrice } from "@homenas/nas-core";
import { ArrowRight, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatCatalogPrice, formatHddFormFactor, getCatalogUiCopy } from "@/components/catalog/format-helpers";
import { ProductTile } from "@/components/catalog/ProductTile";
import { ConfidenceBadge, Input, PillGroup, Select, StatusBadge, Switch } from "@/components/ui";
import { hddById, refHdds } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { getHddImage } from "@/lib/media";
import { usePreferences } from "@/lib/preferences-context";
import { tWithFallback, type LocalizedFallbackMap } from "../shared/t-fallback";

const DRIVES_SEARCH_FALLBACKS: LocalizedFallbackMap = {
  en: "Filter by model, series, capacity, or CMR/SMR",
  de: "Nach Modell, Serie, Kapazität oder CMR/SMR filtern",
  ja: "型番・シリーズ・容量・CMR/SMR で絞り込み",
  fr: "Filtrer par modèle, série, capacité ou CMR/SMR",
  es: "Filtrar por modelo, serie, capacidad o CMR/SMR",
  zh: "按型号、系列、容量或 CMR/SMR 筛选",
};

export interface DrivesDirectoryClientProps {
  readonly locale: Locale;
}

type TechFilter = "all" | "CMR" | "SMR";
type CapacityFilter = "all" | "le4" | "6to10" | "12to16" | "ge18";
type RpmFilter = "all" | "5400" | "7200";
type TlerFilter = "all" | "yes" | "no";
type IdlePowerFilter = "all" | "le4" | "le6";
type DriveSort = "default" | "price_asc" | "power_asc" | "capacity_desc";

function findFallbackCmrId(hdd: RefHdd): string | null {
  if (hdd.recommended_cmr_replacement_id !== null && hddById.has(hdd.recommended_cmr_replacement_id)) {
    return hdd.recommended_cmr_replacement_id;
  }
  const sameCap = refHdds
    .filter((c) => c.id !== hdd.id && classifyDriveRecordingRisk(c).isRaidSafe && c.capacity_tb >= hdd.capacity_tb)
    .sort((a, b) => a.capacity_tb - b.capacity_tb || a.msrp_usd - b.msrp_usd)[0];
  return sameCap?.id ?? null;
}

export function DrivesDirectoryClient({ locale }: DrivesDirectoryClientProps) {
  const { currency } = usePreferences();
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const [query, setQuery] = useState("");
  const [tech, setTech] = useState<TechFilter>("all");
  const [raidSafeOnly, setRaidSafeOnly] = useState(false);
  const [capacity, setCapacity] = useState<CapacityFilter>("all");
  const [rpm, setRpm] = useState<RpmFilter>("all");
  const [tler, setTler] = useState<TlerFilter>("all");
  const [idlePower, setIdlePower] = useState<IdlePowerFilter>("all");
  const [sortBy, setSortBy] = useState<DriveSort>("default");

  const enriched = useMemo(() => {
    return refHdds.map((hdd) => {
      const risk = classifyDriveRecordingRisk(hdd);
      const replacementId = risk.isRaidSafe ? null : findFallbackCmrId(hdd);
      return {
        hdd,
        risk,
        replacementId,
        haystack: [
          hdd.brand,
          hdd.series,
          hdd.model_code,
          `${String(hdd.capacity_tb)}tb`,
          hdd.recording_tech,
          formatHddFormFactor(hdd.form_factor),
        ]
          .join(" ")
          .toLowerCase(),
      };
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = enriched.filter(({ hdd, risk, haystack }) => {
      if (q.length > 0 && !haystack.includes(q)) {
        return false;
      }
      if (tech === "CMR" && (risk.isSmr || hdd.recording_tech !== "CMR")) {
        return false;
      }
      if (tech === "SMR" && !risk.isSmr) {
        return false;
      }
      if (raidSafeOnly && !risk.isRaidSafe) {
        return false;
      }
      if (capacity === "le4" && hdd.capacity_tb > 4) {
        return false;
      }
      if (capacity === "6to10" && (hdd.capacity_tb < 6 || hdd.capacity_tb > 10)) {
        return false;
      }
      if (capacity === "12to16" && (hdd.capacity_tb < 12 || hdd.capacity_tb > 16)) {
        return false;
      }
      if (capacity === "ge18" && hdd.capacity_tb < 18) {
        return false;
      }
      if (rpm === "5400" && hdd.rpm >= 7000) {
        return false;
      }
      if (rpm === "7200" && hdd.rpm < 7000) {
        return false;
      }
      if (tler === "yes" && !hdd.has_tler_erc) {
        return false;
      }
      if (tler === "no" && hdd.has_tler_erc) {
        return false;
      }
      if (idlePower === "le4" && hdd.power_idle_w > 4) {
        return false;
      }
      if (idlePower === "le6" && hdd.power_idle_w > 6) {
        return false;
      }
      return true;
    });

    return matched.slice().sort((a, b) => {
      if (sortBy === "price_asc") {
        return (
          resolveRegionalPrice(a.hdd, currency) - resolveRegionalPrice(b.hdd, currency) ||
          a.hdd.model_code.localeCompare(b.hdd.model_code)
        );
      }
      if (sortBy === "power_asc") {
        return a.hdd.power_idle_w - b.hdd.power_idle_w || a.hdd.capacity_tb - b.hdd.capacity_tb;
      }
      if (sortBy === "capacity_desc") {
        return b.hdd.capacity_tb - a.hdd.capacity_tb || a.hdd.msrp_usd - b.hdd.msrp_usd;
      }
      if (a.risk.isRaidSafe !== b.risk.isRaidSafe) {
        return a.risk.isRaidSafe ? -1 : 1;
      }
      if (a.hdd.brand !== b.hdd.brand) {
        return a.hdd.brand.localeCompare(b.hdd.brand);
      }
      return a.hdd.capacity_tb - b.hdd.capacity_tb;
    });
  }, [enriched, query, tech, raidSafeOnly, capacity, rpm, tler, idlePower, sortBy, currency]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    tech !== "all" ||
    raidSafeOnly ||
    capacity !== "all" ||
    rpm !== "all" ||
    tler !== "all" ||
    idlePower !== "all";

  function clearFilters(): void {
    setQuery("");
    setTech("all");
    setRaidSafeOnly(false);
    setCapacity("all");
    setRpm("all");
    setTler("all");
    setIdlePower("all");
    setSortBy("default");
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Restrained Filter Bar */}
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
              placeholder={tWithFallback(t, locale, "drives.searchPlaceholder", DRIVES_SEARCH_FALLBACKS)}
              aria-label={tWithFallback(t, locale, "drives.searchPlaceholder", DRIVES_SEARCH_FALLBACKS)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-4">
            <span className="shrink-0 text-xs font-medium text-muted-foreground">{t("catalog.filterTech")}:</span>
            <PillGroup<TechFilter>
              ariaLabel={t("catalog.filterTech")}
              value={tech}
              onValueChange={setTech}
              size="xs"
              options={[
                { value: "all", label: ui.allOption },
                { value: "CMR", label: "CMR" },
                { value: "SMR", label: "SMR" },
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label={t("catalog.sortLabel")}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as DriveSort)}
            >
              <option value="default">{t("catalog.sortDefault")}</option>
              <option value="price_asc">{t("catalog.sortPriceAsc")}</option>
              <option value="power_asc">{t("catalog.sortPowerAsc")}</option>
              <option value="capacity_desc">{t("catalog.colCapacity")} ↓</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-border pt-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col gap-1">
            <label htmlFor="hdd-cap" className="text-xs font-medium text-muted-foreground">
              {t("catalog.filterCapacity")}
            </label>
            <Select id="hdd-cap" value={capacity} onChange={(e) => setCapacity(e.target.value as CapacityFilter)}>
              <option value="all">{ui.allOption}</option>
              <option value="le4">≤ 4 TB</option>
              <option value="6to10">6 – 10 TB</option>
              <option value="12to16">12 – 16 TB</option>
              <option value="ge18">≥ 18 TB</option>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="hdd-rpm" className="text-xs font-medium text-muted-foreground">
              {t("catalog.colRpm")}
            </label>
            <Select id="hdd-rpm" value={rpm} onChange={(e) => setRpm(e.target.value as RpmFilter)}>
              <option value="all">{ui.allOption}</option>
              <option value="5400">5400 / 5640 RPM</option>
              <option value="7200">7200 RPM</option>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="hdd-tler" className="text-xs font-medium text-muted-foreground">
              {t("catalog.colTler")}
            </label>
            <Select id="hdd-tler" value={tler} onChange={(e) => setTler(e.target.value as TlerFilter)}>
              <option value="all">{ui.allOption}</option>
              <option value="yes">{t("detail.specYes")}</option>
              <option value="no">{t("detail.specNo")}</option>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="hdd-idle-w" className="text-xs font-medium text-muted-foreground">
              {t("detail.specIdleW")}
            </label>
            <Select id="hdd-idle-w" value={idlePower} onChange={(e) => setIdlePower(e.target.value as IdlePowerFilter)}>
              <option value="all">{ui.allOption}</option>
              <option value="le4">≤ 4.0 W</option>
              <option value="le6">≤ 6.0 W</option>
            </Select>
          </div>

          <div className="flex items-end pb-1.5">
            <label className="inline-flex w-full cursor-pointer items-center justify-between gap-2 text-xs font-medium text-foreground">
              <span className="break-long-word">{t("catalog.filterRaidSafeOnly")}</span>
              <Switch
                checked={raidSafeOnly}
                onCheckedChange={setRaidSafeOnly}
                label={t("catalog.filterRaidSafeOnly")}
              />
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

      {/* Drive Reference Table */}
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
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                <th scope="col" className="py-3 pr-3 pl-4 font-medium">
                  {t("catalog.colModel")}
                </th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">
                  {t("catalog.colTech")}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("catalog.colCapacity")}
                </th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">
                  {ui.driveFormFactorLabel}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("catalog.colRpm")}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("catalog.colCache")}
                </th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">
                  {t("catalog.colTler")}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("catalog.colPower")}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("catalog.colNoise")}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("catalog.colPrice")}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("confidence.label")}
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ hdd, risk, replacementId }) => {
                const priceStr = formatCatalogPrice(hdd, currency, locale);
                const detailHref = localeHref(locale, `/drives/${hdd.id}/`);
                const isUnsafe = risk.isSmr || !risk.isRaidSafe;

                return (
                  <tr
                    key={hdd.id}
                    className={cn(
                      "border-b border-border transition-colors last:border-b-0",
                      isUnsafe ? "bg-danger-bg/30 hover:bg-danger-bg/45" : "hover:bg-muted/40",
                    )}
                  >
                    <td className="min-w-[270px] py-3 pr-3 pl-4">
                      <div className="flex items-center gap-3">
                        <ProductTile
                          image={getHddImage(hdd.id)}
                          fit="contain"
                          alt=""
                          sizes="48px"
                          fallbackKind="hdd"
                          className="size-12 shrink-0 rounded-lg border border-border"
                        />
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <Link
                            href={detailHref}
                            className="break-long-word font-medium text-foreground hover:underline"
                          >
                            {hdd.brand} {hdd.series} {hdd.capacity_tb}TB
                          </Link>
                          <span className="spec-mono text-xs text-muted-foreground">{hdd.model_code}</span>
                          {isUnsafe ? (
                            <div className="mt-0.5 flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-semibold text-danger-fg">
                                {t("catalog.smrWarningInline")}
                              </span>
                              {replacementId !== null ? (
                                <Link
                                  href={localeHref(locale, `/drives/${replacementId}/`)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground underline underline-offset-2"
                                >
                                  <span>{ui.drivesQuickCmrCta}</span>
                                  <ArrowRight className="size-3" aria-hidden="true" />
                                </Link>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      {isUnsafe ? (
                        <StatusBadge status="danger" striped label={risk.isSmr ? "SMR" : t("status.blocked")} />
                      ) : (
                        <StatusBadge status="safe" label="CMR" />
                      )}
                    </td>

                    <td className="spec-mono px-3 py-3 text-right font-semibold whitespace-nowrap text-foreground">
                      {hdd.capacity_tb} TB
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                      {formatHddFormFactor(hdd.form_factor)}
                    </td>
                    <td className="spec-mono px-3 py-3 text-right whitespace-nowrap text-foreground">{hdd.rpm}</td>
                    <td className="spec-mono px-3 py-3 text-right whitespace-nowrap text-muted-foreground">
                      {hdd.cache_mb} MB
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={cn(
                          "text-xs font-medium",
                          hdd.has_tler_erc ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {hdd.has_tler_erc ? t("detail.specYes") : t("detail.specNo")}
                      </span>
                    </td>
                    <td className="spec-mono px-3 py-3 text-right whitespace-nowrap text-foreground">
                      {hdd.power_idle_w.toFixed(1)}W / {hdd.power_load_w.toFixed(1)}W
                    </td>
                    <td className="spec-mono px-3 py-3 text-right whitespace-nowrap text-muted-foreground">
                      {hdd.noise_idle_dba !== null ? `${hdd.noise_idle_dba.toFixed(0)} dBA` : "—"}
                    </td>
                    <td className="spec-mono px-3 py-3 text-right font-semibold whitespace-nowrap text-foreground">
                      {priceStr ?? "—"}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <ConfidenceBadge tier={hdd.confidence} label={t(`confidence.${hdd.confidence}`)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
