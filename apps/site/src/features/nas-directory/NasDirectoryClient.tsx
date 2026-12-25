"use client";

import type { Locale, NasModel } from "@homenas/catalog";
import { resolveRegionalPrice } from "@homenas/nas-core";
import {
  Check,
  Database,
  Film,
  HardDrive,
  LayoutGrid,
  List,
  Network,
  Plus,
  RotateCcw,
  Search,
  Server,
  SlidersHorizontal,
  Unlock,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  formatBaysBadge,
  formatCatalogPrice,
  formatRamType,
  getCatalogUiCopy,
} from "@/components/catalog/format-helpers";
import { NasProductCard } from "@/components/catalog/NasProductCard";
import { ProductTile } from "@/components/catalog/ProductTile";
import { Select } from "@/components/ui";
import { brandById, cpuProfileById, getNasModelById, nasModels } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { usePreferences } from "@/lib/preferences-context";
import {
  EMPTY_NAS_MODAL_FILTERS,
  NasFilterModal,
  countActiveModalFilters,
  matchesModalFilters,
  type FilterableNasRow,
  type LanFilter,
  type NasFilterModalState,
  type TranscodeFilter,
} from "./NasFilterModal";

export interface NasDirectoryClientProps {
  readonly locale: Locale;
}

type CategoryTabId = "all" | "2bay" | "4bay" | "6plus" | "all_flash" | "quicksync" | "10gbe" | "no_lock";
type SortOption = "default" | "price_asc" | "power_asc" | "bays_desc";
type ViewMode = "grid" | "table";

const MAX_COMPARE = 4;

interface EnrichedNasRow extends FilterableNasRow {
  readonly searchHaystack: string;
}

interface DirectoryCategoryCopy {
  readonly all: string;
  readonly bay2: string;
  readonly bay4: string;
  readonly bay6Plus: string;
  readonly allFlash: string;
  readonly quicksync: string;
  readonly lan10g: string;
  readonly noLock: string;
  readonly filtersBtn: string;
  readonly gridView: string;
  readonly tableView: string;
  readonly noIgpu: string;
}

const CATEGORY_COPY: Readonly<Record<Locale, DirectoryCategoryCopy>> = {
  en: {
    all: "All",
    bay2: "2-Bay",
    bay4: "4-Bay",
    bay6Plus: "6+ Bay",
    allFlash: "All-Flash",
    quicksync: "4K QuickSync",
    lan10g: "10GbE",
    noLock: "No Drive Lock",
    filtersBtn: "Filters",
    gridView: "Card view",
    tableView: "Table view",
    noIgpu: "No iGPU",
  },
  de: {
    all: "Alle",
    bay2: "2-Bay",
    bay4: "4-Bay",
    bay6Plus: "6+ Bay",
    allFlash: "All-Flash",
    quicksync: "4K QuickSync",
    lan10g: "10GbE",
    noLock: "Keine Sperre",
    filtersBtn: "Filter",
    gridView: "Kartenansicht",
    tableView: "Tabellenansicht",
    noIgpu: "Keine iGPU",
  },
  ja: {
    all: "すべて",
    bay2: "2ベイ",
    bay4: "4ベイ",
    bay6Plus: "6ベイ+",
    allFlash: "オールフラッシュ",
    quicksync: "4K QuickSync",
    lan10g: "10GbE",
    noLock: "制限なし",
    filtersBtn: "フィルター",
    gridView: "カード表示",
    tableView: "テーブル表示",
    noIgpu: "iGPUなし",
  },
  fr: {
    all: "Tous",
    bay2: "2 baies",
    bay4: "4 baies",
    bay6Plus: "6+ baies",
    allFlash: "Tout-Flash",
    quicksync: "4K QuickSync",
    lan10g: "10GbE",
    noLock: "Sans verrou",
    filtersBtn: "Filtres",
    gridView: "Vue cartes",
    tableView: "Vue tableau",
    noIgpu: "Sans iGPU",
  },
  es: {
    all: "Todos",
    bay2: "2 bahías",
    bay4: "4 bahías",
    bay6Plus: "6+ bahías",
    allFlash: "All-Flash",
    quicksync: "4K QuickSync",
    lan10g: "10GbE",
    noLock: "Sin bloqueo",
    filtersBtn: "Filtros",
    gridView: "Vista tarjetas",
    tableView: "Vista tabla",
    noIgpu: "Sin iGPU",
  },
  zh: {
    all: "全部",
    bay2: "2 盘位",
    bay4: "4 盘位",
    bay6Plus: "6 盘位+",
    allFlash: "全闪 NVMe",
    quicksync: "4K 核显硬解",
    lan10g: "10GbE 万兆",
    noLock: "无盘锁",
    filtersBtn: "筛选",
    gridView: "卡片视图",
    tableView: "表格视图",
    noIgpu: "无核显",
  },
};

function parseInitialCategory(params: URLSearchParams): CategoryTabId {
  const bays = params.get("bays");
  if (bays === "2") return "2bay";
  if (bays === "4") return "4bay";
  if (bays === "6" || bays === "6plus" || bays === "8plus") return "6plus";
  if (bays === "all_flash" || bays === "0") return "all_flash";

  const transcode = params.get("transcode");
  if (transcode === "igpu" || transcode === "4k") return "quicksync";

  if (params.get("lan") === "10") return "10gbe";
  if (params.get("noLock") === "1" || params.get("nolock") === "1") return "no_lock";

  return "all";
}

function parseInitialModalFilters(params: URLSearchParams): NasFilterModalState {
  const brandParam = params.get("brand");
  const brandIds = brandParam && brandParam !== "all" ? [brandParam] : [];

  const lanRaw = params.get("lan");
  const minLan: LanFilter = lanRaw === "1" || lanRaw === "2.5" ? lanRaw : "all";

  const tcRaw = params.get("transcode");
  const transcode: TranscodeFilter = tcRaw === "av1" ? "av1" : "any";

  const eccOnly = params.get("ecc") === "1";

  return {
    ...EMPTY_NAS_MODAL_FILTERS,
    brandIds,
    minLan,
    transcode,
    eccOnly,
  };
}

function matchesCategory(row: EnrichedNasRow, cat: CategoryTabId): boolean {
  const { nas } = row;
  switch (cat) {
    case "all":
      return true;
    case "2bay":
      return row.totalBays === 2;
    case "4bay":
      return row.totalBays === 4;
    case "6plus":
      return row.totalBays >= 6;
    case "all_flash":
      return nas.form_factor === "all_flash" || row.totalBays === 0;
    case "quicksync":
      return row.hasIgpu && row.est4kStreams >= 1;
    case "10gbe":
      return nas.max_native_lan_gbps >= 10 || nas.pcie_expansion_slot !== "none";
    case "no_lock":
      return row.isCompletelyOpen;
  }
}

function resolveSubtleBadge(row: EnrichedNasRow): string | null {
  if (row.nas.form_factor === "all_flash" || row.totalBays === 0) {
    return "All-Flash";
  }
  if (row.nas.max_native_lan_gbps >= 10) {
    return "10GbE";
  }
  return null;
}

export function NasDirectoryClient({ locale }: NasDirectoryClientProps) {
  const searchParams = useSearchParams();
  const { currency } = usePreferences();
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);
  const catCopy = CATEGORY_COPY[locale];

  const [category, setCategory] = useState<CategoryTabId>(() => parseInitialCategory(searchParams));
  const [query, setQuery] = useState<string>(() => searchParams.get("q") ?? "");
  const [modalFilters, setModalFilters] = useState<NasFilterModalState>(() => parseInitialModalFilters(searchParams));
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [viewMode, setViewMode] = useState<ViewMode>(() => (searchParams.get("view") === "table" ? "table" : "grid"));
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);

  const categoryTabs: readonly { readonly id: CategoryTabId; readonly label: string; readonly icon: LucideIcon }[] = [
    { id: "all", label: catCopy.all, icon: LayoutGrid },
    { id: "2bay", label: catCopy.bay2, icon: HardDrive },
    { id: "4bay", label: catCopy.bay4, icon: Server },
    { id: "6plus", label: catCopy.bay6Plus, icon: Database },
    { id: "all_flash", label: catCopy.allFlash, icon: Zap },
    { id: "quicksync", label: catCopy.quicksync, icon: Film },
    { id: "10gbe", label: catCopy.lan10g, icon: Network },
    { id: "no_lock", label: catCopy.noLock, icon: Unlock },
  ];

  const enrichedRows = useMemo<readonly EnrichedNasRow[]>(() => {
    return nasModels.map((nas) => {
      const brand = brandById.get(nas.brand_id);
      const cpu = cpuProfileById.get(nas.cpu_id);
      const isCompletelyOpen =
        nas.sata_drive_lock_policy === "open" &&
        (nas.m2_drive_lock_policy === "open" || nas.m2_drive_lock_policy === "not_applicable");

      const brandName = brand?.name ?? nas.brand_id;
      const cpuName = cpu?.name ?? nas.cpu_id;

      return {
        nas,
        brandName,
        cpuName,
        totalBays: nas.bays_35_sata + nas.bays_25_dedicated,
        hasIgpu: cpu?.has_igpu ?? false,
        est4kStreams: cpu?.est_4k_streams ?? 0,
        av1Decode: cpu?.codec_av1_decode ?? false,
        isCompletelyOpen,
        searchHaystack: [nas.full_name, nas.model_name, nas.id, brandName, cpuName, nas.os_name]
          .join(" ")
          .toLowerCase(),
      };
    });
  }, []);

  // Scope rows for the filter modal = rows matching current category + text query
  const scopeRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedRows.filter((row) => {
      if (!matchesCategory(row, category)) {
        return false;
      }
      if (q.length > 0 && !row.searchHaystack.includes(q)) {
        return false;
      }
      return true;
    });
  }, [enrichedRows, category, query]);

  const filteredRows = useMemo(() => {
    const matched = scopeRows.filter((row) => matchesModalFilters(row, modalFilters, currency));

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
        return b.totalBays - a.totalBays || b.nas.release_year - a.nas.release_year;
      }
      // Default: real photos + current models first, then newest release year, then name
      const aCur = a.nas.status === "current" ? 0 : 1;
      const bCur = b.nas.status === "current" ? 0 : 1;
      if (aCur !== bCur) {
        return aCur - bCur;
      }
      const aImg = getNasImage(a.nas.id) !== null ? 0 : 1;
      const bImg = getNasImage(b.nas.id) !== null ? 0 : 1;
      if (aImg !== bImg) {
        return aImg - bImg;
      }
      if (b.nas.release_year !== a.nas.release_year) {
        return b.nas.release_year - a.nas.release_year;
      }
      return a.nas.full_name.localeCompare(b.nas.full_name);
    });
  }, [scopeRows, modalFilters, currency, sortBy]);

  const modalFilterCount = countActiveModalFilters(modalFilters);
  const hasAnyFilter = category !== "all" || query.trim().length > 0 || modalFilterCount > 0;

  function clearEverything(): void {
    setCategory("all");
    setQuery("");
    setModalFilters(EMPTY_NAS_MODAL_FILTERS);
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

  const selectedModels = selectedIds.map((id) => getNasModelById(id)).filter((m): m is NasModel => m !== undefined);

  const compareHref = localeHref(locale, `/compare/?models=${encodeURIComponent(selectedIds.join(","))}`);

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Sticky Minimal Horizontal Icon Category Bar + Right Fixed Outlined Filters Button */}
      <div className="sticky top-[72px] z-30 -mx-5 border-b border-border bg-background/95 px-5 backdrop-blur-xs md:top-20 md:-mx-6 md:px-6">
        <div className="flex items-center gap-4 md:gap-8">
          <nav
            aria-label={t("catalog.nasTitle")}
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-6 overflow-x-auto md:gap-8"
          >
            {categoryTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setCategory(tab.id)}
                  className={cn(
                    "group relative flex shrink-0 flex-col items-center gap-1.5 pt-3 pb-2.5 transition-colors",
                    isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
                  <span className={cn("text-xs whitespace-nowrap", isActive ? "font-semibold" : "font-medium")}>
                    {tab.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 bottom-0 h-0.5 rounded-full transition-colors",
                      isActive ? "bg-foreground" : "bg-transparent group-hover:bg-input",
                    )}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right Fixed Outlined Filters Button */}
          <button
            type="button"
            onClick={() => setFilterModalOpen(true)}
            className="relative flex h-11 shrink-0 items-center gap-2 rounded-xl border border-input bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground"
          >
            <SlidersHorizontal className="size-4" strokeWidth={2} aria-hidden="true" />
            <span className="hidden sm:inline">{catCopy.filtersBtn}</span>
            {modalFilterCount > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-foreground text-[10px] font-bold text-background tabular-nums">
                {modalFilterCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {/* Toolbar: Result Count + Search + Sort + Card/Table Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-sm font-semibold text-foreground tabular-nums">
            {t("catalog.resultsCount", { count: filteredRows.length })}
          </span>
          {hasAnyFilter ? (
            <button
              type="button"
              onClick={clearEverything}
              className="inline-flex items-center gap-1 rounded-full border border-input bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>{t("catalog.clearFilters")}</span>
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Compact Inline Search */}
          <div className="relative flex-1 sm:w-52 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("catalog.filterSearch")}
              aria-label={t("catalog.filterSearch")}
              className="h-9 w-full rounded-full border border-input bg-card pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
            />
          </div>

          {/* Sort Dropdown */}
          <div className="w-44">
            <Select
              aria-label={t("catalog.sortLabel")}
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              className="h-9 rounded-full text-xs"
            >
              <option value="default">{t("catalog.sortDefault")}</option>
              <option value="price_asc">{t("catalog.sortPriceAsc")}</option>
              <option value="power_asc">{t("catalog.sortPowerAsc")}</option>
              <option value="bays_desc">{t("catalog.sortBaysDesc")}</option>
            </Select>
          </div>

          {/* Card / Table Dual-View Switcher */}
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex h-9 items-center rounded-full border border-input bg-card p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === "grid"}
              aria-label={catCopy.gridView}
              title={catCopy.gridView}
              onClick={() => setViewMode("grid")}
              className={cn(
                "grid size-8 place-items-center rounded-full transition-colors",
                viewMode === "grid" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              aria-label={catCopy.tableView}
              title={catCopy.tableView}
              onClick={() => setViewMode("table")}
              className={cn(
                "grid size-8 place-items-center rounded-full transition-colors",
                viewMode === "table" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Area: Empty / Card Grid / Table View */}
      {filteredRows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-14 text-center">
          <p className="text-base font-semibold text-foreground">{ui.noMatchesTitle}</p>
          <p className="max-w-md text-sm text-muted-foreground">{ui.noMatchesHint}</p>
          <button
            type="button"
            onClick={clearEverything}
            className="mt-1 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>{t("catalog.clearFilters")}</span>
          </button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredRows.map((row, idx) => (
            <NasProductCard
              key={row.nas.id}
              nas={row.nas}
              locale={locale}
              badge={resolveSubtleBadge(row)}
              priority={idx < 5}
              isCompared={selectedIds.includes(row.nas.id)}
              compareDisabled={selectedIds.length >= MAX_COMPARE}
              onToggleCompare={toggleCompare}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                <th scope="col" className="py-3 pr-3 pl-4 font-medium">
                  {t("catalog.colModel")}
                </th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">
                  {t("catalog.colBays")}
                </th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">
                  {t("catalog.colCpu")}
                </th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">
                  {t("catalog.colRam")}
                </th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">
                  {t("catalog.colLan")}
                </th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">
                  4K
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("detail.specIdleW")}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                  {t("catalog.colPrice")}
                </th>
                <th scope="col" className="w-14 px-3 py-3">
                  <span className="sr-only">{t("nav.compare")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => {
                const { nas } = row;
                const isSelected = selectedIds.includes(nas.id);
                const compareDisabled = !isSelected && selectedIds.length >= MAX_COMPARE;
                const priceStr = formatCatalogPrice(nas, currency, locale);
                const maxRam = nas.ram_community_max_gb ?? nas.ram_official_max_gb;
                const detailHref = localeHref(locale, `/nas/${nas.id}/`);

                return (
                  <tr
                    key={nas.id}
                    className="h-[70px] border-b border-border transition-colors last:border-b-0 hover:bg-muted/40"
                  >
                    <td className="py-2.5 pr-3 pl-4">
                      <div className="flex min-w-52 items-center gap-3">
                        <ProductTile
                          image={getNasImage(nas.id)}
                          fit="contain"
                          alt=""
                          sizes="48px"
                          fallbackKind="nas"
                          className="size-12 shrink-0 rounded-lg border border-border"
                        />
                        <div className="min-w-0">
                          <Link
                            href={detailHref}
                            className="block truncate font-medium text-foreground hover:underline"
                          >
                            {nas.model_name}
                          </Link>
                          <p className="truncate text-xs text-muted-foreground">{row.brandName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-foreground">
                      {formatBaysBadge(nas, locale)}
                    </td>
                    <td className="max-w-[200px] truncate px-3 py-2.5 text-muted-foreground" title={row.cpuName}>
                      {row.cpuName}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-foreground">
                      {nas.ram_stock_gb}→{maxRam} GB{" "}
                      <span className="text-muted-foreground">{formatRamType(nas.ram_type)}</span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-foreground">
                      {nas.max_native_lan_gbps}GbE
                      {nas.pcie_expansion_slot !== "none" ? (
                        <span className="text-muted-foreground"> + PCIe</span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-foreground">
                      {row.hasIgpu ? (
                        <span>{row.est4kStreams}× 4K</span>
                      ) : (
                        <span className="text-muted-foreground">{catCopy.noIgpu}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-foreground">
                      {nas.power_idle_w !== null ? `${nas.power_idle_w.toFixed(1)} W` : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums text-foreground">
                      {priceStr ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={compareDisabled}
                        aria-pressed={isSelected}
                        aria-label={isSelected ? `Remove ${nas.full_name}` : `Compare ${nas.full_name}`}
                        onClick={() => toggleCompare(nas.id)}
                        className={cn(
                          "inline-grid size-8 place-items-center rounded-full border transition-colors",
                          isSelected
                            ? "border-foreground bg-foreground text-background"
                            : "border-input bg-card text-foreground hover:border-foreground disabled:cursor-not-allowed disabled:opacity-40",
                        )}
                      >
                        {isSelected ? (
                          <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />
                        ) : (
                          <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Centered 16px Rounded Filter Modal */}
      <NasFilterModal
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        locale={locale}
        currency={currency}
        scopeRows={scopeRows}
        allRows={enrichedRows}
        filters={modalFilters}
        onApply={setModalFilters}
      />

      {/* Sticky Floating Compare Pill Bar (1-4 models selected) */}
      {selectedModels.length > 0 ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 md:bottom-6">
          <div
            role="region"
            aria-label={t("nav.compare")}
            className="pointer-events-auto flex items-center gap-3 rounded-full border border-border bg-card p-2 shadow-[var(--shadow-float)]"
          >
            <ul className="flex -space-x-2">
              {selectedModels.map((nas) => (
                <li key={nas.id}>
                  <button
                    type="button"
                    onClick={() => toggleCompare(nas.id)}
                    aria-label={`${t("compare.removeModel")} ${nas.full_name}`}
                    className="group/thumb relative grid size-10 place-items-center overflow-hidden rounded-full border-2 border-card bg-tile"
                  >
                    <ProductTile
                      image={getNasImage(nas.id)}
                      fit="contain"
                      alt=""
                      sizes="40px"
                      fallbackKind="nas"
                      className="size-full"
                    />
                    <span className="absolute inset-0 hidden place-items-center bg-foreground/75 text-background group-hover/thumb:grid">
                      <X className="size-4" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <span className="hidden text-sm font-medium text-foreground tabular-nums sm:inline">
              {selectedModels.length}/{MAX_COMPARE}
            </span>

            {selectedModels.length >= 2 ? (
              <Link
                href={compareHref}
                className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                {t("nav.compare")}
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="inline-flex h-10 items-center rounded-full bg-muted px-5 text-sm font-semibold text-muted-foreground"
              >
                {t("nav.compare")}
              </span>
            )}

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              aria-label={t("compare.clearAll")}
              className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
