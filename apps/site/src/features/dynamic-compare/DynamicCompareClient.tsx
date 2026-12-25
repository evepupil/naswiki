"use client";

import type { NasModel } from "@homenas/catalog";
import { ArrowRightLeft, Calculator, Check, Copy, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { ProductTile } from "@/components/catalog/ProductTile";
import {
  formatDriveLockStatus,
  formatHdrToneMappingTier,
  formatImmichAccel,
  formatNasFormFactor,
  formatRamFormFactor,
  formatRamType,
} from "@/components/catalog/format-helpers";
import {
  Badge,
  Button,
  ConfidenceBadge,
  Select,
  SourceCitationPopover,
  StatusBadge,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { brands, getBrandById, getCpuProfileById, getNasModelById, nasModels } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { usePreferences } from "@/lib/preferences-context";
import { formatTranscodeEngineBadge } from "./compare-pure";
import {
  DEFAULT_COMPARE_IDS,
  MAX_COMPARE_MODELS,
  evaluateNasForComparison,
  formatBaysSummary,
  formatExpansionProtocol,
  formatLanPorts,
  formatM2SlotCompact,
  formatNasPrice,
  formatNoisePair,
  formatPcieExpansionSlot,
  formatPowerTriplet,
  formatRamHeadline,
  type NasEvaluationBundle,
} from "./compare-helpers";

export interface DynamicCompareClientProps {
  readonly locale: Locale;
}

interface CompareRowSpec {
  readonly key: string;
  readonly label: string;
  readonly getSignature: (entry: NasEvaluationBundle) => string;
  readonly renderCell: (entry: NasEvaluationBundle) => ReactNode;
}

const DEFAULT_SNAPSHOT = DEFAULT_COMPARE_IDS.join(",");
let clientSnapshotCache: string | null = null;
let lastObservedSearch: string | null = null;
const compareStoreListeners = new Set<() => void>();

function notifyCompareStore(): void {
  for (const listener of compareStoreListeners) {
    listener();
  }
}

function parseModelsParamFromSearch(search: string): string | null {
  const params = new URLSearchParams(search);
  const raw = params.get("models");
  if (raw === null) {
    return null;
  }
  const validIds: string[] = [];
  for (const part of raw.split(",")) {
    const id = part.trim();
    if (id.length > 0 && !validIds.includes(id) && getNasModelById(id) !== undefined) {
      validIds.push(id);
      if (validIds.length >= MAX_COMPARE_MODELS) {
        break;
      }
    }
  }
  return validIds.join(",");
}

function getClientCompareSnapshot(): string {
  if (typeof window === "undefined") {
    return DEFAULT_SNAPSHOT;
  }
  const currentSearch = window.location.search;
  if (clientSnapshotCache === null || lastObservedSearch !== currentSearch) {
    lastObservedSearch = currentSearch;
    const fromUrl = parseModelsParamFromSearch(currentSearch);
    clientSnapshotCache = fromUrl !== null && fromUrl.length > 0 ? fromUrl : DEFAULT_SNAPSHOT;
  }
  return clientSnapshotCache;
}

function getServerCompareSnapshot(): string {
  return DEFAULT_SNAPSHOT;
}

function subscribeCompareStore(listener: () => void): () => void {
  compareStoreListeners.add(listener);
  if (typeof window !== "undefined") {
    const handlePopState = (): void => {
      lastObservedSearch = window.location.search;
      const fromUrl = parseModelsParamFromSearch(lastObservedSearch);
      clientSnapshotCache = fromUrl ?? DEFAULT_SNAPSHOT;
      notifyCompareStore();
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      compareStoreListeners.delete(listener);
      window.removeEventListener("popstate", handlePopState);
    };
  }
  return () => {
    compareStoreListeners.delete(listener);
  };
}

function setCompareStoreIds(nextIds: readonly string[]): void {
  const nextSnapshot = nextIds.join(",");
  clientSnapshotCache = nextSnapshot;
  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    if (nextIds.length > 0) {
      url.searchParams.set("models", nextSnapshot);
    } else {
      url.searchParams.delete("models");
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    lastObservedSearch = window.location.search;
  }
  notifyCompareStore();
}

export function DynamicCompareClient({ locale }: DynamicCompareClientProps) {
  const t = useMemo(() => createTranslator(locale), [locale]);
  const { currency } = usePreferences();

  const snapshot = useSyncExternalStore(subscribeCompareStore, getClientCompareSnapshot, getServerCompareSnapshot);
  const selectedIds = useMemo(() => (snapshot.length > 0 ? snapshot.split(",") : []), [snapshot]);
  const [pickerId, setPickerId] = useState<string>("");
  const [differencesOnly, setDifferencesOnly] = useState<boolean>(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  const updateSelectedIds = useCallback((updater: (prev: readonly string[]) => readonly string[]) => {
    const currentSnapshot = getClientCompareSnapshot();
    const currentIds = currentSnapshot.length > 0 ? currentSnapshot.split(",") : [];
    setCompareStoreIds(updater(currentIds));
  }, []);

  const isMaxReached = selectedIds.length >= MAX_COMPARE_MODELS;

  const groupedOptions = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    const byBrand = new Map<string, NasModel[]>();
    for (const model of nasModels) {
      if (selectedSet.has(model.id)) {
        continue;
      }
      const existing = byBrand.get(model.brand_id);
      if (existing !== undefined) {
        existing.push(model);
      } else {
        byBrand.set(model.brand_id, [model]);
      }
    }
    return brands
      .map((brand) => ({
        brand,
        models: (byBrand.get(brand.id) ?? []).slice().sort((a, b) => a.full_name.localeCompare(b.full_name)),
      }))
      .filter((group) => group.models.length > 0);
  }, [selectedIds]);

  const evaluated = useMemo<readonly NasEvaluationBundle[]>(() => {
    const list: NasEvaluationBundle[] = [];
    for (const id of selectedIds) {
      const nas = getNasModelById(id);
      if (nas !== undefined) {
        list.push(evaluateNasForComparison(nas));
      }
    }
    return list;
  }, [selectedIds]);

  const handleAddModel = useCallback(() => {
    if (isMaxReached || pickerId.length === 0) {
      return;
    }
    updateSelectedIds((prev) => {
      if (prev.length >= MAX_COMPARE_MODELS || prev.includes(pickerId)) {
        return prev;
      }
      return [...prev, pickerId];
    });
    setPickerId("");
  }, [isMaxReached, pickerId, updateSelectedIds]);

  const handleRemoveModel = useCallback(
    (id: string) => {
      updateSelectedIds((prev) => prev.filter((item) => item !== id));
    },
    [updateSelectedIds],
  );

  const handleClearAll = useCallback(() => {
    updateSelectedIds(() => []);
  }, [updateSelectedIds]);

  const handleCopyShareUrl = useCallback(async () => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      setCopyState("failed");
      window.setTimeout(() => setCopyState("idle"), 2000);
    }
  }, []);

  const rows = useMemo<readonly CompareRowSpec[]>(() => {
    return [
      {
        key: "bays",
        label: t("detail.specGroupStorage"),
        getSignature: (e) =>
          `${formatBaysSummary(e.nas)}|${e.nas.form_factor}|${String(e.nas.max_bays_with_expansion)}|${e.nas.expansion_port_protocol}`,
        renderCell: (e) => (
          <div className="flex flex-col gap-1">
            <span className="spec-mono font-medium text-foreground">{formatBaysSummary(e.nas)}</span>
            <span className="text-xs text-muted-foreground">
              {formatNasFormFactor(e.nas.form_factor)} · Max {e.nas.max_bays_with_expansion} ·{" "}
              {formatExpansionProtocol(e.nas.expansion_port_protocol, t)}
            </span>
          </div>
        ),
      },
      {
        key: "transcode",
        label: t("tco.rowTranscode"),
        getSignature: (e) =>
          `${e.nas.cpu_id}|${e.transcode?.status ?? "unknown"}|${String(e.transcode?.est4kStreams ?? 0)}`,
        renderCell: (e) => {
          const tc = e.transcode;
          const cpu = getCpuProfileById(e.nas.cpu_id);
          if (tc === null) {
            return <span className="text-muted-foreground">{e.nas.cpu_id}</span>;
          }
          const badge =
            cpu !== undefined
              ? formatTranscodeEngineBadge(cpu, locale)
              : {
                  engine: tc.transcodeEngine,
                  label: tc.hasIgpu ? `~${String(tc.est4kStreams)}× 4K iGPU` : t("status.blocked"),
                };
          return (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge status={tc.status} label={badge.label} striped={tc.status === "danger"} />
                {tc.av1DecodeSupported ? <Badge variant="neutral">AV1</Badge> : null}
              </div>
              <span className="break-long-word text-xs font-medium text-foreground">{tc.cpuName}</span>
              <span className="text-[11px] text-muted-foreground">
                {cpu !== undefined ? formatHdrToneMappingTier(cpu.hdr_tone_mapping_tier) : (tc.igpuName ?? "No iGPU")} ·{" "}
                {formatImmichAccel(tc.immichAccel)}
              </span>
            </div>
          );
        },
      },
      {
        key: "sata-lock",
        label: t("tco.rowSataLock"),
        getSignature: (e) => `${e.nas.sata_drive_lock_policy}|${e.driveLock.sata.versionBadge ?? ""}`,
        renderCell: (e) => (
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                status={e.driveLock.sata.status}
                label={formatDriveLockStatus(e.nas.sata_drive_lock_policy)}
                striped={e.driveLock.sata.status === "danger"}
              />
              {e.driveLock.sata.versionBadge !== null ? (
                <Badge variant="outline" className="spec-mono text-[11px]">
                  {e.driveLock.sata.versionBadge}
                </Badge>
              ) : null}
            </div>
            <p className="break-long-word text-[11px] leading-4 text-muted-foreground">{e.driveLock.sata.note}</p>
          </div>
        ),
      },
      {
        key: "m2-lock",
        label: t("tco.rowM2Lock"),
        getSignature: (e) => `${e.nas.m2_drive_lock_policy}|${String(e.driveLock.m2.scriptWorkaroundAvailable)}`,
        renderCell: (e) => (
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                status={e.driveLock.m2.status}
                label={formatDriveLockStatus(e.nas.m2_drive_lock_policy)}
                striped={e.driveLock.m2.status === "danger"}
              />
              {e.driveLock.m2.scriptWorkaroundAvailable ? (
                <Badge variant="outline" className="spec-mono text-[11px]">
                  007revad
                </Badge>
              ) : null}
            </div>
            <p className="break-long-word text-[11px] leading-4 text-muted-foreground">{e.driveLock.m2.note}</p>
          </div>
        ),
      },
      {
        key: "ram",
        label: t("tco.rowRamLimit"),
        getSignature: (e) =>
          `${String(e.nas.ram_stock_gb)}|${String(e.nas.ram_official_max_gb)}|${String(e.nas.ram_community_max_gb ?? "")}|${String(e.nas.ram_slots_total)}|${e.nas.ram_type}|${e.nas.ram_form_factor}|${String(e.nas.ram_ecc_supported)}`,
        renderCell: (e) => (
          <div className="flex flex-col gap-1">
            <span className="spec-mono font-semibold text-foreground">{formatRamHeadline(e.nas)}</span>
            <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              <span>
                {e.nas.ram_stock_gb} GB {formatRamType(e.nas.ram_type)} ({formatRamFormFactor(e.nas.ram_form_factor)})
              </span>
              <span>·</span>
              <span>{t("detail.ramSlotsTotal", { count: e.nas.ram_slots_total })}</span>
              {e.nas.ram_soldered_gb > 0 ? (
                <span>({t("detail.ramSoldered", { gb: e.nas.ram_soldered_gb })})</span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="neutral">{e.nas.ram_ecc_supported ? t("detail.ramEccYes") : t("detail.ramEccNo")}</Badge>
              <ConfidenceBadge tier={e.nas.ram_confidence} label={t(`confidence.${e.nas.ram_confidence}`)} />
            </div>
          </div>
        ),
      },
      {
        key: "m2-slots",
        label: t("tco.rowM2Lanes"),
        getSignature: (e) =>
          e.m2Slots
            .map(
              (s) =>
                `${String(s.slot_index)}:${s.interface_type}:${String(s.pcie_gen)}:${String(s.pcie_lanes)}:${String(s.effective_max_mbps)}`,
            )
            .join("|"),
        renderCell: (e) => {
          if (e.m2Slots.length === 0) {
            return <span className="text-muted-foreground">{t("missing.not_applicable")}</span>;
          }
          return (
            <div className="flex flex-col gap-1">
              {e.driveLock.m2SlotAnalysis.isAsymmetric ? (
                <StatusBadge status="caution" label={t("detail.m2AsymmetricWarning")} />
              ) : null}
              <ul className="flex flex-col gap-0.5 text-xs">
                {e.m2Slots.map((slot) => (
                  <li key={slot.id} className="spec-mono text-foreground">
                    {formatM2SlotCompact(slot)}
                  </li>
                ))}
              </ul>
            </div>
          );
        },
      },
      {
        key: "lan",
        label: t("tco.rowLan"),
        getSignature: (e) => `${formatLanPorts(e.nas)}|${e.nas.pcie_expansion_slot}`,
        renderCell: (e) => (
          <div className="flex flex-col gap-1">
            <span className="spec-mono font-medium text-foreground">{formatLanPorts(e.nas)}</span>
            <span className="text-xs text-muted-foreground">
              {t("detail.specPcieSlot")}: {formatPcieExpansionSlot(e.nas.pcie_expansion_slot)}
            </span>
          </div>
        ),
      },
      {
        key: "expansion",
        label: t("tco.rowExpansion"),
        getSignature: (e) => `${e.nas.expansion_port_protocol}|${e.nas.expansion_unit_models.join(",")}`,
        renderCell: (e) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-foreground">
              {formatExpansionProtocol(e.nas.expansion_port_protocol, t)}
            </span>
            {e.nas.expansion_unit_models.length > 0 ? (
              <span className="spec-mono text-xs text-muted-foreground">{e.nas.expansion_unit_models.join(", ")}</span>
            ) : null}
          </div>
        ),
      },
      {
        key: "os",
        label: t("detail.specOs"),
        getSignature: (e) => `${e.nas.os_name}|${String(e.nas.supports_third_party_os)}`,
        renderCell: (e) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-foreground">{e.nas.os_name}</span>
            <span className="text-xs text-muted-foreground">
              {t("detail.specThirdPartyOs")}:{" "}
              <strong className="font-medium text-foreground">
                {e.nas.supports_third_party_os ? t("detail.specThirdPartyYes") : t("detail.specThirdPartyNo")}
              </strong>
            </span>
          </div>
        ),
      },
      {
        key: "power",
        label: t("catalog.colPower"),
        getSignature: (e) =>
          `${String(e.nas.power_sleep_w)}|${String(e.nas.power_idle_w)}|${String(e.nas.power_load_w)}`,
        renderCell: (e) => (
          <div className="flex flex-col gap-1">
            <span className="spec-mono font-medium text-foreground">{formatPowerTriplet(e.nas, t)}</span>
            <span className="text-[11px] text-muted-foreground">
              {t("detail.specSleepW")} / {t("detail.specIdleW")} / {t("detail.specLoadW")}
              {e.nas.power_psu_w !== null ? ` · PSU ${String(e.nas.power_psu_w)} W` : ""}
            </span>
          </div>
        ),
      },
      {
        key: "noise",
        label: t("tco.rowNoise"),
        getSignature: (e) => `${String(e.nas.noise_idle_dba)}|${String(e.nas.noise_load_dba)}`,
        renderCell: (e) => <span className="spec-mono text-foreground">{formatNoisePair(e.nas, t)}</span>,
      },
      {
        key: "price",
        label: t("catalog.colPrice"),
        getSignature: (e) => `${String(e.nas.msrp_usd)}|${String(e.nas.msrp_eur)}|${String(e.nas.msrp_jpy)}`,
        renderCell: (e) => (
          <span className="spec-mono text-base font-semibold text-foreground">
            {formatNasPrice(e.nas, currency, locale)}
          </span>
        ),
      },
      {
        key: "provenance",
        label: t("confidence.label"),
        getSignature: (e) => `${e.nas.confidence}|${e.nas.verified_date}`,
        renderCell: (e) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <ConfidenceBadge tier={e.nas.confidence} label={t(`confidence.${e.nas.confidence}`)} />
            <SourceCitationPopover
              sourceUrl={e.nas.source_urls[0] ?? e.nas.official_product_url}
              verifiedDate={e.nas.verified_date}
              confidence={e.nas.confidence}
              confidenceLabel={t(`confidence.${e.nas.confidence}`)}
              policyVersion={e.nas.drive_lock_min_os_ver}
              note={e.nas.notes}
              titleLabel={t("confidence.sourcePopoverTitle")}
              verifiedLabel={t("confidence.verifiedDate", { date: e.nas.verified_date })}
              openSourceLabel={t("confidence.openSource")}
            />
          </div>
        ),
      },
    ];
  }, [currency, locale, t]);

  const { visibleRows, hiddenCount } = useMemo(() => {
    if (!differencesOnly || evaluated.length < 2) {
      return { visibleRows: rows, hiddenCount: 0 };
    }
    const filtered = rows.filter((row) => {
      const signatures = new Set(evaluated.map((entry) => row.getSignature(entry)));
      return signatures.size > 1;
    });
    return { visibleRows: filtered, hiddenCount: rows.length - filtered.length };
  }, [differencesOnly, evaluated, rows]);

  const firstNas = evaluated[0]?.nas;
  const secondNas = evaluated[1]?.nas;
  const tcoHref =
    firstNas !== undefined && secondNas !== undefined
      ? localeHref(
          locale,
          `/tco-calculator/?a=${encodeURIComponent(firstNas.id)}&b=${encodeURIComponent(secondNas.id)}`,
        )
      : localeHref(locale, "/tco-calculator/");

  return (
    <div className="flex flex-col gap-6">
      {/* Control Toolbar Card */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="compare-model-select" className="text-xs font-medium text-muted-foreground">
                {t("compare.addModel")} ({selectedIds.length}/{MAX_COMPARE_MODELS})
              </label>
              <Select
                id="compare-model-select"
                value={pickerId}
                disabled={isMaxReached}
                onChange={(event) => setPickerId(event.target.value)}
              >
                <option value="">{t("catalog.filterSearch")}...</option>
                {groupedOptions.map((group) => (
                  <optgroup key={group.brand.id} label={group.brand.name}>
                    {group.models.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.full_name} ({model.bays_35_sata > 0 ? `${String(model.bays_35_sata)}-Bay` : "All-Flash"})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </div>
            <Button variant="primary" disabled={isMaxReached || pickerId.length === 0} onClick={handleAddModel}>
              <Plus className="size-4" aria-hidden="true" />
              {t("compare.addModel")}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <Switch
                checked={differencesOnly}
                onCheckedChange={setDifferencesOnly}
                label={t("compare.differencesOnly")}
              />
              <span>{t("compare.differencesOnly")}</span>
            </label>

            <Button variant="outline" size="sm" onClick={() => void handleCopyShareUrl()}>
              {copyState === "copied" ? (
                <Check className="size-3.5 text-safe-fg" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              <span>
                {copyState === "copied"
                  ? t("shell.copied")
                  : copyState === "failed"
                    ? t("shell.copyFailed")
                    : t("compare.shareUrl")}
              </span>
            </Button>

            {evaluated.length >= 2 ? (
              <Link
                href={tcoHref}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-[var(--shadow-pill)] transition-[filter] duration-150 hover:brightness-92"
              >
                <Calculator className="size-3.5" aria-hidden="true" />
                <span>{t("compare.openInTco")}</span>
              </Link>
            ) : null}

            {selectedIds.length > 0 ? (
              <Button variant="ghost" size="sm" onClick={handleClearAll}>
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>{t("compare.clearAll")}</span>
              </Button>
            ) : null}
          </div>
        </div>

        {isMaxReached ? (
          <div className="rounded-lg border border-dashed border-input bg-secondary/60 px-3.5 py-2 text-xs font-medium text-muted-foreground">
            {t("compare.maxReached")}
          </div>
        ) : null}

        {/* Selected Model Pills */}
        {evaluated.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {evaluated.map((entry) => (
              <span
                key={entry.nas.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-foreground"
              >
                <span>{entry.nas.full_name}</span>
                <button
                  type="button"
                  aria-label={`${t("compare.removeModel")} ${entry.nas.full_name}`}
                  onClick={() => handleRemoveModel(entry.nas.id)}
                  className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            ))}
            {differencesOnly && hiddenCount > 0 ? (
              <Badge variant="outline" className="spec-mono">
                -{hiddenCount}
              </Badge>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Comparison Matrix or Empty State */}
      {evaluated.length < 2 ? (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-2 text-foreground">
            <ArrowRightLeft className="size-5" aria-hidden="true" />
            <h2 className="text-base font-semibold">{t("compare.emptyTitle")}</h2>
          </div>
          <p className="text-sm text-muted-foreground">{t("compare.emptyDesc")}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => updateSelectedIds(() => [...DEFAULT_COMPARE_IDS])}>
              UGREEN DXP4800 Plus vs Synology DS925+
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                updateSelectedIds(() => [
                  "synology-ds923-plus",
                  "synology-ds925-plus",
                  "ugreen-dxp4800-plus",
                  "terramaster-f4-424-pro",
                ])
              }
            >
              4-Bay Flagship 4-Way Matrix
            </Button>
          </div>
        </div>
      ) : (
        <Table stickyFirstCol>
          <TableHeader>
            <TableRow className="bg-card hover:bg-transparent">
              <TableHead className="w-[170px] min-w-[140px] align-top pt-4">{t("catalog.colModel")}</TableHead>
              {evaluated.map((entry) => {
                const brand = getBrandById(entry.nas.brand_id);
                return (
                  <TableHead key={entry.nas.id} className="min-w-[230px] align-top whitespace-normal py-4">
                    <div className="flex flex-col gap-3">
                      <div className="relative">
                        <Link href={localeHref(locale, `/nas/${entry.nas.id}/`)} className="block">
                          <ProductTile
                            image={getNasImage(entry.nas.id)}
                            fit="contain"
                            alt={entry.nas.full_name}
                            sizes="(min-width: 1024px) 220px, 45vw"
                            fallbackLabel={entry.nas.model_name}
                            fallbackKind="nas"
                            className="aspect-[4/3] w-full rounded-xl border border-border"
                          />
                        </Link>
                        <button
                          type="button"
                          aria-label={`${t("compare.removeModel")} ${entry.nas.full_name}`}
                          onClick={() => handleRemoveModel(entry.nas.id)}
                          className="absolute top-2 right-2 grid size-7 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:text-foreground"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex flex-col gap-0.5">
                        {brand !== undefined ? (
                          <Link
                            href={localeHref(locale, `/brands/${brand.id}/`)}
                            className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                          >
                            {brand.name}
                          </Link>
                        ) : null}
                        <Link
                          href={localeHref(locale, `/nas/${entry.nas.id}/`)}
                          className="break-long-word text-[15px] leading-5 font-semibold text-foreground hover:underline"
                        >
                          {entry.nas.full_name}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="spec-mono">{entry.nas.release_year}</span>
                          <span>·</span>
                          <span className="spec-mono font-semibold text-foreground">
                            {formatNasPrice(entry.nas, currency, locale)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow key={row.key}>
                <TableCell className="text-xs font-semibold text-muted-foreground">{row.label}</TableCell>
                {evaluated.map((entry) => (
                  <TableCell key={`${row.key}-${entry.nas.id}`} className="align-top">
                    {row.renderCell(entry)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
