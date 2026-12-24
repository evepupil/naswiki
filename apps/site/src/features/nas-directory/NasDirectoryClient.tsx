"use client";

import type { Locale, NasModel } from "@homenas/catalog";
import { evaluateDriveLock, gradeTranscode, resolveRegionalPrice } from "@homenas/nas-core";
import { ArrowRight, Check, Plus, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  NasChassisPlaceholder,
  formatBaysBadge,
  formatCatalogPrice,
  getCatalogUiCopy,
  interpolateTemplate,
} from "@/components/catalog";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  PillGroup,
  Select,
  StatusBadge,
  Switch,
  buttonVariants,
} from "@/components/ui";
import { brandById, brands, cpuProfileById, getM2SlotsForNas, nasModels } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences-context";

export interface NasDirectoryClientProps {
  readonly locale: Locale;
}

type BaysFilter = "all" | "2" | "4" | "6" | "8plus" | "all_flash";
type TranscodeFilter = "any" | "igpu" | "av1";
type LanFilter = "all" | "1" | "2.5" | "10";
type RamSlotsFilter = "all" | "1plus" | "2plus" | "0";
type NoiseFilter = "any" | "bedroom" | "living";
type SortOption = "default" | "price_asc" | "power_asc" | "bays_desc";

const MAX_COMPARE = 4;

interface EnrichedNasRow {
  readonly nas: NasModel;
  readonly brandName: string;
  readonly cpuName: string;
  readonly hasIgpu: boolean;
  readonly est4kStreams: number;
  readonly av1Decode: boolean;
  readonly transcodeStatus: "safe" | "caution" | "danger";
  readonly lockOverallStatus: "safe" | "caution" | "danger";
  readonly isCompletelyOpen: boolean;
  readonly m2Count: number;
  readonly m2HasWarning: boolean;
  readonly searchHaystack: string;
}

function parseInitialBays(raw: string | null): BaysFilter {
  if (raw === "2" || raw === "4" || raw === "6" || raw === "8plus" || raw === "all_flash") {
    return raw;
  }
  if (raw === "0") {
    return "all_flash";
  }
  if (raw === "6plus") {
    return "6";
  }
  return "all";
}

function parseInitialTranscode(raw: string | null): TranscodeFilter {
  if (raw === "igpu" || raw === "4k") {
    return "igpu";
  }
  if (raw === "av1") {
    return "av1";
  }
  return "any";
}

function parseInitialLan(raw: string | null): LanFilter {
  if (raw === "1" || raw === "2.5" || raw === "10") {
    return raw;
  }
  return "all";
}

export function NasDirectoryClient({ locale }: NasDirectoryClientProps) {
  const searchParams = useSearchParams();
  const { currency } = usePreferences();
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);

  const [query, setQuery] = useState<string>(() => searchParams.get("q") ?? "");
  const [brandId, setBrandId] = useState<string>(() => searchParams.get("brand") ?? "all");
  const [bays, setBays] = useState<BaysFilter>(() => parseInitialBays(searchParams.get("bays")));
  const [transcode, setTranscode] = useState<TranscodeFilter>(() =>
    parseInitialTranscode(searchParams.get("transcode")),
  );
  const [noLockOnly, setNoLockOnly] = useState<boolean>(
    () => searchParams.get("noLock") === "1" || searchParams.get("nolock") === "1",
  );
  const [eccOnly, setEccOnly] = useState<boolean>(() => searchParams.get("ecc") === "1");
  const [minLan, setMinLan] = useState<LanFilter>(() => parseInitialLan(searchParams.get("lan")));
  const [ramSlots, setRamSlots] = useState<RamSlotsFilter>("all");
  const [noise, setNoise] = useState<NoiseFilter>("any");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);

  const enrichedRows = useMemo<readonly EnrichedNasRow[]>(() => {
    return nasModels.map((nas) => {
      const brand = brandById.get(nas.brand_id);
      const cpu = cpuProfileById.get(nas.cpu_id);
      const m2Slots = getM2SlotsForNas(nas.id);
      const lockEval = evaluateDriveLock(nas, m2Slots, {
        freedomPolicy: "require_open_sata",
        allowCommunityScript: true,
      });
      const transcodeEval =
        cpu !== undefined ? gradeTranscode(cpu, { required4kStreams: 1, requiresHdrToneMapping: true }) : null;

      const isCompletelyOpen =
        nas.sata_drive_lock_policy === "open" &&
        (nas.m2_drive_lock_policy === "open" || nas.m2_drive_lock_policy === "not_applicable");

      const brandName = brand?.name ?? nas.brand_id;
      const cpuName = cpu?.name ?? nas.cpu_id;

      return {
        nas,
        brandName,
        cpuName,
        hasIgpu: cpu?.has_igpu ?? false,
        est4kStreams: cpu?.est_4k_streams ?? 0,
        av1Decode: cpu?.codec_av1_decode ?? false,
        transcodeStatus: transcodeEval?.status ?? "caution",
        lockOverallStatus: lockEval.overallStatus,
        isCompletelyOpen,
        m2Count: m2Slots.length,
        m2HasWarning: lockEval.m2SlotAnalysis.isAsymmetric || lockEval.m2SlotAnalysis.hasPcie3x1Bottleneck,
        searchHaystack: [nas.full_name, nas.model_name, nas.id, brandName, cpuName, nas.os_name]
          .join(" ")
          .toLowerCase(),
      };
    });
  }, []);

  const sortedBrands = useMemo(() => brands.slice().sort((a, b) => a.name.localeCompare(b.name)), []);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matched = enrichedRows.filter((row) => {
      const { nas } = row;
      if (q.length > 0 && !row.searchHaystack.includes(q)) {
        return false;
      }
      if (brandId !== "all" && nas.brand_id !== brandId) {
        return false;
      }

      const totalBays = nas.bays_35_sata + nas.bays_25_dedicated;
      if (bays === "all_flash") {
        if (nas.form_factor !== "all_flash" && totalBays > 0) {
          return false;
        }
      } else if (bays === "2") {
        if (totalBays !== 2) {
          return false;
        }
      } else if (bays === "4") {
        if (totalBays !== 4) {
          return false;
        }
      } else if (bays === "6") {
        if (totalBays !== 6) {
          return false;
        }
      } else if (bays === "8plus") {
        if (totalBays < 8) {
          return false;
        }
      }

      if (transcode === "igpu" && (!row.hasIgpu || row.est4kStreams < 1)) {
        return false;
      }
      if (transcode === "av1" && (!row.hasIgpu || !row.av1Decode)) {
        return false;
      }

      if (noLockOnly && !row.isCompletelyOpen) {
        return false;
      }
      if (eccOnly && !nas.ram_ecc_supported) {
        return false;
      }

      if (minLan === "2.5" && nas.max_native_lan_gbps < 2.5) {
        return false;
      }
      if (minLan === "10" && nas.max_native_lan_gbps < 10 && nas.pcie_expansion_slot === "none") {
        return false;
      }

      if (ramSlots === "0" && nas.ram_slots_total !== 0) {
        return false;
      }
      if (ramSlots === "1plus" && nas.ram_slots_total < 1) {
        return false;
      }
      if (ramSlots === "2plus" && nas.ram_slots_total < 2) {
        return false;
      }

      if (noise === "bedroom" && (nas.noise_idle_dba === null || nas.noise_idle_dba > 21)) {
        return false;
      }
      if (noise === "living" && (nas.noise_idle_dba === null || nas.noise_idle_dba > 24)) {
        return false;
      }

      return true;
    });

    return matched.slice().sort((a, b) => {
      if (sortBy === "price_asc") {
        const pa = resolveRegionalPrice(a.nas, currency) || Number.MAX_SAFE_INTEGER;
        const pb = resolveRegionalPrice(b.nas, currency) || Number.MAX_SAFE_INTEGER;
        return pa - pb || a.nas.full_name.localeCompare(b.nas.full_name);
      }
      if (sortBy === "power_asc") {
        const wa = a.nas.power_idle_w ?? Number.MAX_SAFE_INTEGER;
        const wb = b.nas.power_idle_w ?? Number.MAX_SAFE_INTEGER;
        return wa - wb || a.nas.full_name.localeCompare(b.nas.full_name);
      }
      if (sortBy === "bays_desc") {
        const ba = a.nas.bays_35_sata + a.nas.bays_25_dedicated;
        const bb = b.nas.bays_35_sata + b.nas.bays_25_dedicated;
        return bb - ba || b.nas.release_year - a.nas.release_year;
      }
      // Default: current models first, then newest release year, then name
      const aCur = a.nas.status === "current" ? 0 : 1;
      const bCur = b.nas.status === "current" ? 0 : 1;
      if (aCur !== bCur) {
        return aCur - bCur;
      }
      if (b.nas.release_year !== a.nas.release_year) {
        return b.nas.release_year - a.nas.release_year;
      }
      return a.nas.full_name.localeCompare(b.nas.full_name);
    });
  }, [enrichedRows, query, brandId, bays, transcode, noLockOnly, eccOnly, minLan, ramSlots, noise, sortBy, currency]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    brandId !== "all" ||
    bays !== "all" ||
    transcode !== "any" ||
    noLockOnly ||
    eccOnly ||
    minLan !== "all" ||
    ramSlots !== "all" ||
    noise !== "any";

  function clearAllFilters(): void {
    setQuery("");
    setBrandId("all");
    setBays("all");
    setTranscode("any");
    setNoLockOnly(false);
    setEccOnly(false);
    setMinLan("all");
    setRamSlots("all");
    setNoise("any");
    setSortBy("default");
  }

  function toggleCompare(id: string): void {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_COMPARE) {
        return prev;
      }
      return [...prev, id];
    });
  }

  const compareHref = localeHref(locale, `/compare/?models=${selectedIds.join(",")}`);

  return (
    <div className="flex flex-col gap-5">
      {/* Filter Control Panel */}
      <Card variant="panel">
        <CardContent className="flex flex-col gap-4 pt-5">
          {/* Row 1: Search, Brand, Sort */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("catalog.filterSearch")}
                aria-label={t("catalog.filterSearch")}
                className="pl-9"
              />
            </div>

            <div className="md:col-span-4">
              <Select
                aria-label={t("catalog.filterBrand")}
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
              >
                <option value="all">{t("catalog.filterBrandAll")}</option>
                {sortedBrands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-3">
              <Select
                aria-label={t("catalog.sortLabel")}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
              >
                <option value="default">{t("catalog.sortDefault")}</option>
                <option value="price_asc">{t("catalog.sortPriceAsc")}</option>
                <option value="power_asc">{t("catalog.sortPowerAsc")}</option>
                <option value="bays_desc">{t("catalog.sortBaysDesc")}</option>
              </Select>
            </div>
          </div>

          {/* Row 2: Bays & 4K Transcode pills */}
          <div className="flex flex-col gap-3 border-t border-border pt-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground">{t("catalog.filterBays")}:</span>
              <PillGroup<BaysFilter>
                ariaLabel={t("catalog.filterBays")}
                value={bays}
                onValueChange={setBays}
                size="xs"
                options={[
                  { value: "all", label: ui.allOption },
                  { value: "2", label: interpolateTemplate(ui.baysUnit, { n: 2 }) },
                  { value: "4", label: interpolateTemplate(ui.baysUnit, { n: 4 }) },
                  { value: "6", label: ui.bays6Plus },
                  { value: "8plus", label: ui.bays8Plus },
                  { value: "all_flash", label: ui.allFlash },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground">{t("catalog.filterTranscode")}:</span>
              <PillGroup<TranscodeFilter>
                ariaLabel={t("catalog.filterTranscode")}
                value={transcode}
                onValueChange={setTranscode}
                size="xs"
                options={[
                  { value: "any", label: ui.transcodeAny },
                  { value: "igpu", label: ui.transcodeIgpu },
                  { value: "av1", label: ui.transcodeAv1 },
                ]}
              />
            </div>
          </div>

          {/* Row 3: LAN, RAM slots, Noise, Switches */}
          <div className="grid grid-cols-1 gap-3 border-t border-border pt-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="nas-filter-lan" className="text-xs font-medium text-muted-foreground">
                {t("catalog.filterLan")}
              </label>
              <Select id="nas-filter-lan" value={minLan} onChange={(e) => setMinLan(e.target.value as LanFilter)}>
                <option value="all">{ui.allOption}</option>
                <option value="1">{t("screener.lan1g")}</option>
                <option value="2.5">{t("screener.lan25g")}</option>
                <option value="10">{t("screener.lan10g")}</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="nas-filter-ram-slots" className="text-xs font-medium text-muted-foreground">
                {ui.ramSlotsFilter}
              </label>
              <Select
                id="nas-filter-ram-slots"
                value={ramSlots}
                onChange={(e) => setRamSlots(e.target.value as RamSlotsFilter)}
              >
                <option value="all">{ui.allOption}</option>
                <option value="1plus">{ui.ramSlots1Plus}</option>
                <option value="2plus">{ui.ramSlots2Plus}</option>
                <option value="0">{ui.ramSlots0}</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="nas-filter-noise" className="text-xs font-medium text-muted-foreground">
                {ui.noiseFilter}
              </label>
              <Select id="nas-filter-noise" value={noise} onChange={(e) => setNoise(e.target.value as NoiseFilter)}>
                <option value="any">{t("screener.noiseAny")}</option>
                <option value="bedroom">{t("screener.noiseBedroom")}</option>
                <option value="living">{t("screener.noiseLiving")}</option>
              </Select>
            </div>

            <div className="flex flex-col justify-center gap-2.5 pt-1">
              <label className="inline-flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-foreground">
                <span className="break-long-word">{t("catalog.filterNoLock")}</span>
                <Switch checked={noLockOnly} onCheckedChange={setNoLockOnly} label={t("catalog.filterNoLock")} />
              </label>
              <label className="inline-flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-foreground">
                <span className="break-long-word">{t("catalog.filterEcc")}</span>
                <Switch checked={eccOnly} onCheckedChange={setEccOnly} label={t("catalog.filterEcc")} />
              </label>
            </div>
          </div>

          {/* Results summary bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span className="spec-mono font-semibold text-foreground">
                {t("catalog.resultsCount", { count: filteredRows.length })}
              </span>
              {selectedIds.length >= MAX_COMPARE && <Badge variant="caution">{t("compare.maxReached")}</Badge>}
            </div>

            {hasActiveFilters && (
              <Button variant="ghost" size="xs" onClick={clearAllFilters}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {t("catalog.clearFilters")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results Grid or Empty State */}
      {filteredRows.length === 0 ? (
        <Card variant="panel">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-base font-semibold text-foreground">{ui.noMatchesTitle}</p>
            <p className="max-w-md text-sm text-muted-foreground">{ui.noMatchesHint}</p>
            <Button variant="brand" size="md" onClick={clearAllFilters}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t("catalog.clearFilters")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRows.map((row) => {
            const { nas } = row;
            const isSelected = selectedIds.includes(nas.id);
            const compareFull = !isSelected && selectedIds.length >= MAX_COMPARE;
            const priceStr = formatCatalogPrice(nas, currency, locale);
            const detailHref = localeHref(locale, `/nas/${nas.id}/`);

            return (
              <Card
                key={nas.id}
                variant="interactive"
                className={cn("group flex flex-col", isSelected && "border-brand ring-1 ring-brand/40")}
              >
                <CardHeader className="pb-3">
                  <Link href={detailHref} className="block overflow-hidden rounded-[var(--radius-card)]">
                    <div className="transition-transform duration-150 group-hover:scale-[1.03]">
                      <NasChassisPlaceholder
                        bays35Sata={nas.bays_35_sata}
                        bays25Dedicated={nas.bays_25_dedicated}
                        m2SlotCount={row.m2Count}
                        formFactor={nas.form_factor}
                        modelName={nas.model_name}
                        brandName={row.brandName}
                        size="sm"
                      />
                    </div>
                  </Link>

                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Badge variant="neutral">{row.brandName}</Badge>
                      <Badge variant="outline" className="spec-mono">
                        {formatBaysBadge(nas, locale)}
                      </Badge>
                    </div>
                    {priceStr !== null && (
                      <span className="spec-mono shrink-0 font-semibold text-foreground">{priceStr}</span>
                    )}
                  </div>

                  <CardTitle className="mt-1 line-clamp-2">
                    <Link href={detailHref} className="hover:text-brand hover:underline">
                      {nas.full_name}
                    </Link>
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-3 pt-0 pb-4">
                  {/* Pitfall traffic-light badges */}
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge
                      status={row.transcodeStatus}
                      striped={row.transcodeStatus === "danger"}
                      label={row.hasIgpu ? `4K (${String(row.est4kStreams)}×)` : "No iGPU"}
                    />
                    <StatusBadge
                      status={row.lockOverallStatus}
                      striped={row.lockOverallStatus === "danger"}
                      label={
                        row.isCompletelyOpen
                          ? t("status.open")
                          : nas.drive_lock_min_os_ver !== null
                            ? nas.drive_lock_min_os_ver
                            : t("status.conditional")
                      }
                    />
                    {row.m2HasWarning && <StatusBadge status="caution" label={ui.asymmetricBadge} />}
                  </div>

                  {/* Engineering spec grid */}
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-[var(--radius-md)] border border-border bg-background p-2.5 text-xs">
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">{t("catalog.colCpu")}</dt>
                      <dd className="truncate font-medium text-foreground" title={row.cpuName}>
                        {row.cpuName}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">{t("catalog.colLan")}</dt>
                      <dd className="spec-mono truncate font-medium text-foreground">
                        {nas.max_native_lan_gbps}GbE
                        {nas.pcie_expansion_slot !== "none" ? " + PCIe" : ""}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">{t("catalog.colRam")}</dt>
                      <dd className="spec-mono truncate font-medium text-foreground">
                        {nas.ram_official_max_gb}
                        {nas.ram_community_max_gb !== null ? `/${String(nas.ram_community_max_gb)}` : ""} GB
                        {" · "}
                        {nas.ram_slots_total}s
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">{t("catalog.colPower")}</dt>
                      <dd className="spec-mono truncate font-medium text-foreground">
                        {nas.power_idle_w !== null ? `${nas.power_idle_w.toFixed(1)}W` : "—"}
                        {nas.noise_idle_dba !== null ? ` · ${nas.noise_idle_dba.toFixed(0)}dBA` : ""}
                      </dd>
                    </div>
                  </dl>
                </CardContent>

                <CardFooter className="gap-2 pt-3 pb-3">
                  <Button
                    variant={isSelected ? "brand" : "outline"}
                    size="xs"
                    disabled={compareFull}
                    title={compareFull ? t("compare.maxReached") : undefined}
                    onClick={() => toggleCompare(nas.id)}
                    className="flex-1"
                  >
                    {isSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("catalog.addedToCompare")}
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("catalog.addToCompare")}
                      </>
                    )}
                  </Button>

                  <Link
                    href={detailHref}
                    className={cn(buttonVariants({ variant: "secondary", size: "xs" }), "flex-1")}
                  >
                    <span>{ui.viewSpecs}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Sticky Compare Selection Bar */}
      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label={t("nav.compare")}
          className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] border border-brand/50 bg-card px-4 py-3 shadow-[var(--shadow-float)]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand" className="spec-mono">
              {interpolateTemplate(ui.compareTrayCount, { count: selectedIds.length })}
            </Badge>
            {selectedIds.map((id) => {
              const model = nasModels.find((n) => n.id === id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleCompare(id)}
                  className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground hover:border-danger-accent"
                >
                  <span className="max-w-[160px] truncate">{model?.model_name ?? id}</span>
                  <X className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="xs" onClick={() => setSelectedIds([])}>
              {ui.clearSelection}
            </Button>
            <Link href={compareHref} className={buttonVariants({ variant: "brand", size: "sm" })}>
              <span>{ui.openCompare}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
