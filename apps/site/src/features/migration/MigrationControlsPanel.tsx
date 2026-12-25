"use client";

import type { CpuProfile, NasModel, RefHdd } from "@homenas/catalog";
import {
  SYNOLOGY_ECOSYSTEM_DEPENDENCIES,
  classifyDriveRecordingRisk,
  type MigrationShareState,
  type SynologyEcosystemDependency,
} from "@homenas/nas-core";
import { Check, Cpu, HardDrive, Plus, RotateCcw, Server, ShieldAlert, Sparkles, X } from "lucide-react";
import { useMemo } from "react";
import { formatRamType } from "@/components/catalog/format-helpers";
import { ProductTile } from "@/components/catalog/ProductTile";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Select, Slider, Switch } from "@/components/ui";
import { brands, refHdds } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { createTranslator, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { tWithFallback } from "../shared/t-fallback";
import { getDependencyLabel, getMigrationExtraCopy } from "./migration-copy";

export interface MigrationControlsPanelProps {
  readonly locale: Locale;
  readonly state: MigrationShareState;
  readonly existingHddId: string | null;
  readonly sourceNas: NasModel;
  readonly sourceCpu: CpuProfile;
  readonly allSourceModels: readonly NasModel[];
  readonly stayOptions: readonly NasModel[];
  readonly crossBrandOptions: readonly NasModel[];
  readonly activeStayId: string | null;
  readonly activeCrossBrandIds: readonly string[];
  readonly onChangeSource: (sourceNasId: string) => void;
  readonly onChangeExistingHdd: (hddId: string | null) => void;
  readonly onApplySynologyPreset: () => void;
  readonly onToggleDependency: (dep: SynologyEcosystemDependency) => void;
  readonly onChangeDataTb: (tb: number) => void;
  readonly onToggleSpareDrives: (hasSpare: boolean) => void;
  readonly onToggleScript: (willing: boolean) => void;
  readonly onChangeStayTarget: (stayId: string) => void;
  readonly onAddCrossBrandTarget: (nasId: string) => void;
  readonly onRemoveCrossBrandTarget: (nasId: string) => void;
  readonly onReset: () => void;
}

function formatHddSelectLabel(hdd: RefHdd, isSmr: boolean): string {
  const shortSeries = hdd.series
    .replace(/\s*\(Non-Plus\)/i, "")
    .replace(/\s*\(8TB\+ CMR\)/i, "")
    .replace(/\s*Series HDD$/i, "");
  const prefix = shortSeries.startsWith("WD ") ? shortSeries : `${hdd.brand} ${shortSeries}`;
  return isSmr
    ? `[SMR] ${prefix} ${String(hdd.capacity_tb)}TB (${hdd.model_code})`
    : `${prefix} ${String(hdd.capacity_tb)}TB (${hdd.model_code}) · CMR`;
}

export function MigrationControlsPanel({
  locale,
  state,
  existingHddId,
  sourceNas,
  sourceCpu,
  allSourceModels,
  stayOptions,
  crossBrandOptions,
  activeStayId,
  activeCrossBrandIds,
  onChangeSource,
  onChangeExistingHdd,
  onApplySynologyPreset,
  onToggleDependency,
  onChangeDataTb,
  onToggleSpareDrives,
  onToggleScript,
  onChangeStayTarget,
  onAddCrossBrandTarget,
  onRemoveCrossBrandTarget,
  onReset,
}: MigrationControlsPanelProps) {
  const t = createTranslator(locale);
  const extra = getMigrationExtraCopy(locale);

  const selectedDeps = new Set(state.dependencies);
  const crossBrandById = new Map(crossBrandOptions.map((n) => [n.id, n]));
  const availableCrossBrandToAdd = crossBrandOptions.filter((n) => !activeCrossBrandIds.includes(n.id));
  const sourceCommRam = sourceNas.ram_community_max_gb ?? sourceNas.ram_official_max_gb;

  const groupedSources = useMemo(() => {
    const brandNameById = new Map(brands.map((b) => [b.id, b.name]));
    const map = new Map<
      string,
      { readonly brandId: string; readonly brandName: string; readonly models: NasModel[] }
    >();
    for (const nas of allSourceModels) {
      const existing = map.get(nas.brand_id);
      if (existing !== undefined) {
        existing.models.push(nas);
      } else {
        map.set(nas.brand_id, {
          brandId: nas.brand_id,
          brandName: brandNameById.get(nas.brand_id) ?? nas.brand_id,
          models: [nas],
        });
      }
    }
    return [...map.values()].sort((a, b) => {
      if (a.brandId === "synology") return -1;
      if (b.brandId === "synology") return 1;
      return a.brandName.localeCompare(b.brandName);
    });
  }, [allSourceModels]);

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

  const selectedHdd = existingHddId !== null ? refHdds.find((h) => h.id === existingHddId) : undefined;
  const isSelectedHddSmr = selectedHdd !== undefined && classifyDriveRecordingRisk(selectedHdd).isSmr;

  const existingHddLabel = tWithFallback(t, locale, "migration.existingHddLabel", extra.existingHddLabel);
  const existingHddNone = tWithFallback(t, locale, "migration.existingHddNone", extra.existingHddNone);
  const smrRiskWarning = tWithFallback(t, locale, "migration.smrRiskWarning", extra.smrRiskWarning);

  return (
    <Card variant="panel" className="w-full lg:w-[300px] lg:shrink-0">
      <CardHeader className="flex-row items-center justify-between border-b border-border pb-3.5">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <CardTitle className="text-[16px] leading-6">{t("migration.legacyHeading")}</CardTitle>
        </div>
        <Button variant="ghost" size="xs" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t("shell.reset")}
        </Button>
      </CardHeader>

      <CardContent className="flex flex-col gap-5 pt-4">
        {/* Quick Synology Upgrade Preset */}
        <Button variant="outline" size="xs" className="w-full justify-center" onClick={onApplySynologyPreset}>
          <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          <span>{extra.synologyPresetBtn}</span>
        </Button>

        {/* 1. Current NAS Model (Neutral: Synology legacy first, any brand supported) */}
        <section className="flex flex-col gap-2.5">
          <label
            htmlFor="migration-source-nas"
            className="text-xs font-semibold tracking-wide text-foreground uppercase"
          >
            {t("migration.legacyModelLabel")}
          </label>
          <Select
            id="migration-source-nas"
            value={state.sourceNasId}
            onChange={(event) => onChangeSource(event.target.value)}
          >
            {groupedSources.map((group) => (
              <optgroup key={group.brandId} label={group.brandName}>
                {group.models.map((nas) => (
                  <option key={nas.id} value={nas.id}>
                    {nas.model_name} ({nas.bays_35_sata > 0 ? `${String(nas.bays_35_sata)}-Bay` : "All-Flash"} ·{" "}
                    {nas.release_year})
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>

          {/* Baseline Spec Card with Real Chassis Thumbnail */}
          <div className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-border bg-background/80 p-2.5 text-xs">
            <ProductTile
              image={getNasImage(sourceNas.id)}
              alt={sourceNas.full_name}
              fit="contain"
              sizes="44px"
              fallbackKind="nas"
              className="size-11 shrink-0 rounded-lg border border-border/70"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-muted-foreground">
                <span className="truncate">{extra.baselineSpecLabel}</span>
                <Badge variant={sourceCpu.has_igpu ? "safe" : "neutral"} className="shrink-0 px-1.5 py-0 text-[10px]">
                  {sourceCpu.has_igpu ? extra.hasIgpuLabel : extra.noIgpuLabel}
                </Badge>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-foreground">
                <Cpu className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">{sourceCpu.name}</span>
              </div>
              <div className="spec-mono flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <HardDrive className="h-3 w-3" aria-hidden="true" />
                  {sourceNas.bays_35_sata > 0 ? `${String(sourceNas.bays_35_sata)}-Bay` : "All-Flash"}
                </span>
                <span>
                  {sourceNas.ram_official_max_gb}/{sourceCommRam}GB {formatRamType(sourceNas.ram_type)}
                </span>
                <span>{sourceNas.max_native_lan_gbps}GbE</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Existing HDD Model (Optional SMR Migration Risk Check [P2-5]) */}
        <section className="flex flex-col gap-2 border-t border-border pt-4">
          <label
            htmlFor="migration-existing-hdd"
            className="text-xs font-semibold tracking-wide text-foreground uppercase"
          >
            {existingHddLabel}
          </label>
          <Select
            id="migration-existing-hdd"
            value={existingHddId ?? ""}
            onChange={(event) => onChangeExistingHdd(event.target.value.length > 0 ? event.target.value : null)}
          >
            <option value="">{existingHddNone}</option>
            <optgroup label={extra.smrGroupLabel}>
              {smrHdds.map((hdd) => (
                <option key={hdd.id} value={hdd.id}>
                  {formatHddSelectLabel(hdd, true)}
                </option>
              ))}
            </optgroup>
            <optgroup label={extra.cmrGroupLabel}>
              {cmrHdds.map((hdd) => (
                <option key={hdd.id} value={hdd.id}>
                  {formatHddSelectLabel(hdd, false)}
                </option>
              ))}
            </optgroup>
          </Select>

          {isSelectedHddSmr ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-danger-accent bg-danger-bg px-2.5 py-2 text-[11px] leading-4 font-medium text-danger-fg"
            >
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{smrRiskWarning}</span>
            </div>
          ) : null}
        </section>

        {/* 3. Ecosystem Dependencies (7 Multi-Select) */}
        <section className="flex flex-col gap-2 border-t border-border pt-4">
          <span className="text-xs font-semibold tracking-wide text-foreground uppercase">
            {t("migration.dependenciesHeading")}
          </span>
          <div className="flex flex-col gap-1.5">
            {SYNOLOGY_ECOSYSTEM_DEPENDENCIES.map((dep) => {
              const checked = selectedDeps.has(dep);
              return (
                <button
                  key={dep}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => onToggleDependency(dep)}
                  className={cn(
                    "break-long-word flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs leading-4 transition-colors duration-150",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    checked
                      ? "border-brand bg-brand/8 font-semibold text-foreground"
                      : "border-input bg-card font-medium text-foreground hover:border-foreground/40",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                      checked
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-input bg-background text-transparent",
                    )}
                  >
                    <Check className="h-3 w-3" />
                  </span>
                  <span>{getDependencyLabel(locale, dep)}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Existing Data TB + Cold Backup + 007revad Script */}
        <section className="flex flex-col gap-3 border-t border-border pt-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="migration-data-tb" className="font-semibold text-foreground">
                {t("migration.dataVolumeLabel")}
              </label>
              <span className="spec-mono font-bold text-foreground">{state.existingDataTb} TB</span>
            </div>
            <Slider
              id="migration-data-tb"
              aria-label={t("migration.dataVolumeLabel")}
              min={0}
              max={120}
              step={2}
              value={Math.min(120, Math.max(0, state.existingDataTb))}
              onValueChange={onChangeDataTb}
            />
            <div className="spec-mono flex justify-between text-[10px] text-muted-foreground">
              <span>0 TB</span>
              <span>32 TB</span>
              <span>64 TB</span>
              <span>120 TB</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-background/70 p-2.5">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs leading-4 font-medium text-foreground">{t("migration.hasColdBackupLabel")}</span>
              <Switch
                checked={state.hasSpareBackupDrives}
                onCheckedChange={onToggleSpareDrives}
                label={t("migration.hasColdBackupLabel")}
              />
            </div>

            <div className="flex items-start justify-between gap-2 border-t border-border pt-2">
              <span className="text-xs leading-4 font-medium text-foreground">{t("migration.allowScriptLabel")}</span>
              <Switch
                checked={state.willingToRunScript}
                onCheckedChange={onToggleScript}
                label={t("migration.allowScriptLabel")}
              />
            </div>
          </div>
        </section>

        {/* 5. Target NAS Pickers (Stay vs Cross-Brand) */}
        <section className="flex flex-col gap-3 border-t border-border pt-4">
          {stayOptions.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="migration-stay-target"
                className="text-xs font-semibold tracking-wide text-foreground uppercase"
              >
                {extra.stayTargetLabel}
              </label>
              <Select
                id="migration-stay-target"
                value={activeStayId ?? ""}
                onChange={(event) => {
                  if (event.target.value.length > 0) {
                    onChangeStayTarget(event.target.value);
                  }
                }}
              >
                {stayOptions.map((nas) => (
                  <option key={nas.id} value={nas.id}>
                    {nas.full_name} ({nas.bays_35_sata > 0 ? `${String(nas.bays_35_sata)}-Bay` : "All-Flash"})
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold tracking-wide text-foreground uppercase">
              {extra.crossBrandTargetsLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeCrossBrandIds.map((id) => {
                const nas = crossBrandById.get(id);
                if (nas === undefined) {
                  return null;
                }
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    <span className="max-w-[180px] truncate">{nas.full_name}</span>
                    {activeCrossBrandIds.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${nas.full_name}`}
                        onClick={() => onRemoveCrossBrandTarget(id)}
                        className="rounded-full p-0.5 text-muted-foreground hover:bg-border/60 hover:text-foreground"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>

            {activeCrossBrandIds.length < 4 && availableCrossBrandToAdd.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <Select
                  aria-label={extra.addTargetPlaceholder}
                  value=""
                  onChange={(event) => {
                    if (event.target.value.length > 0) {
                      onAddCrossBrandTarget(event.target.value);
                    }
                  }}
                >
                  <option value="">{extra.addTargetPlaceholder}</option>
                  {availableCrossBrandToAdd.map((nas) => (
                    <option key={nas.id} value={nas.id}>
                      {nas.full_name} ({nas.bays_35_sata > 0 ? `${String(nas.bays_35_sata)}-Bay` : "All-Flash"})
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
