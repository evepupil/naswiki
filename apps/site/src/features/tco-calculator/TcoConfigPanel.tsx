"use client";

import {
  ELECTRICITY_PRESETS,
  FILESYSTEM_TYPES,
  RAID_MODES,
  convertCurrency,
  type CurrencyCode,
  type FilesystemType,
  type MarketRegion,
  type NasModel,
  type RaidMode,
  type RefHdd,
  type RefUpsTier,
} from "@homenas/catalog";
import {
  clampRamQuantityToSlots,
  filterCompatibleRamModules,
  getMemoryUpgradeConstraints,
  type TcoPlanResult,
  type TcoScenarioShareState,
  type TcoShareState,
} from "@homenas/nas-core";
import { AlertTriangle, Copy, Info, RotateCcw, Server, Zap } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { formatFilesystem } from "@/components/catalog/format-helpers";
import { ProductTile } from "@/components/catalog/ProductTile";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Slider,
  StatusBadge,
  Switch,
} from "@/components/ui";
import { brands, nasModels, refHdds, refRamModules, refUpsTiers } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { tWithFallback, type LocalizedFallbackMap } from "../shared/t-fallback";
import { checkBaysExceeded, getCurrencySymbol } from "./tco-summary";
import { REGION_ELECTRICITY_PILLS, rebalanceDutyCycle } from "./tco-workbench-helpers";

export interface TcoConfigPanelProps {
  readonly locale: Locale;
  readonly state: TcoShareState;
  readonly activeCurrency: CurrencyCode;
  readonly planA: TcoPlanResult;
  readonly planB: TcoPlanResult;
  readonly nasA: NasModel;
  readonly nasB: NasModel;
  readonly hddA: RefHdd;
  readonly hddB: RefHdd;
  readonly activeTab: "A" | "B";
  readonly peakHoursPerDay: number;
  readonly extraUpsGearW: number;
  readonly onActiveTabChange: (tab: "A" | "B") => void;
  readonly onUpdateScenario: (slot: "A" | "B", updater: (prev: TcoScenarioShareState) => TcoScenarioShareState) => void;
  readonly onSyncDrivesAndUps: (fromSlot: "A" | "B") => void;
  readonly onSelectRegion: (region: MarketRegion) => void;
  readonly onUpdateState: (updater: (prev: TcoShareState) => TcoShareState) => void;
  readonly onPeakHoursChange: (hours: number) => void;
  readonly onExtraUpsGearWChange: (watts: number) => void;
  readonly onReset: () => void;
}

const RAID_LABELS: Readonly<Record<RaidMode, string>> = {
  raid1: "RAID 1",
  raid5: "RAID 5",
  raid6: "RAID 6",
  raid10: "RAID 10",
  shr1: "SHR-1",
  shr2: "SHR-2",
  zfs_raidz1: "RAIDZ1",
  zfs_raidz2: "RAIDZ2",
};

const QTY_FALLBACKS: LocalizedFallbackMap = {
  en: "Qty",
  de: "Anz.",
  ja: "本数",
  fr: "Qté",
  es: "Cant.",
  zh: "数量",
};

const NVME_PRICE_UNIT_FALLBACKS: LocalizedFallbackMap = {
  en: "NVMe SSD ({currency}/ea)",
  de: "NVMe SSD ({currency}/Stk.)",
  ja: "NVMe 単価 ({currency}/本)",
  fr: "SSD NVMe ({currency}/u.)",
  es: "SSD NVMe ({currency}/ud.)",
  zh: "NVMe 单价 ({currency}/块)",
};

const RAM_MAXED_FALLBACKS: LocalizedFallbackMap = {
  en: "Ships maxed out in its slot(s); no extra RAM module needed.",
  de: "Ab Werk voll bestückt — kein zusätzliches RAM-Modul nötig.",
  ja: "標準メモリでスロット上限に達しているため増設不要です。",
  fr: "Mémoire déjà au maximum d'usine ; aucun module supplémentaire requis.",
  es: "Viene al máximo de fábrica en su ranura; no requiere módulo extra.",
  zh: "出厂内存已占满全部插槽并达上限，无需额外购买内存条。",
};

const BAYS_EXCEEDED_FALLBACKS: LocalizedFallbackMap = {
  en: "Selected {selected} drives exceeds {max} built-in bays — an expansion unit is required.",
  de: "{selected} Laufwerke überschreiten die {max} internen Bays — Erweiterungseinheit nötig.",
  ja: "選択した {selected} 本は内蔵 {max} ベイを超過しています（拡張ユニットが必要）。",
  fr: "{selected} disques dépassent les {max} baies internes — unité d'extension requise.",
  es: "{selected} discos superan las {max} bahías internas — requiere unidad de expansión.",
  zh: "已选 {selected} 块硬盘，超出机身内置 {max} 盘位，需额外搭配扩展柜。",
};

interface ConfigLocalCopy {
  readonly cmrGroup: string;
  readonly smrGroup: string;
  readonly solderedFixed: string;
  readonly stockRam: string;
  readonly nvmeCountLabel: string;
  readonly syncBtnPrefix: string;
  readonly avgDrawPrefix: string;
  readonly spinupPeakPrefix: string;
  readonly allFlashTag: string;
}

const CONFIG_COPY: Readonly<Record<Locale, ConfigLocalCopy>> = {
  en: {
    cmrGroup: "CMR · RAID-Safe",
    smrGroup: "SMR · Multi-Bay RAID Warning",
    solderedFixed: "Soldered RAM (fixed)",
    stockRam: "Stock ({gb} GB)",
    nvmeCountLabel: "NVMe SSDs",
    syncBtnPrefix: "Sync HDD / RAID / UPS →",
    avgDrawPrefix: "Avg draw",
    spinupPeakPrefix: "Spinup peak",
    allFlashTag: "All-Flash",
  },
  de: {
    cmrGroup: "CMR · RAID-sicher",
    smrGroup: "SMR · RAID-Warnung",
    solderedFixed: "Verlöteter RAM (fest)",
    stockRam: "Serie ({gb} GB)",
    nvmeCountLabel: "NVMe-SSDs",
    syncBtnPrefix: "HDD / RAID / USV übernehmen →",
    avgDrawPrefix: "Ø Verbrauch",
    spinupPeakPrefix: "Anlaufspitze",
    allFlashTag: "All-Flash",
  },
  ja: {
    cmrGroup: "CMR · RAID 安全",
    smrGroup: "SMR · RAID 注意（非推奨）",
    solderedFixed: "オンボード固定メモリ",
    stockRam: "標準構成 ({gb} GB)",
    nvmeCountLabel: "NVMe SSD 本数",
    syncBtnPrefix: "HDD・RAID・UPS を同期 →",
    avgDrawPrefix: "平均消費電力",
    spinupPeakPrefix: "起動ピーク",
    allFlashTag: "オールフラッシュ",
  },
  fr: {
    cmrGroup: "CMR · Sûr pour RAID",
    smrGroup: "SMR · Alerte RAID multi-baies",
    solderedFixed: "RAM soudée (fixe)",
    stockRam: "Origine ({gb} Go)",
    nvmeCountLabel: "SSD NVMe",
    syncBtnPrefix: "Copier HDD / RAID / Onduleur →",
    avgDrawPrefix: "Conso moy.",
    spinupPeakPrefix: "Pic démarrage",
    allFlashTag: "Tout-Flash",
  },
  es: {
    cmrGroup: "CMR · Seguro para RAID",
    smrGroup: "SMR · Alerta RAID multibahía",
    solderedFixed: "RAM soldada (fija)",
    stockRam: "De serie ({gb} GB)",
    nvmeCountLabel: "SSD NVMe",
    syncBtnPrefix: "Sincronizar HDD / RAID / SAI →",
    avgDrawPrefix: "Consumo medio",
    spinupPeakPrefix: "Pico arranque",
    allFlashTag: "All-Flash",
  },
  zh: {
    cmrGroup: "CMR 垂直盘 · RAID 安全",
    smrGroup: "SMR 叠瓦盘 · 多盘 RAID 高危",
    solderedFixed: "板载焊死内存（不可扩展）",
    stockRam: "原配内存（{gb} GB）",
    nvmeCountLabel: "NVMe 固态盘数",
    syncBtnPrefix: "同步硬盘 / 阵列 / UPS 到",
    avgDrawPrefix: "平均功耗",
    spinupPeakPrefix: "启动峰值",
    allFlashTag: "全闪 NVMe",
  },
};

function formatCompactHddOption(hdd: RefHdd, isSmr: boolean): string {
  const shortSeries = hdd.series
    .replace(/\s*\(Non-Plus\)/i, "")
    .replace(/\s*\(8TB\+ CMR\)/i, "")
    .replace(/\s*Series HDD$/i, "");
  const namePrefix = shortSeries.startsWith("WD ") ? shortSeries : `${hdd.brand} ${shortSeries}`;
  if (isSmr) {
    return `[SMR] ${namePrefix} ${String(hdd.capacity_tb)}TB (${hdd.model_code})`;
  }
  return `${namePrefix} ${String(hdd.capacity_tb)}TB (${hdd.model_code}) · CMR`;
}

function formatCompactUpsOption(ups: RefUpsTier): string {
  const shortModel = ups.representative_model
    .replace(/^APC Back-UPS Pro\s+/i, "APC Pro ")
    .replace(/^APC Back-UPS\s+/i, "APC ");
  return `${String(ups.va_rating)}VA · ${shortModel}`;
}

function defaultNvmeUnitPrice(currency: CurrencyCode): number {
  if (currency === "JPY") {
    return Math.round(convertCurrency(75, "USD", "JPY") / 500) * 500;
  }
  return Math.round(convertCurrency(75, "USD", currency) / 5) * 5;
}

export function TcoConfigPanel({
  locale,
  state,
  activeCurrency,
  planA,
  planB,
  nasA,
  nasB,
  hddA,
  hddB,
  activeTab,
  peakHoursPerDay,
  extraUpsGearW,
  onActiveTabChange,
  onUpdateScenario,
  onSyncDrivesAndUps,
  onSelectRegion,
  onUpdateState,
  onPeakHoursChange,
  onExtraUpsGearWChange,
  onReset,
}: TcoConfigPanelProps) {
  const t = createTranslator(locale);
  const localCopy = CONFIG_COPY[locale];

  const groupedNasByBrand = useMemo(() => {
    const map = new Map<string, { readonly brandName: string; readonly models: NasModel[] }>();
    const brandNames = new Map(brands.map((b) => [b.id, b.name]));
    for (const model of nasModels) {
      const bName = brandNames.get(model.brand_id) ?? model.brand_id;
      const existing = map.get(model.brand_id);
      if (existing !== undefined) {
        existing.models.push(model);
      } else {
        map.set(model.brand_id, { brandName: bName, models: [model] });
      }
    }
    const groups = [...map.values()].sort((a, b) => a.brandName.localeCompare(b.brandName));
    for (const g of groups) {
      g.models.sort((a, b) => a.full_name.localeCompare(b.full_name));
    }
    return groups;
  }, []);

  const { cmrHdds, smrHdds } = useMemo(() => {
    const cmr = refHdds
      .filter((h) => h.recording_tech === "CMR" && h.raid_safe)
      .slice()
      .sort((a, b) => a.capacity_tb - b.capacity_tb || a.brand.localeCompare(b.brand));
    const smr = refHdds
      .filter((h) => h.recording_tech === "SMR" || !h.raid_safe)
      .slice()
      .sort((a, b) => a.capacity_tb - b.capacity_tb || a.brand.localeCompare(b.brand));
    return { cmrHdds: cmr, smrHdds: smr };
  }, []);

  const activeScenario = activeTab === "A" ? state.scenarioA : state.scenarioB;
  const activeNas = activeTab === "A" ? nasA : nasB;
  const activeHdd = activeTab === "A" ? hddA : hddB;
  const activePlan = activeTab === "A" ? planA : planB;

  const ramConstraints = useMemo(() => getMemoryUpgradeConstraints(activeNas), [activeNas]);
  const compatibleRam = useMemo(
    () => filterCompatibleRamModules(activeNas, refRamModules, { forUpgradeRecommendation: true }),
    [activeNas],
  );
  const ramQtyOptions = useMemo(() => {
    const maxSlots = ramConstraints.isStockMaxedOut ? 0 : Math.min(4, ramConstraints.slotsTotal);
    return Array.from({ length: maxSlots + 1 }, (_, i) => i);
  }, [ramConstraints]);

  const baysCheck = useMemo(
    () => checkBaysExceeded(activeNas, activeScenario.driveCount),
    [activeNas, activeScenario.driveCount],
  );

  const maxDriveBays = Math.max(4, activeNas.bays_35_sata + activeNas.bays_25_dedicated, 12);
  const electricityPreset = ELECTRICITY_PRESETS[state.region];
  const currencySymbol = getCurrencySymbol(activeCurrency);
  const nvmeMaxPrice = activeCurrency === "JPY" ? 150000 : 1500;
  const nvmeStep = activeCurrency === "JPY" ? 500 : 5;

  const qtyLabel = tWithFallback(t, locale, "tco.qtyLabel", QTY_FALLBACKS);
  const nvmeUnitLabel = tWithFallback(t, locale, "tco.nvmePricePerUnit", NVME_PRICE_UNIT_FALLBACKS, {
    currency: currencySymbol,
  });

  const handleNasChange = (nextNasId: string): void => {
    const nextNas = nasModels.find((n) => n.id === nextNasId);
    onUpdateScenario(activeTab, (prev) => {
      if (nextNas === undefined) {
        return { ...prev, nasId: nextNasId };
      }
      const nextBays = nextNas.bays_35_sata > 0 ? nextNas.bays_35_sata : Math.max(2, nextNas.bays_25_dedicated);
      const nextCount = Math.min(prev.driveCount, Math.max(1, nextBays));
      const nextRaid: RaidMode =
        nextNas.brand_id === "synology"
          ? prev.raidMode === "raid5"
            ? "shr1"
            : prev.raidMode
          : prev.raidMode === "shr1"
            ? "raid5"
            : prev.raidMode === "shr2"
              ? "raid6"
              : prev.raidMode;
      const nextRamConstraints = getMemoryUpgradeConstraints(nextNas);
      const ramList = filterCompatibleRamModules(nextNas, refRamModules, { forUpgradeRecommendation: true });
      const keepRam =
        !nextRamConstraints.isStockMaxedOut && prev.ramId !== null && ramList.some((r) => r.id === prev.ramId);
      return {
        ...prev,
        nasId: nextNas.id,
        driveCount: nextCount,
        raidMode: nextRaid,
        ramId: keepRam ? prev.ramId : null,
        ramQty: keepRam ? clampRamQuantityToSlots(nextNas, prev.ramQty) : 0,
      };
    });
  };

  return (
    <Card variant="panel" className="lg:sticky lg:top-[88px] lg:self-start">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-[16px] leading-[22px]">
            <Server className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>{t("tco.controlsHeading")}</span>
          </CardTitle>
          <Button variant="ghost" size="xs" onClick={onReset} title={t("shell.reset")}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("shell.reset")}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        {/* Plan A vs Plan B selector cards */}
        <div className="flex flex-col gap-2">
          <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("tco.planA")} vs {t("tco.planB")}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { slot: "A" as const, tag: t("tco.planA"), nas: nasA, plan: planA },
                { slot: "B" as const, tag: t("tco.planB"), nas: nasB, plan: planB },
              ] as const
            ).map((item) => {
              const isSelected = activeTab === item.slot;
              const hasSmr = item.plan.capacity.smrDanger !== null;
              return (
                <button
                  key={item.slot}
                  type="button"
                  onClick={() => onActiveTabChange(item.slot)}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex flex-col gap-1.5 rounded-[var(--radius-card)] border p-2.5 text-left transition-colors duration-150",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isSelected
                      ? "border-brand bg-brand/5 ring-1 ring-brand"
                      : "border-input bg-card hover:border-foreground/40",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <Badge variant={isSelected ? "brand" : "neutral"} className="px-2 py-0 text-[11px]">
                      {item.tag}
                    </Badge>
                    {hasSmr && <StatusBadge status="danger" showIcon={false} label="SMR" className="px-1.5 py-0" />}
                  </div>
                  <div className="flex items-center gap-2">
                    <ProductTile
                      image={getNasImage(item.nas.id)}
                      alt={item.nas.model_name}
                      fit="contain"
                      sizes="32px"
                      fallbackKind="nas"
                      className="size-8 shrink-0 rounded-md border border-border/70"
                    />
                    <span className="line-clamp-2 text-xs leading-4 font-semibold text-foreground">
                      {item.nas.model_name}
                    </span>
                  </div>
                  <span className="spec-mono text-[11px] text-muted-foreground">
                    {item.plan.capacity.driveCount}× {item.plan.capacity.singleDriveTb}TB ·{" "}
                    {item.plan.capacity.usableTib.toFixed(1)} TiB
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Plan Hardware Editor */}
        <div className="flex flex-col gap-3.5 rounded-[var(--radius-card)] border border-border bg-background/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              {activeTab === "A" ? t("tco.planA") : t("tco.planB")} · {activeNas.model_name}
            </span>
            <Link
              href={localeHref(locale, `/nas/${activeNas.id}/`)}
              className="text-xs font-medium text-foreground underline decoration-border underline-offset-2 hover:text-brand"
            >
              {t("screener.actionViewSpecs")}
            </Link>
          </div>

          {/* NAS Chassis */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">{t("tco.chassisLabel")}</span>
            <Select
              aria-label={t("tco.chassisLabel")}
              value={activeScenario.nasId}
              onChange={(e) => handleNasChange(e.target.value)}
            >
              {groupedNasByBrand.map((group) => (
                <optgroup key={group.brandName} label={group.brandName}>
                  {group.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name} ({m.bays_35_sata > 0 ? `${String(m.bays_35_sata)}-Bay` : localCopy.allFlashTag})
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </label>

          {/* Drive Setup */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">{t("tco.hddLabel")}</span>
              <StatusBadge
                status={activeHdd.recording_tech === "CMR" && activeHdd.raid_safe ? "safe" : "danger"}
                striped={activeHdd.recording_tech === "SMR"}
                label={activeHdd.recording_tech}
              />
            </div>
            <Select
              aria-label={t("tco.hddLabel")}
              value={activeScenario.hddId}
              onChange={(e) =>
                onUpdateScenario(activeTab, (prev) => ({
                  ...prev,
                  hddId: e.target.value,
                }))
              }
            >
              <optgroup label={localCopy.cmrGroup}>
                {cmrHdds.map((h) => (
                  <option key={h.id} value={h.id}>
                    {formatCompactHddOption(h, false)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={localCopy.smrGroup}>
                {smrHdds.map((h) => (
                  <option key={h.id} value={h.id}>
                    {formatCompactHddOption(h, true)}
                  </option>
                ))}
              </optgroup>
            </Select>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="spec-mono">
                {activeScenario.driveCount}× {activeHdd.capacity_tb}TB ={" "}
                {(activeScenario.driveCount * activeHdd.capacity_tb).toFixed(0)} TB
              </span>
              <Link
                href={localeHref(locale, `/drives/${activeHdd.id}/`)}
                className="text-foreground underline decoration-border underline-offset-2 hover:text-brand"
              >
                {activeHdd.model_code}
              </Link>
            </div>
          </div>

          {/* Drive Count + RAID + Filesystem */}
          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-muted-foreground">{t("tco.driveCountLabel")}</span>
              <Select
                aria-label={t("tco.driveCountLabel")}
                value={String(activeScenario.driveCount)}
                onChange={(e) => {
                  const next = Number.parseInt(e.target.value, 10);
                  if (Number.isFinite(next) && next >= 1) {
                    onUpdateScenario(activeTab, (prev) => ({ ...prev, driveCount: next }));
                  }
                }}
              >
                {Array.from({ length: maxDriveBays }, (_, idx) => idx + 1).map((cnt) => (
                  <option key={cnt} value={String(cnt)}>
                    {cnt}×
                  </option>
                ))}
              </Select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-muted-foreground">{t("tco.raidLabel")}</span>
              <Select
                aria-label={t("tco.raidLabel")}
                value={activeScenario.raidMode}
                onChange={(e) =>
                  onUpdateScenario(activeTab, (prev) => ({
                    ...prev,
                    raidMode: e.target.value as RaidMode,
                  }))
                }
              >
                {RAID_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {RAID_LABELS[mode]}
                  </option>
                ))}
              </Select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-muted-foreground">{t("tco.fsLabel")}</span>
              <Select
                aria-label={t("tco.fsLabel")}
                value={activeScenario.filesystem}
                onChange={(e) =>
                  onUpdateScenario(activeTab, (prev) => ({
                    ...prev,
                    filesystem: e.target.value as FilesystemType,
                  }))
                }
              >
                {FILESYSTEM_TYPES.map((fs) => (
                  <option key={fs} value={fs}>
                    {formatFilesystem(fs)}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          {/* Bays Exceeded Warning [P2-3] */}
          {baysCheck.exceeded ? (
            <div
              role="status"
              className="flex items-start gap-1.5 rounded-lg border border-caution-accent/60 bg-caution-bg/60 px-2.5 py-2 text-[11px] leading-4 text-caution-fg"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {tWithFallback(t, locale, "tco.baysExceededWarning", BAYS_EXCEEDED_FALLBACKS, {
                  selected: activeScenario.driveCount,
                  max: baysCheck.nativeSataBays,
                })}
              </span>
            </div>
          ) : null}

          {/* RAM Upgrade with Slot Clamping & Maxed-Out Guard [P1-13] */}
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-[minmax(0,1fr)_72px] gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-muted-foreground">{t("tco.ramUpgradeLabel")}</span>
                <Select
                  aria-label={t("tco.ramUpgradeLabel")}
                  value={ramConstraints.isStockMaxedOut ? "none" : (activeScenario.ramId ?? "none")}
                  disabled={ramConstraints.isStockMaxedOut || compatibleRam.length === 0}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateScenario(activeTab, (prev) => ({
                      ...prev,
                      ramId: val === "none" ? null : val,
                      ramQty: val === "none" ? 0 : clampRamQuantityToSlots(activeNas, Math.max(1, prev.ramQty)),
                    }));
                  }}
                >
                  <option value="none">
                    {ramConstraints.slotsTotal === 0 || activeNas.ram_form_factor === "soldered_only"
                      ? localCopy.solderedFixed
                      : localCopy.stockRam.replace("{gb}", String(activeNas.ram_stock_gb))}
                  </option>
                  {compatibleRam.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.brand} {r.capacity_gb}GB {r.ddr_gen}
                      {r.ecc ? " ECC" : ""}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-muted-foreground">{qtyLabel}</span>
                <Select
                  aria-label={qtyLabel}
                  value={String(
                    ramConstraints.isStockMaxedOut || activeScenario.ramId === null
                      ? 0
                      : clampRamQuantityToSlots(activeNas, activeScenario.ramQty),
                  )}
                  disabled={ramConstraints.isStockMaxedOut || activeScenario.ramId === null}
                  onChange={(e) => {
                    const next = Number.parseInt(e.target.value, 10);
                    onUpdateScenario(activeTab, (prev) => ({
                      ...prev,
                      ramQty: Number.isFinite(next) ? clampRamQuantityToSlots(activeNas, next) : 0,
                    }));
                  }}
                >
                  {ramQtyOptions.map((q) => (
                    <option key={q} value={String(q)}>
                      {q}×
                    </option>
                  ))}
                </Select>
              </label>
            </div>

            {ramConstraints.isStockMaxedOut && ramConstraints.slotsTotal > 0 ? (
              <p className="flex items-start gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] leading-4 text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tWithFallback(t, locale, "buy.ramMaxedNote", RAM_MAXED_FALLBACKS)}</span>
              </p>
            ) : null}
          </div>

          {/* NVMe SSD count & dynamic-currency unit cost [P1-8] */}
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-muted-foreground">{localCopy.nvmeCountLabel}</span>
              <Select
                aria-label={localCopy.nvmeCountLabel}
                value={String(activeScenario.nvmeCount)}
                onChange={(e) => {
                  const count = Number.parseInt(e.target.value, 10);
                  onUpdateScenario(activeTab, (prev) => ({
                    ...prev,
                    nvmeCount: count,
                    nvmeUnitUsd:
                      count > 0 && prev.nvmeUnitUsd === 0 ? defaultNvmeUnitPrice(activeCurrency) : prev.nvmeUnitUsd,
                  }));
                }}
              >
                {[0, 1, 2, 3, 4].map((c) => (
                  <option key={c} value={String(c)}>
                    {c}× M.2 NVMe
                  </option>
                ))}
              </Select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-muted-foreground">{nvmeUnitLabel}</span>
              <Input
                type="number"
                min={0}
                max={nvmeMaxPrice}
                step={nvmeStep}
                disabled={activeScenario.nvmeCount === 0}
                value={activeScenario.nvmeCount === 0 ? 0 : activeScenario.nvmeUnitUsd}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  if (Number.isFinite(next) && next >= 0 && next <= nvmeMaxPrice) {
                    onUpdateScenario(activeTab, (prev) => ({ ...prev, nvmeUnitUsd: next }));
                  }
                }}
              />
            </label>
          </div>

          {/* UPS Selection */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">{t("tco.upsLabel")}</span>
              {activePlan.upsRuntime !== null ? (
                <StatusBadge
                  status={activePlan.upsRuntime.overallStatus}
                  showIcon={false}
                  label={`${activePlan.upsRuntime.estimatedRuntimeMinutes.toFixed(0)} min`}
                />
              ) : (
                <Badge variant="neutral">{t("tco.upsNone")}</Badge>
              )}
            </div>
            <Select
              aria-label={t("tco.upsLabel")}
              value={activeScenario.upsId ?? "none"}
              onChange={(e) =>
                onUpdateScenario(activeTab, (prev) => ({
                  ...prev,
                  upsId: e.target.value === "none" ? null : e.target.value,
                }))
              }
            >
              <option value="none">{t("tco.upsNone")}</option>
              {refUpsTiers.map((ups) => (
                <option key={ups.id} value={ups.id}>
                  {formatCompactUpsOption(ups)}
                </option>
              ))}
            </Select>
          </div>

          <Button
            variant="outline"
            size="xs"
            className="w-full justify-center"
            onClick={() => onSyncDrivesAndUps(activeTab)}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {localCopy.syncBtnPrefix} {activeTab === "A" ? t("tco.planB") : t("tco.planA")}
            </span>
          </Button>
        </div>

        {/* Electricity Rate Presets & TOU */}
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Zap className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              {t("tco.electricityHeading")}
            </span>
            <span className="spec-mono text-[11px] text-muted-foreground">{t(electricityPreset.labelI18nKey)}</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-3">
            {REGION_ELECTRICITY_PILLS.map((pill) => {
              const isSelected = state.region === pill.region;
              return (
                <button
                  key={pill.region}
                  type="button"
                  onClick={() => onSelectRegion(pill.region)}
                  aria-pressed={isSelected}
                  className={cn(
                    "spec-mono rounded-lg border px-2 py-1.5 text-center text-xs font-medium transition-colors duration-150",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isSelected
                      ? "border-brand bg-brand font-semibold text-brand-foreground shadow-[var(--shadow-pill)]"
                      : "border-input bg-card text-foreground hover:border-foreground/40",
                  )}
                >
                  {pill.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Flat rate custom input + TOU toggle */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">{t("tco.touToggle")}</span>
            <Switch
              checked={state.tariffMode === "tou"}
              label={t("tco.touToggle")}
              onCheckedChange={(checked) =>
                onUpdateState((prev) => ({
                  ...prev,
                  tariffMode: checked ? "tou" : "flat",
                }))
              }
            />
          </div>

          {state.tariffMode === "flat" ? (
            <label className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {t("tco.flatRateLabel")} ({activeCurrency}/kWh)
              </span>
              <Input
                type="number"
                step={activeCurrency === "JPY" ? 1 : 0.01}
                min={0.01}
                max={200}
                className="w-28 text-right"
                value={state.flatRateOverride ?? electricityPreset.ratePerKwh}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  if (Number.isFinite(next) && next > 0 && next <= 200) {
                    onUpdateState((prev) => ({ ...prev, flatRateOverride: next }));
                  }
                }}
              />
            </label>
          ) : (
            <div className="grid grid-cols-3 gap-2 rounded-[var(--radius-md)] border border-border bg-background/60 p-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">{t("tco.peakRateLabel")}</span>
                <Input
                  type="number"
                  step={activeCurrency === "JPY" ? 1 : 0.01}
                  min={0.01}
                  max={200}
                  value={state.peakRateOverride ?? electricityPreset.peakRatePerKwh}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (Number.isFinite(next) && next > 0 && next <= 200) {
                      onUpdateState((prev) => ({ ...prev, peakRateOverride: next }));
                    }
                  }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">{t("tco.offPeakRateLabel")}</span>
                <Input
                  type="number"
                  step={activeCurrency === "JPY" ? 1 : 0.01}
                  min={0.01}
                  max={200}
                  value={state.offPeakRateOverride ?? electricityPreset.offPeakRatePerKwh}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (Number.isFinite(next) && next > 0 && next <= 200) {
                      onUpdateState((prev) => ({ ...prev, offPeakRateOverride: next }));
                    }
                  }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">{t("tco.peakHoursLabel")}</span>
                <Input
                  type="number"
                  min={1}
                  max={23}
                  step={1}
                  value={peakHoursPerDay}
                  onChange={(e) => {
                    const next = Number.parseInt(e.target.value, 10);
                    if (Number.isFinite(next) && next >= 1 && next <= 23) {
                      onPeakHoursChange(next);
                    }
                  }}
                />
              </label>
            </div>
          )}
        </div>

        {/* Daily Duty Cycle Sliders & Extra UPS Gear */}
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">{t("tco.loadProfileHeading")}</span>
            <span className="spec-mono text-[11px] text-muted-foreground">
              {state.activeHours + state.idleHours + state.sleepHours}h / 24h
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">{t("tco.hoursLoad")}</span>
                <span className="spec-mono font-semibold text-foreground">{state.activeHours}h</span>
              </div>
              <Slider
                aria-label={t("tco.hoursLoad")}
                min={0}
                max={24}
                step={1}
                value={state.activeHours}
                onValueChange={(val) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    ...rebalanceDutyCycle("activeHours", val, prev),
                  }))
                }
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">{t("tco.hoursIdle")}</span>
                <span className="spec-mono font-semibold text-foreground">{state.idleHours}h</span>
              </div>
              <Slider
                aria-label={t("tco.hoursIdle")}
                min={0}
                max={24}
                step={1}
                value={state.idleHours}
                onValueChange={(val) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    ...rebalanceDutyCycle("idleHours", val, prev),
                  }))
                }
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">{t("tco.hoursSleep")}</span>
                <span className="spec-mono font-semibold text-foreground">{state.sleepHours}h</span>
              </div>
              <Slider
                aria-label={t("tco.hoursSleep")}
                min={0}
                max={24}
                step={1}
                value={state.sleepHours}
                onValueChange={(val) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    ...rebalanceDutyCycle("sleepHours", val, prev),
                  }))
                }
              />
            </div>

            <label className="mt-1 flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{t("tco.extraLoadWLabel")}</span>
              <Input
                type="number"
                min={0}
                max={400}
                step={5}
                className="w-24 text-right"
                value={extraUpsGearW}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  if (Number.isFinite(next) && next >= 0 && next <= 400) {
                    onExtraUpsGearWChange(next);
                  }
                }}
              />
            </label>
          </div>

          <div className="spec-mono flex flex-col gap-1 rounded-[var(--radius-md)] border border-border bg-background/70 px-3 py-2 text-[11px] leading-4 text-muted-foreground">
            <span>
              {localCopy.avgDrawPrefix}: {planA.power.averageWatts.toFixed(1)}W ({t("tco.planA")}) vs{" "}
              {planB.power.averageWatts.toFixed(1)}W ({t("tco.planB")})
            </span>
            <span>
              {localCopy.spinupPeakPrefix}: ~
              {(planA.upsRuntime?.peakStartupLoadW ?? planA.power.activeWatts).toFixed(0)}W vs ~
              {(planB.upsRuntime?.peakStartupLoadW ?? planB.power.activeWatts).toFixed(0)}W
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
