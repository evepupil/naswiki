"use client";

import { formatCurrency, type MarketRegion, type NasModel } from "@homenas/catalog";
import {
  calculateTcoPlan,
  compareTcoPlans,
  evaluateDriveLock,
  gradeTranscode,
  resolveFilesystemProfile,
} from "@homenas/nas-core";
import { AlertTriangle, ArrowRight, CheckCircle2, Film, Lock, ShieldAlert, Zap } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ProductTile, formatDriveLockStatus } from "@/components/catalog";
import { Select } from "@/components/ui";
import {
  brands,
  getCpuProfileById,
  getHddById,
  getM2SlotsForNas,
  getNasModelById,
  nasModels,
  refHdds,
} from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { getLocaleMeta, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";

export interface HomeQuickTcoWidgetProps {
  readonly locale: Locale;
}

type QuickRegion = "US" | "DE" | "JP";

interface QuickPreset {
  readonly id: string;
  readonly label: string;
  readonly nasAId: string;
  readonly nasBId: string;
  readonly hddAId: string;
  readonly hddBId: string;
  readonly driveCount: 2 | 4 | 6 | 8;
  readonly region: QuickRegion;
  readonly isSmrDemo?: boolean;
}

const DEFAULT_CMR_HDD_ID = "wd-red-plus-8tb-wd80efpx";
const SMR_DEMO_HDD_ID = "wd-red-6tb-wd60efax";

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: "ds925-vs-dxp4800",
    label: "DS925+ vs DXP4800+",
    nasAId: "synology-ds925-plus",
    nasBId: "ugreen-dxp4800-plus",
    hddAId: DEFAULT_CMR_HDD_ID,
    hddBId: DEFAULT_CMR_HDD_ID,
    driveCount: 4,
    region: "DE",
  },
  {
    id: "ds923-vs-f4-424-pro",
    label: "DS923+ vs F4-424 Pro",
    nasAId: "synology-ds923-plus",
    nasBId: "terramaster-f4-424-pro",
    hddAId: DEFAULT_CMR_HDD_ID,
    hddBId: DEFAULT_CMR_HDD_ID,
    driveCount: 4,
    region: "US",
  },
  {
    id: "ds423-vs-ts-464",
    label: "DS423+ vs TS-464",
    nasAId: "synology-ds423-plus",
    nasBId: "qnap-ts-464",
    hddAId: DEFAULT_CMR_HDD_ID,
    hddBId: DEFAULT_CMR_HDD_ID,
    driveCount: 4,
    region: "JP",
  },
  {
    id: "smr-trap-demo",
    label: "SMR Trap Demo",
    nasAId: "synology-ds925-plus",
    nasBId: "synology-ds925-plus",
    hddAId: SMR_DEMO_HDD_ID,
    hddBId: DEFAULT_CMR_HDD_ID,
    driveCount: 4,
    region: "US",
    isSmrDemo: true,
  },
];

const DRIVE_COUNTS = [2, 4, 6, 8] as const;

const REGION_OPTIONS: readonly { readonly id: QuickRegion; readonly label: string }[] = [
  { id: "US", label: "US $0.17" },
  { id: "DE", label: "DE €0.38" },
  { id: "JP", label: "JP ¥31" },
];

interface WidgetCopy {
  readonly title: string;
  readonly planA: string;
  readonly planB: string;
  readonly drivesLabel: string;
  readonly regionLabel: string;
  readonly total3yr: string;
  readonly perTib: string;
  readonly savesLabel: string;
  readonly tieLabel: string;
  readonly pitfall4k: string;
  readonly pitfallLock: string;
  readonly pitfallSmr: string;
  readonly pitfallPower: string;
  readonly openTcoCta: string;
  readonly runScreenerCta: string;
  readonly noIgpu: string;
  readonly smrAlert: string;
  readonly samePower: string;
}

const WIDGET_COPY: Readonly<Record<Locale, WidgetCopy>> = {
  en: {
    title: "Quick 3-Year NAS TCO & Pitfall Check",
    planA: "Plan A",
    planB: "Plan B",
    drivesLabel: "Drives (8TB CMR)",
    regionLabel: "Electricity",
    total3yr: "3-Yr Total",
    perTib: "/ usable TiB",
    savesLabel: "{winner} saves {amount} over 3 yr",
    tieLabel: "Roughly equal 3-year cost",
    pitfall4k: "4K Transcode",
    pitfallLock: "SATA / M.2 Lock",
    pitfallSmr: "SMR RAID Risk",
    pitfallPower: "3-Yr Power Delta",
    openTcoCta: "Open Full TCO Calculator",
    runScreenerCta: "Run Workload Screener",
    noIgpu: "No iGPU",
    smrAlert: "Plan A uses SMR — RAID rebuild risk",
    samePower: "Same 3-yr power cost",
  },
  de: {
    title: "3-Jahres-NAS-TCO & Fallstrick-Check",
    planA: "Plan A",
    planB: "Plan B",
    drivesLabel: "Laufwerke (8TB CMR)",
    regionLabel: "Stromtarif",
    total3yr: "3-J. Gesamt",
    perTib: "/ nutzbare TiB",
    savesLabel: "{winner} spart {amount} in 3 J.",
    tieLabel: "Ähnliche 3-Jahres-Kosten",
    pitfall4k: "4K-Transcoding",
    pitfallLock: "SATA / M.2 Sperre",
    pitfallSmr: "SMR-RAID-Risiko",
    pitfallPower: "3-J. Stromdifferenz",
    openTcoCta: "Zum vollen TCO-Rechner",
    runScreenerCta: "NAS-Auswahl starten",
    noIgpu: "Keine iGPU",
    smrAlert: "Plan A nutzt SMR — RAID-Risiko",
    samePower: "Gleiche Stromkosten",
  },
  ja: {
    title: "3年間 NAS TCO・注意点クイック診断",
    planA: "プラン A",
    planB: "プラン B",
    drivesLabel: "HDD本数 (8TB CMR)",
    regionLabel: "電気代エリア",
    total3yr: "3年間総額",
    perTib: "/ 実効TiB",
    savesLabel: "{winner} が3年間で {amount} お得",
    tieLabel: "3年間コストはほぼ同等",
    pitfall4k: "4K変換 (iGPU)",
    pitfallLock: "SATA / M.2 制限",
    pitfallSmr: "SMR RAIDリスク",
    pitfallPower: "3年間電気代差",
    openTcoCta: "詳細TCO計算機を開く",
    runScreenerCta: "NAS選別ツールを使う",
    noIgpu: "iGPUなし",
    smrAlert: "プランAはSMR採用（RAID非推奨）",
    samePower: "電気代はほぼ同等",
  },
  fr: {
    title: "Vérification rapide TCO 3 ans & pièges NAS",
    planA: "Plan A",
    planB: "Plan B",
    drivesLabel: "Disques (8 To CMR)",
    regionLabel: "Électricité",
    total3yr: "Total 3 ans",
    perTib: "/ Tio utile",
    savesLabel: "{winner} économise {amount} sur 3 ans",
    tieLabel: "Coût sur 3 ans équivalent",
    pitfall4k: "Transcodage 4K",
    pitfallLock: "Verrou SATA / M.2",
    pitfallSmr: "Risque RAID SMR",
    pitfallPower: "Écart électricité 3 ans",
    openTcoCta: "Ouvrir le calculateur TCO",
    runScreenerCta: "Lancer le sélecteur NAS",
    noIgpu: "Sans iGPU",
    smrAlert: "Plan A en SMR — risque RAID",
    samePower: "Coût électrique identique",
  },
  es: {
    title: "Comprobación rápida de TCO a 3 años y riesgos NAS",
    planA: "Plan A",
    planB: "Plan B",
    drivesLabel: "Discos (8 TB CMR)",
    regionLabel: "Electricidad",
    total3yr: "Total 3 años",
    perTib: "/ TiB útil",
    savesLabel: "{winner} ahorra {amount} en 3 años",
    tieLabel: "Coste a 3 años similar",
    pitfall4k: "Transcodificación 4K",
    pitfallLock: "Bloqueo SATA / M.2",
    pitfallSmr: "Riesgo RAID SMR",
    pitfallPower: "Diferencia luz 3 años",
    openTcoCta: "Abrir calculadora TCO",
    runScreenerCta: "Abrir selector NAS",
    noIgpu: "Sin iGPU",
    smrAlert: "Plan A usa SMR — riesgo RAID",
    samePower: "Mismo coste eléctrico",
  },
  zh: {
    title: "3 年 NAS 持有成本与避坑快查",
    planA: "方案 A",
    planB: "方案 B",
    drivesLabel: "硬盘数（8TB CMR）",
    regionLabel: "电价区",
    total3yr: "3 年总花费",
    perTib: "/ 可用 TiB",
    savesLabel: "{winner} 3 年省 {amount}",
    tieLabel: "两套方案 3 年总价相近",
    pitfall4k: "4K 核显转码",
    pitfallLock: "SATA / M.2 盘锁",
    pitfallSmr: "SMR 叠瓦盘警报",
    pitfallPower: "3 年电费差",
    openTcoCta: "打开完整 TCO 计算器",
    runScreenerCta: "运行 NAS 选型器",
    noIgpu: "无核显",
    smrAlert: "方案 A 含 SMR 叠瓦盘，禁入 RAID",
    samePower: "3 年电费基本持平",
  },
};

function shortModelLabel(nas: NasModel): string {
  return nas.model_name;
}

export function HomeQuickTcoWidget({ locale }: HomeQuickTcoWidgetProps) {
  const copy = WIDGET_COPY[locale];
  const bcp47 = getLocaleMeta(locale).bcp47;

  const [activePresetId, setActivePresetId] = useState<string | null>(QUICK_PRESETS[0]?.id ?? null);
  const [nasAId, setNasAId] = useState<string>("synology-ds925-plus");
  const [nasBId, setNasBId] = useState<string>("ugreen-dxp4800-plus");
  const [hddAId, setHddAId] = useState<string>(DEFAULT_CMR_HDD_ID);
  const [hddBId, setHddBId] = useState<string>(DEFAULT_CMR_HDD_ID);
  const [driveCount, setDriveCount] = useState<2 | 4 | 6 | 8>(4);
  const [region, setRegion] = useState<QuickRegion>("DE");

  const groupedNasOptions = useMemo(() => {
    const byBrand = new Map<string, NasModel[]>();
    for (const model of nasModels) {
      const list = byBrand.get(model.brand_id);
      if (list !== undefined) {
        list.push(model);
      } else {
        byBrand.set(model.brand_id, [model]);
      }
    }
    return brands
      .slice()
      .sort(
        (a, b) => (byBrand.get(b.id)?.length ?? 0) - (byBrand.get(a.id)?.length ?? 0) || a.name.localeCompare(b.name),
      )
      .map((brand) => ({
        brand,
        models: (byBrand.get(brand.id) ?? []).slice().sort((a, b) => a.full_name.localeCompare(b.full_name)),
      }))
      .filter((group) => group.models.length > 0);
  }, []);

  const nasA = getNasModelById(nasAId) ?? nasModels[0]!;
  const nasB = getNasModelById(nasBId) ?? nasModels[1] ?? nasModels[0]!;
  const hddA = getHddById(hddAId) ?? getHddById(DEFAULT_CMR_HDD_ID) ?? refHdds[0]!;
  const hddB = getHddById(hddBId) ?? getHddById(DEFAULT_CMR_HDD_ID) ?? refHdds[0]!;

  const comparison = useMemo(() => {
    const dutyCycle = { activeHours: 4, idleHours: 14, sleepHours: 6 } as const;
    const tariff = {
      region: region as MarketRegion,
      mode: "flat" as const,
      flatRatePerKwhOverride: region === "JP" ? 31 : null,
    };

    const raidA =
      nasA.brand_id === "synology" ? ("shr1" as const) : driveCount <= 2 ? ("raid1" as const) : ("raid5" as const);
    const raidB =
      nasB.brand_id === "synology" ? ("shr1" as const) : driveCount <= 2 ? ("raid1" as const) : ("raid5" as const);

    const planA = calculateTcoPlan({
      label: nasA.model_name,
      nas: nasA,
      hdd: hddA,
      driveCount,
      raidMode: raidA,
      filesystemProfile: resolveFilesystemProfile("btrfs", nasA.brand_id === "synology"),
      dutyCycle,
      tariff,
      availableHdds: refHdds,
    });

    const planB = calculateTcoPlan({
      label: nasB.model_name,
      nas: nasB,
      hdd: hddB,
      driveCount,
      raidMode: raidB,
      filesystemProfile: resolveFilesystemProfile("btrfs", nasB.brand_id === "synology"),
      dutyCycle,
      tariff,
      availableHdds: refHdds,
    });

    return compareTcoPlans(planA, planB);
  }, [nasA, nasB, hddA, hddB, driveCount, region]);

  const pitfalls = useMemo(() => {
    const cpuA = getCpuProfileById(nasA.cpu_id);
    const cpuB = getCpuProfileById(nasB.cpu_id);
    const tcA =
      cpuA !== undefined ? gradeTranscode(cpuA, { required4kStreams: 1, requiresHdrToneMapping: true }) : null;
    const tcB =
      cpuB !== undefined ? gradeTranscode(cpuB, { required4kStreams: 1, requiresHdrToneMapping: true }) : null;
    const lockA = evaluateDriveLock(nasA, getM2SlotsForNas(nasA.id), {
      freedomPolicy: "require_open_sata",
      allowCommunityScript: false,
    });
    const lockB = evaluateDriveLock(nasB, getM2SlotsForNas(nasB.id), {
      freedomPolicy: "require_open_sata",
      allowCommunityScript: false,
    });
    return { tcA, tcB, lockA, lockB };
  }, [nasA, nasB]);

  function applyPreset(preset: QuickPreset): void {
    setActivePresetId(preset.id);
    setNasAId(preset.nasAId);
    setNasBId(preset.nasBId);
    setHddAId(preset.hddAId);
    setHddBId(preset.hddBId);
    setDriveCount(preset.driveCount);
    setRegion(preset.region);
  }

  const fmt = (amount: number): string =>
    formatCurrency(amount, comparison.currency, {
      locale: bcp47,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });

  const isSmrActive = comparison.planA.capacity.recordingRisk.isSmr || comparison.planB.capacity.recordingRisk.isSmr;

  const winnerName =
    comparison.winnerByTotalTco === "A"
      ? shortModelLabel(nasA)
      : comparison.winnerByTotalTco === "B"
        ? shortModelLabel(nasB)
        : null;

  const savingsLine =
    winnerName !== null
      ? copy.savesLabel.replace("{winner}", winnerName).replace("{amount}", fmt(comparison.totalSavingsAmount))
      : copy.tieLabel;

  const tcALabel = pitfalls.tcA?.hasIgpu ? `${String(pitfalls.tcA.est4kStreams)}× 4K` : copy.noIgpu;
  const tcBLabel = pitfalls.tcB?.hasIgpu ? `${String(pitfalls.tcB.est4kStreams)}× 4K` : copy.noIgpu;
  const tcHasDanger = pitfalls.tcA?.status === "danger" || pitfalls.tcB?.status === "danger";

  const lockALabel = formatDriveLockStatus(nasA.sata_drive_lock_policy);
  const lockBLabel = formatDriveLockStatus(nasB.sata_drive_lock_policy);
  const lockHasDanger =
    isSmrActive || pitfalls.lockA.overallStatus === "danger" || pitfalls.lockB.overallStatus === "danger";
  const lockHasCaution =
    !lockHasDanger && (pitfalls.lockA.overallStatus === "caution" || pitfalls.lockB.overallStatus === "caution");

  const powerWinner =
    comparison.winnerByPower === "A"
      ? shortModelLabel(nasA)
      : comparison.winnerByPower === "B"
        ? shortModelLabel(nasB)
        : null;

  const fullTcoHref =
    activePresetId === "smr-trap-demo"
      ? localeHref(
          locale,
          `/tco-calculator/?preset=smr-trap-wd60efax-vs-wd80efpx-us&a=${encodeURIComponent(nasA.id)}&b=${encodeURIComponent(nasB.id)}`,
        )
      : localeHref(locale, `/tco-calculator/?a=${encodeURIComponent(nasA.id)}&b=${encodeURIComponent(nasB.id)}`);

  return (
    <section aria-labelledby="home-quick-tco-heading" className="rounded-xl border border-border bg-card p-5 md:p-6">
      <h1
        id="home-quick-tco-heading"
        className="text-xl leading-tight font-semibold tracking-[-0.01em] text-foreground md:text-[22px]"
      >
        {copy.title}
      </h1>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Presets, Model Selectors, Drive Count & Electricity */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* 4 One-Click Short Presets */}
          <div className="grid grid-cols-2 gap-2">
            {QUICK_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => applyPreset(preset)}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-150",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isActive
                      ? "border-foreground bg-foreground text-background font-semibold"
                      : "border-input bg-card text-foreground hover:border-foreground",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Plan A & Plan B Model Selectors with 40px Real Thumbnails */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="home-tco-nas-a" className="font-medium text-muted-foreground">
                  {copy.planA}
                </label>
                {activePresetId === "smr-trap-demo" ? (
                  <span className="font-medium text-danger-fg">{hddA.model_code} (SMR)</span>
                ) : null}
              </div>
              <div className="flex items-center gap-2.5">
                <ProductTile
                  image={getNasImage(nasA.id)}
                  fit="contain"
                  alt=""
                  sizes="40px"
                  fallbackKind="nas"
                  className="size-10 shrink-0 rounded-lg border border-border"
                />
                <Select
                  id="home-tco-nas-a"
                  value={nasA.id}
                  onChange={(event) => {
                    setActivePresetId(null);
                    setHddAId(DEFAULT_CMR_HDD_ID);
                    setNasAId(event.target.value);
                  }}
                >
                  {groupedNasOptions.map((group) => (
                    <optgroup key={group.brand.id} label={group.brand.name}>
                      {group.models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full_name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="home-tco-nas-b" className="font-medium text-muted-foreground">
                  {copy.planB}
                </label>
                {activePresetId === "smr-trap-demo" ? (
                  <span className="font-medium text-safe-fg">{hddB.model_code} (CMR)</span>
                ) : null}
              </div>
              <div className="flex items-center gap-2.5">
                <ProductTile
                  image={getNasImage(nasB.id)}
                  fit="contain"
                  alt=""
                  sizes="40px"
                  fallbackKind="nas"
                  className="size-10 shrink-0 rounded-lg border border-border"
                />
                <Select
                  id="home-tco-nas-b"
                  value={nasB.id}
                  onChange={(event) => {
                    setActivePresetId(null);
                    setHddBId(DEFAULT_CMR_HDD_ID);
                    setNasBId(event.target.value);
                  }}
                >
                  {groupedNasOptions.map((group) => (
                    <optgroup key={group.brand.id} label={group.brand.name}>
                      {group.models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full_name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {/* Drive Count Segmented Control + Electricity Region Switch */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{copy.drivesLabel}</span>
              <div
                role="radiogroup"
                aria-label={copy.drivesLabel}
                className="grid grid-cols-4 gap-1 rounded-lg bg-secondary p-1"
              >
                {DRIVE_COUNTS.map((cnt) => {
                  const selected = driveCount === cnt;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setDriveCount(cnt)}
                      className={cn(
                        "h-8 rounded-md text-xs font-medium tabular-nums transition-colors",
                        selected
                          ? "bg-card font-semibold text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {cnt}×
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{copy.regionLabel}</span>
              <div
                role="radiogroup"
                aria-label={copy.regionLabel}
                className="grid grid-cols-3 gap-1 rounded-lg bg-secondary p-1"
              >
                {REGION_OPTIONS.map((opt) => {
                  const selected = region === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setRegion(opt.id)}
                      className={cn(
                        "h-8 rounded-md px-1 text-xs font-medium whitespace-nowrap tabular-nums transition-colors",
                        selected
                          ? "bg-card font-semibold text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live 3-Year TCO Summary + 3 Compact Pitfall Takeaways + 2 Main CTAs */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          {/* Plan A vs Plan B 3-Year Total Readout */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { slot: "A" as const, nas: nasA, plan: comparison.planA, isWinner: comparison.winnerByTotalTco === "A" },
              { slot: "B" as const, nas: nasB, plan: comparison.planB, isWinner: comparison.winnerByTotalTco === "B" },
            ].map(({ slot, nas, plan, isWinner }) => (
              <div
                key={slot}
                className={cn(
                  "flex flex-col justify-between gap-2 rounded-xl border p-4",
                  isWinner ? "border-foreground bg-background" : "border-border bg-background/60",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <ProductTile
                    image={getNasImage(nas.id)}
                    fit="contain"
                    alt=""
                    sizes="36px"
                    fallbackKind="nas"
                    className="size-9 shrink-0 rounded-lg border border-border"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      {slot === "A" ? copy.planA : copy.planB}
                    </div>
                    <div className="truncate text-sm font-semibold text-foreground">{nas.full_name}</div>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2 pt-1">
                  <span className="spec-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {fmt(plan.costs.total3yrTco)}
                  </span>
                  <span className="text-xs text-muted-foreground">{copy.total3yr}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-t border-border pt-2 text-xs text-muted-foreground tabular-nums">
                  <span>
                    {plan.costs.costPerUsableTib3yr !== null
                      ? `${fmt(plan.costs.costPerUsableTib3yr)} ${copy.perTib}`
                      : "—"}
                  </span>
                  <span>
                    {plan.capacity.usableTib.toFixed(1)} TiB · {fmt(plan.costs.power3yr)} ⚡
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Winner Savings Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/60 px-3.5 py-2 text-xs font-medium text-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 shrink-0 text-safe-fg" aria-hidden="true" />
              <span className="tabular-nums">{savingsLine}</span>
            </span>
            <span className="text-muted-foreground tabular-nums">
              {comparison.planA.power.averageWatts.toFixed(1)} W vs {comparison.planB.power.averageWatts.toFixed(1)} W
            </span>
          </div>

          {/* 3 Compact Core Pitfall Cards */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {/* 1. 4K Transcode */}
            <div
              className={cn(
                "rounded-xl border px-3.5 py-2.5",
                tcHasDanger ? "border-danger-accent/50 bg-danger-bg/40" : "border-border bg-card",
              )}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Film className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.pitfall4k}</span>
              </div>
              <p className="mt-1 truncate text-xs font-semibold text-foreground tabular-nums">
                {tcALabel} vs {tcBLabel}
              </p>
            </div>

            {/* 2. SATA/M.2 Drive Lock or SMR Alert */}
            <div
              className={cn(
                "rounded-xl border px-3.5 py-2.5",
                lockHasDanger
                  ? "border-danger-accent/60 bg-danger-bg/50"
                  : lockHasCaution
                    ? "border-caution-accent/60 bg-caution-bg/50"
                    : "border-border bg-card",
              )}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                {isSmrActive ? (
                  <ShieldAlert className="size-3.5 shrink-0 text-danger-fg" aria-hidden="true" />
                ) : lockHasCaution || lockHasDanger ? (
                  <AlertTriangle className="size-3.5 shrink-0 text-caution-fg" aria-hidden="true" />
                ) : (
                  <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{isSmrActive ? copy.pitfallSmr : copy.pitfallLock}</span>
              </div>
              <p
                className={cn(
                  "mt-1 truncate text-xs font-semibold",
                  isSmrActive ? "text-danger-fg" : "text-foreground",
                )}
              >
                {isSmrActive ? copy.smrAlert : `${lockALabel} vs ${lockBLabel}`}
              </p>
            </div>

            {/* 3. 3-Year Power Cost Delta */}
            <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Zap className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.pitfallPower}</span>
              </div>
              <p className="mt-1 truncate text-xs font-semibold text-foreground tabular-nums">
                {powerWinner !== null ? `${powerWinner} -${fmt(comparison.powerSavingsAmount)}` : copy.samePower}
              </p>
            </div>
          </div>

          {/* Bottom 2 Primary Action Buttons (Teal Solid Primary CTA + Monochrome Outlined Secondary) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              href={fullTcoHref}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-[var(--shadow-pill)] transition-[filter] duration-150 hover:brightness-92"
            >
              <span>{copy.openTcoCta}</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>

            <Link
              href={localeHref(locale, "/screener/")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:border-foreground"
            >
              <span>{copy.runScreenerCta}</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
