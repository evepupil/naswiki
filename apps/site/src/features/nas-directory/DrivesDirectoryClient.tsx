"use client";

import type { Locale, RefHdd } from "@homenas/catalog";
import { classifyDriveRecordingRisk, resolveRegionalPrice } from "@homenas/nas-core";
import { ArrowRight, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatCatalogPrice, getCatalogUiCopy } from "@/components/catalog";
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfidenceBadge,
  Input,
  PillGroup,
  Select,
  StatusBadge,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { hddById, refHdds } from "@/lib/catalog-data";
import { createTranslator, localeHref } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences-context";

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
        haystack: [hdd.brand, hdd.series, hdd.model_code, `${String(hdd.capacity_tb)}tb`, hdd.recording_tech]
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
      // Default: RAID-safe CMR first, then brand/series/capacity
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
      {/* Filters */}
      <Card variant="panel">
        <CardContent className="flex flex-col gap-4 pt-5">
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
              <Select
                id="hdd-idle-w"
                value={idlePower}
                onChange={(e) => setIdlePower(e.target.value as IdlePowerFilter)}
              >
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
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span className="spec-mono font-semibold text-foreground">
                {t("catalog.resultsCount", { count: filtered.length })}
              </span>
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="xs" onClick={clearFilters}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {t("catalog.clearFilters")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Drive Reference Table */}
      {filtered.length === 0 ? (
        <Card variant="panel">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-base font-semibold text-foreground">{ui.noMatchesTitle}</p>
            <p className="max-w-md text-sm text-muted-foreground">{ui.noMatchesHint}</p>
            <Button variant="brand" size="md" onClick={clearFilters}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t("catalog.clearFilters")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Table stickyFirstCol>
          <TableHeader>
            <TableRow>
              <TableHead>{t("catalog.colModel")}</TableHead>
              <TableHead>{t("catalog.colTech")}</TableHead>
              <TableHead className="text-right">{t("catalog.colCapacity")}</TableHead>
              <TableHead className="text-right">{t("catalog.colRpm")}</TableHead>
              <TableHead className="text-right">{t("catalog.colCache")}</TableHead>
              <TableHead>{t("catalog.colTler")}</TableHead>
              <TableHead className="text-right">{t("catalog.colPower")}</TableHead>
              <TableHead className="text-right">{t("catalog.colNoise")}</TableHead>
              <TableHead className="text-right">{t("catalog.colPrice")}</TableHead>
              <TableHead className="text-right">{t("confidence.label")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(({ hdd, risk, replacementId }) => {
              const priceStr = formatCatalogPrice(hdd, currency, locale);
              const detailHref = localeHref(locale, `/drives/${hdd.id}/`);

              return (
                <TableRow
                  key={hdd.id}
                  className={risk.isSmr || !risk.isRaidSafe ? "bg-danger-bg/35 hover:bg-danger-bg/55" : undefined}
                >
                  <TableCell className="min-w-[220px]">
                    <div className="flex flex-col gap-0.5">
                      <Link
                        href={detailHref}
                        className="break-long-word font-semibold text-foreground hover:text-brand hover:underline"
                      >
                        {hdd.brand} {hdd.series} {hdd.capacity_tb}TB
                      </Link>
                      <span className="spec-mono text-xs text-muted-foreground">{hdd.model_code}</span>
                      {(risk.isSmr || !risk.isRaidSafe) && (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold text-danger-fg">
                            {t("catalog.smrWarningInline")}
                          </span>
                          {replacementId !== null && (
                            <Link
                              href={localeHref(locale, `/drives/${replacementId}/`)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                            >
                              <span>{ui.drivesQuickCmrCta}</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    {risk.isSmr || !risk.isRaidSafe ? (
                      <StatusBadge status="danger" striped label={risk.isSmr ? "SMR" : t("status.blocked")} />
                    ) : (
                      <StatusBadge status="safe" label="CMR" />
                    )}
                  </TableCell>

                  <TableCell className="spec-mono text-right font-semibold whitespace-nowrap">
                    {hdd.capacity_tb} TB
                  </TableCell>
                  <TableCell className="spec-mono text-right whitespace-nowrap">{hdd.rpm}</TableCell>
                  <TableCell className="spec-mono text-right whitespace-nowrap text-muted-foreground">
                    {hdd.cache_mb} MB
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant={hdd.has_tler_erc ? "safe" : "caution"}>
                      {hdd.has_tler_erc ? t("detail.specYes") : t("detail.specNo")}
                    </Badge>
                  </TableCell>
                  <TableCell className="spec-mono text-right whitespace-nowrap">
                    {hdd.power_idle_w.toFixed(1)}W / {hdd.power_load_w.toFixed(1)}W
                  </TableCell>
                  <TableCell className="spec-mono text-right whitespace-nowrap text-muted-foreground">
                    {hdd.noise_idle_dba !== null ? `${hdd.noise_idle_dba.toFixed(0)} dBA` : "—"}
                  </TableCell>
                  <TableCell className="spec-mono text-right font-medium whitespace-nowrap">
                    {priceStr ?? "—"}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <ConfidenceBadge tier={hdd.confidence} label={t(`confidence.${hdd.confidence}`)} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
