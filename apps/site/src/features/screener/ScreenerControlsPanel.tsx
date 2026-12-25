"use client";

import { formatCurrency, type CurrencyCode } from "@homenas/catalog";
import type {
  DriveFreedomPolicy,
  NetworkRequirement,
  NoisePreset,
  ScreenerConstraints,
  StorageTypeFilter,
} from "@homenas/nas-core";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, PillGroup, Slider, Switch } from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, getLocaleMeta, type Locale } from "@/lib/i18n";
import { tWithFallback } from "../shared/t-fallback";
import { getScreenerExtraCopy } from "./screener-copy";

export interface ScreenerControlsPanelProps {
  readonly locale: Locale;
  readonly constraints: ScreenerConstraints;
  readonly currency: CurrencyCode;
  readonly onChange: (patch: Partial<ScreenerConstraints>) => void;
  readonly onReset: () => void;
}

type StreamBucket = "0" | "1" | "2" | "4";
type RamBucket = "4" | "8" | "16" | "32" | "64";
type BayPreset = "all" | "2" | "4" | "6" | "8plus";

function toStreamBucket(streams: number): StreamBucket {
  if (streams <= 0) {
    return "0";
  }
  if (streams === 1) {
    return "1";
  }
  if (streams <= 3) {
    return "2";
  }
  return "4";
}

function toRamBucket(minRamGb: number | undefined): RamBucket {
  const val = minRamGb ?? 8;
  if (val <= 4) {
    return "4";
  }
  if (val <= 8) {
    return "8";
  }
  if (val <= 16) {
    return "16";
  }
  if (val <= 32) {
    return "32";
  }
  return "64";
}

function toBayPreset(minBays: number | undefined, maxBays: number | undefined): BayPreset {
  const min = minBays ?? 0;
  const max = maxBays ?? 24;
  if (min === 2 && max === 2) {
    return "2";
  }
  if (min === 4 && max === 4) {
    return "4";
  }
  if (min === 6 && max === 6) {
    return "6";
  }
  if (min >= 8) {
    return "8plus";
  }
  return "all";
}

function getBudgetSliderConfig(currency: CurrencyCode): {
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly defaultCap: number;
} {
  switch (currency) {
    case "JPY":
      return { min: 30000, max: 350000, step: 10000, defaultCap: 120000 };
    case "EUR":
      return { min: 200, max: 2400, step: 50, defaultCap: 800 };
    case "GBP":
      return { min: 200, max: 2200, step: 50, defaultCap: 700 };
    default:
      return { min: 200, max: 2500, step: 50, defaultCap: 850 };
  }
}

export function ScreenerControlsPanel({
  locale,
  constraints,
  currency,
  onChange,
  onReset,
}: ScreenerControlsPanelProps) {
  const t = createTranslator(locale);
  const extra = getScreenerExtraCopy(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;

  const streamBucket = toStreamBucket(constraints.required4kStreams);
  const ramBucket = toRamBucket(constraints.minRamGb);
  const bayPreset = toBayPreset(constraints.minBays, constraints.maxBays);
  const storageType: StorageTypeFilter = constraints.storageType ?? "any";
  const budgetCfg = getBudgetSliderConfig(currency);
  const hasBudgetCap = constraints.maxBudget !== undefined && constraints.maxBudget !== null;
  const activeBudgetVal =
    hasBudgetCap && constraints.maxBudget !== null && constraints.maxBudget !== undefined
      ? Math.min(budgetCfg.max, Math.max(budgetCfg.min, constraints.maxBudget))
      : budgetCfg.defaultCap;

  const driveFreedomOptions: readonly {
    readonly value: DriveFreedomPolicy;
    readonly label: string;
  }[] = [
    { value: "allow_vendor_lock", label: t("screener.lockAllowVendor") },
    { value: "require_open_sata", label: t("screener.lockRequireOpenSata") },
    { value: "require_open_m2_no_script", label: t("screener.lockRequireOpenM2NoScript") },
  ];

  const handleBayPresetChange = (preset: BayPreset): void => {
    switch (preset) {
      case "all":
        onChange({ minBays: 0, maxBays: 24 });
        return;
      case "2":
        onChange({ minBays: 2, maxBays: 2 });
        return;
      case "4":
        onChange({ minBays: 4, maxBays: 4 });
        return;
      case "6":
        onChange({ minBays: 6, maxBays: 6 });
        return;
      case "8plus":
        onChange({ minBays: 8, maxBays: 24 });
        return;
    }
  };

  const handleStorageTypeChange = (nextType: StorageTypeFilter): void => {
    if (nextType === "all_flash") {
      onChange({ storageType: nextType, minBays: 0, maxBays: 24 });
      return;
    }
    onChange({ storageType: nextType });
  };

  const storageTypeLabel = tWithFallback(t, locale, "screener.storageTypeLabel", extra.storageTypeLabel);
  const storageAllLabel = tWithFallback(t, locale, "screener.storageAll", extra.storageAll);
  const storageHddHybridLabel = tWithFallback(t, locale, "screener.storageHddHybrid", extra.storageHddHybrid);
  const storageAllFlashLabel = tWithFallback(t, locale, "screener.storageAllFlash", extra.storageAllFlash);
  const baysAnyLabel = tWithFallback(t, locale, "screener.baysAny", extra.baysAny);

  return (
    <Card variant="panel" className="w-full lg:w-[300px] lg:shrink-0">
      <CardHeader className="flex-row items-center justify-between border-b border-border pb-3.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
          <CardTitle className="text-[16px] leading-6">{t("screener.filtersHeading")}</CardTitle>
        </div>
        <Button variant="ghost" size="xs" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t("shell.reset")}
        </Button>
      </CardHeader>

      <CardContent className="flex flex-col gap-5 pt-4">
        {/* 1. Storage Form & Bays */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold tracking-wide text-foreground uppercase">{storageTypeLabel}</label>
            <PillGroup<StorageTypeFilter>
              ariaLabel={storageTypeLabel}
              value={storageType}
              onValueChange={handleStorageTypeChange}
              size="sm"
              options={[
                { value: "any", label: storageAllLabel },
                { value: "hdd", label: storageHddHybridLabel },
                { value: "all_flash", label: storageAllFlashLabel },
              ]}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold tracking-wide text-foreground uppercase">
              {t("screener.baysLabel")}
            </label>
            <PillGroup<BayPreset>
              ariaLabel={t("screener.baysLabel")}
              value={bayPreset}
              onValueChange={handleBayPresetChange}
              size="sm"
              options={[
                { value: "all", label: baysAnyLabel },
                { value: "2", label: extra.bayPreset2 },
                { value: "4", label: extra.bayPreset4 },
                { value: "6", label: extra.bayPreset6 },
                { value: "8plus", label: extra.bayPreset8Plus },
              ]}
            />
          </div>
        </section>

        {/* 2. 4K Transcoding */}
        <section className="flex flex-col gap-2.5 border-t border-border pt-4">
          <label className="text-xs font-semibold tracking-wide text-foreground uppercase">
            {t("screener.transcodeLabel")}
          </label>
          <PillGroup<StreamBucket>
            ariaLabel={t("screener.transcodeLabel")}
            value={streamBucket}
            onValueChange={(val) => onChange({ required4kStreams: Number(val) })}
            size="sm"
            options={[
              { value: "0", label: t("screener.stream0") },
              { value: "1", label: t("screener.stream1") },
              { value: "2", label: t("screener.stream2to3") },
              { value: "4", label: t("screener.stream4plus") },
            ]}
          />

          <div className="mt-1 flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-background/70 p-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground">{t("screener.subtitleBurnIn")}</div>
                <div className="text-[11px] leading-4 text-muted-foreground">{t("screener.subtitleBurnInHint")}</div>
              </div>
              <Switch
                checked={constraints.requiresSubtitleBurnIn === true}
                onCheckedChange={(checked) => onChange({ requiresSubtitleBurnIn: checked })}
                label={t("screener.subtitleBurnIn")}
              />
            </div>

            <div className="flex items-start justify-between gap-2 border-t border-border pt-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground">{t("screener.requireAv1")}</div>
                <div className="text-[11px] leading-4 text-muted-foreground">{t("screener.requireAv1Hint")}</div>
              </div>
              <Switch
                checked={constraints.requiresAv1Decode === true}
                onCheckedChange={(checked) => onChange({ requiresAv1Decode: checked })}
                label={t("screener.requireAv1")}
              />
            </div>
          </div>
          <p className="text-[11px] leading-4 text-muted-foreground">{t("screener.plexNote")}</p>
        </section>

        {/* 3. RAM, Immich AI, Docker/VM & ECC */}
        <section className="flex flex-col gap-2.5 border-t border-border pt-4">
          <label className="text-xs font-semibold tracking-wide text-foreground uppercase">
            {t("screener.ramWorkloadLabel")}
          </label>
          <PillGroup<RamBucket>
            ariaLabel={t("screener.ramMinGb")}
            value={ramBucket}
            onValueChange={(val) => onChange({ minRamGb: Number(val) })}
            size="sm"
            options={[
              { value: "4", label: "4 GB" },
              { value: "8", label: "8 GB" },
              { value: "16", label: "16 GB" },
              { value: "32", label: "32 GB" },
              { value: "64", label: "64 GB" },
            ]}
          />

          <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-background/70 p-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground">{extra.immichAiLabel}</div>
                <div className="text-[11px] leading-4 text-muted-foreground">{extra.immichAiHint}</div>
              </div>
              <Switch
                checked={constraints.requiresImmichAi === true}
                onCheckedChange={(checked) => onChange({ requiresImmichAi: checked })}
                label={extra.immichAiLabel}
              />
            </div>

            <div className="flex items-start justify-between gap-2 border-t border-border pt-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground">{extra.heavyVmLabel}</div>
                <div className="text-[11px] leading-4 text-muted-foreground">{extra.heavyVmHint}</div>
              </div>
              <Switch
                checked={constraints.heavyDockerOrVm === true}
                onCheckedChange={(checked) => onChange({ heavyDockerOrVm: checked })}
                label={extra.heavyVmLabel}
              />
            </div>

            <div className="flex items-start justify-between gap-2 border-t border-border pt-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground">{t("screener.ramUseCommunity")}</div>
              </div>
              <Switch
                checked={constraints.allowUnofficialRam !== false}
                onCheckedChange={(checked) => onChange({ allowUnofficialRam: checked })}
                label={t("screener.ramUseCommunity")}
              />
            </div>

            <div className="flex items-start justify-between gap-2 border-t border-border pt-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground">{extra.requireEccLabel}</div>
                <div className="text-[11px] leading-4 text-muted-foreground">{extra.requireEccHint}</div>
              </div>
              <Switch
                checked={constraints.requireEccRam === true}
                onCheckedChange={(checked) => onChange({ requireEccRam: checked })}
                label={extra.requireEccLabel}
              />
            </div>
          </div>
        </section>

        {/* 4. Drive Freedom Redline */}
        <section className="flex flex-col gap-2.5 border-t border-border pt-4">
          <label className="text-xs font-semibold tracking-wide text-foreground uppercase">
            {t("screener.driveLockLabel")}
          </label>
          <div role="radiogroup" aria-label={t("screener.driveLockLabel")} className="flex flex-col gap-1.5">
            {driveFreedomOptions.map((option) => {
              const isSelected = constraints.driveFreedom === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChange({ driveFreedom: option.value })}
                  className={cn(
                    "break-long-word flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs leading-4 transition-colors duration-150",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isSelected
                      ? "border-brand bg-brand/10 font-semibold text-brand"
                      : "border-input bg-card font-medium text-foreground hover:border-brand",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 rounded-full border",
                      isSelected ? "border-brand bg-brand" : "border-input bg-background",
                    )}
                  />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>

          {constraints.driveFreedom !== "allow_vendor_lock" && (
            <div className="flex items-start justify-between gap-2 rounded-[var(--radius-card)] border border-border bg-background/70 p-2.5">
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground">{extra.allowScriptLabel}</div>
                <div className="text-[11px] leading-4 text-muted-foreground">{extra.allowScriptHint}</div>
              </div>
              <Switch
                checked={constraints.allowDriveLockScript === true}
                onCheckedChange={(checked) => onChange({ allowDriveLockScript: checked })}
                label={extra.allowScriptLabel}
              />
            </div>
          )}
        </section>

        {/* 5. Minimum Networking */}
        <section className="flex flex-col gap-2 border-t border-border pt-4">
          <label className="text-xs font-semibold tracking-wide text-foreground uppercase">
            {t("screener.minLanLabel")}
          </label>
          <PillGroup<NetworkRequirement>
            ariaLabel={t("screener.minLanLabel")}
            value={constraints.minNetwork}
            onValueChange={(val) => onChange({ minNetwork: val })}
            size="sm"
            options={[
              { value: "1g", label: t("screener.lan1g") },
              { value: "2.5g", label: t("screener.lan25g") },
              { value: "10g_or_pcie", label: extra.lan10gOrPcie },
              { value: "10g_native", label: extra.lan10gNative },
            ]}
          />
        </section>

        {/* 6. Idle Noise Limit */}
        <section className="flex flex-col gap-2 border-t border-border pt-4">
          <label className="text-xs font-semibold tracking-wide text-foreground uppercase">
            {t("screener.noiseLabel")}
          </label>
          <PillGroup<NoisePreset>
            ariaLabel={t("screener.noiseLabel")}
            value={constraints.noisePreset ?? "unlimited"}
            onValueChange={(val) => onChange({ noisePreset: val })}
            size="sm"
            options={[
              { value: "bedroom", label: t("screener.noiseBedroom") },
              { value: "living_room", label: t("screener.noiseLiving") },
              { value: "unlimited", label: t("screener.noiseAny") },
            ]}
          />
        </section>

        {/* 7. Chassis Budget */}
        <section className="flex flex-col gap-3 border-t border-border pt-4">
          <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-background/70 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">{t("screener.budgetLabel")}</span>
              <Switch
                checked={hasBudgetCap}
                onCheckedChange={(checked) =>
                  onChange({
                    maxBudget: checked ? budgetCfg.defaultCap : null,
                    budgetCurrency: currency,
                  })
                }
                label={extra.budgetEnable}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {hasBudgetCap ? extra.budgetMaxHint : t("screener.budgetAny")}
              </span>
              <span className="spec-mono font-semibold text-foreground">
                {hasBudgetCap
                  ? formatCurrency(activeBudgetVal, currency, { locale: bcp47, maximumFractionDigits: 0 })
                  : t("screener.budgetAny")}
              </span>
            </div>

            {hasBudgetCap && (
              <Slider
                aria-label={t("screener.budgetLabel")}
                min={budgetCfg.min}
                max={budgetCfg.max}
                step={budgetCfg.step}
                value={activeBudgetVal}
                onValueChange={(val) => onChange({ maxBudget: val, budgetCurrency: currency })}
              />
            )}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
