import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { CatalogCoreBundleSchema, type CatalogCoreBundle } from "@homenas/catalog";
import type { SiteBrandMarkMeta, SiteMediaManifest } from "../exporter/image-pipeline.js";
import type { OutputGateIssue } from "./verify-output.js";

export const CORE_MEDIA_BRANDS = ["synology", "qnap", "ugreen", "terramaster", "asustor", "ubiquiti"] as const;
export const DEFAULT_MIN_TOTAL_NAS_COVERAGE = 0.85;
export const DEFAULT_MIN_CURRENT_NAS_COVERAGE = 0.85;
export const DEFAULT_MIN_CORE_BRAND_CURRENT_COVERAGE = 1.0;
export const DEFAULT_MIN_BRAND_MARKS_COUNT = 12;

export interface VerifyMediaCoverageOptions {
  readonly publicDir: string;
  readonly manifestPath?: string;
  readonly manifest?: SiteMediaManifest;
  readonly catalogCorePath?: string;
  readonly bundle?: CatalogCoreBundle;
  readonly minTotalNasCoverage?: number;
  readonly minCurrentNasCoverage?: number;
  readonly coreBrands?: readonly string[];
  readonly minCoreBrandCurrentCoverage?: number;
  readonly minBrandMarksCount?: number;
}

export interface CoreBrandCoverageStat {
  readonly totalCurrent: number;
  readonly coveredCurrent: number;
  readonly coverage: number;
  readonly missingIds: readonly string[];
}

export interface MediaCoverageStats {
  readonly totalNas: number;
  readonly coveredNas: number;
  readonly totalNasCoverage: number;
  readonly currentNas: number;
  readonly coveredCurrentNas: number;
  readonly currentNasCoverage: number;
  readonly coreBrandStats: Readonly<Record<string, CoreBrandCoverageStat>>;
  readonly totalBrands: number;
  readonly brandsWithMarks: number;
  readonly totalHdds: number;
  readonly coveredHdds: number;
  readonly checkedFiles: number;
  readonly missingFiles: number;
}

export interface VerifyMediaCoverageResult {
  readonly ok: boolean;
  readonly stats: MediaCoverageStats;
  readonly errors: readonly OutputGateIssue[];
  readonly warnings: readonly OutputGateIssue[];
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseMediaManifest(raw: unknown): SiteMediaManifest | null {
  if (!isObjectRecord(raw)) {
    return null;
  }
  if (raw["schema_version"] !== 1) {
    return null;
  }
  if (!isObjectRecord(raw["nas"]) || !isObjectRecord(raw["hdds"]) || !isObjectRecord(raw["brands"])) {
    return null;
  }
  return raw as unknown as SiteMediaManifest;
}

function formatPct(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`;
}

function emptyStats(): MediaCoverageStats {
  return {
    totalNas: 0,
    coveredNas: 0,
    totalNasCoverage: 0,
    currentNas: 0,
    coveredCurrentNas: 0,
    currentNasCoverage: 0,
    coreBrandStats: {},
    totalBrands: 0,
    brandsWithMarks: 0,
    totalHdds: 0,
    coveredHdds: 0,
    checkedFiles: 0,
    missingFiles: 0,
  };
}

/**
 * Hard build-time real-image coverage gate:
 * 1. Every `src` registered in `media-manifest.json` must physically exist under `publicDir` with size > 0.
 * 2. Total NAS coverage >= 85%, and `status === "current"` NAS coverage >= 85%.
 * 3. Core 6 brands (synology, qnap, ugreen, terramaster, asustor, ubiquiti) `status === "current"` coverage = 100%.
 * 4. At least 12 brands have a real exported `logo` or `icon` under `brand-marks/`.
 */
export function verifyMediaCoverage(options: VerifyMediaCoverageOptions): VerifyMediaCoverageResult {
  const publicDir = resolve(options.publicDir);
  const minTotalNasCoverage = options.minTotalNasCoverage ?? DEFAULT_MIN_TOTAL_NAS_COVERAGE;
  const minCurrentNasCoverage = options.minCurrentNasCoverage ?? DEFAULT_MIN_CURRENT_NAS_COVERAGE;
  const coreBrands = options.coreBrands ?? CORE_MEDIA_BRANDS;
  const minCoreBrandCurrentCoverage = options.minCoreBrandCurrentCoverage ?? DEFAULT_MIN_CORE_BRAND_CURRENT_COVERAGE;
  const minBrandMarksCount = options.minBrandMarksCount ?? DEFAULT_MIN_BRAND_MARKS_COUNT;

  const issues: OutputGateIssue[] = [];

  // Load CatalogCoreBundle
  let bundle: CatalogCoreBundle | null = options.bundle ?? null;
  if (bundle === null) {
    if (options.catalogCorePath === undefined) {
      issues.push({
        severity: "error",
        path: "catalog-core.json",
        rule: "media-catalog-missing",
        message: "Neither bundle nor catalogCorePath was provided to verifyMediaCoverage.",
      });
      return { ok: false, stats: emptyStats(), errors: issues, warnings: [] };
    }
    const corePath = resolve(options.catalogCorePath);
    if (!existsSync(corePath)) {
      issues.push({
        severity: "error",
        path: corePath,
        rule: "media-catalog-missing",
        message: `catalog-core.json not found at ${corePath}.`,
      });
      return { ok: false, stats: emptyStats(), errors: issues, warnings: [] };
    }
    try {
      bundle = CatalogCoreBundleSchema.parse(JSON.parse(readFileSync(corePath, "utf8")) as unknown);
    } catch (error) {
      issues.push({
        severity: "error",
        path: corePath,
        rule: "media-catalog-invalid",
        message: `Failed to parse catalog-core.json: ${error instanceof Error ? error.message : String(error)}`,
      });
      return { ok: false, stats: emptyStats(), errors: issues, warnings: [] };
    }
  }

  // Load SiteMediaManifest
  let manifest: SiteMediaManifest | null = options.manifest ?? null;
  if (manifest === null) {
    if (options.manifestPath === undefined) {
      issues.push({
        severity: "error",
        path: "media-manifest.json",
        rule: "media-manifest-missing",
        message: "Neither manifest nor manifestPath was provided to verifyMediaCoverage.",
      });
      return { ok: false, stats: emptyStats(), errors: issues, warnings: [] };
    }
    const resolvedManifest = resolve(options.manifestPath);
    if (!existsSync(resolvedManifest)) {
      issues.push({
        severity: "error",
        path: resolvedManifest,
        rule: "media-manifest-missing",
        message: `media-manifest.json not found at ${resolvedManifest}. Run 'pnpm wiki media-ingest && pnpm wiki export' first.`,
      });
      return { ok: false, stats: emptyStats(), errors: issues, warnings: [] };
    }
    try {
      const parsed = parseMediaManifest(JSON.parse(readFileSync(resolvedManifest, "utf8")) as unknown);
      if (parsed === null) {
        issues.push({
          severity: "error",
          path: resolvedManifest,
          rule: "media-manifest-invalid",
          message: "media-manifest.json does not match required schema_version=1 structure ({ nas, hdds, brands }).",
        });
        return { ok: false, stats: emptyStats(), errors: issues, warnings: [] };
      }
      manifest = parsed;
    } catch (error) {
      issues.push({
        severity: "error",
        path: resolvedManifest,
        rule: "media-manifest-invalid",
        message: `Failed to parse media-manifest.json: ${error instanceof Error ? error.message : String(error)}`,
      });
      return { ok: false, stats: emptyStats(), errors: issues, warnings: [] };
    }
  }

  let checkedFiles = 0;
  let missingFiles = 0;

  const verifyFileExistsNonEmpty = (src: string, label: string): boolean => {
    checkedFiles += 1;
    const rel = src.replace(/^\/+/, "");
    if (rel.length === 0) {
      missingFiles += 1;
      issues.push({
        severity: "error",
        path: label,
        rule: "media-file-missing",
        message: `Empty src path registered for ${label}.`,
      });
      return false;
    }
    const absPath = join(publicDir, rel);
    if (!existsSync(absPath) || !statSync(absPath).isFile()) {
      missingFiles += 1;
      issues.push({
        severity: "error",
        path: src,
        rule: "media-file-missing",
        message: `Registered media file for ${label} does not exist at ${absPath}.`,
      });
      return false;
    }
    if (statSync(absPath).size <= 0) {
      missingFiles += 1;
      issues.push({
        severity: "error",
        path: src,
        rule: "media-file-empty",
        message: `Registered media file for ${label} is 0 bytes at ${absPath}.`,
      });
      return false;
    }
    return true;
  };

  // 1. Validate every registered file on disk
  const validNasIds = new Set<string>();
  for (const [nasId, entry] of Object.entries(manifest.nas)) {
    if (verifyFileExistsNonEmpty(entry.src, `nas:${nasId}`)) {
      validNasIds.add(nasId);
    }
  }

  const validHddIds = new Set<string>();
  for (const [hddId, entry] of Object.entries(manifest.hdds)) {
    if (verifyFileExistsNonEmpty(entry.src, `hdd:${hddId}`)) {
      validHddIds.add(hddId);
    }
  }

  const validBrandMarkIds = new Set<string>();
  const isMarkValid = (mark: SiteBrandMarkMeta | undefined, label: string): boolean => {
    if (mark === undefined) {
      return false;
    }
    return verifyFileExistsNonEmpty(mark.src, label);
  };
  for (const [brandId, entry] of Object.entries(manifest.brands)) {
    const logoValid = isMarkValid(entry.logo, `brand:${brandId}:logo`);
    const iconValid = isMarkValid(entry.icon, `brand:${brandId}:icon`);
    if (logoValid || iconValid) {
      validBrandMarkIds.add(brandId);
    }
  }

  // 2. Compute NAS total & current coverage
  const totalNas = bundle.nas_models.length;
  const coveredNas = bundle.nas_models.filter((n) => validNasIds.has(n.id)).length;
  const totalNasCoverage = totalNas > 0 ? coveredNas / totalNas : 1;

  const currentNasModels = bundle.nas_models.filter((n) => n.status === "current");
  const currentNas = currentNasModels.length;
  const coveredCurrentNas = currentNasModels.filter((n) => validNasIds.has(n.id)).length;
  const currentNasCoverage = currentNas > 0 ? coveredCurrentNas / currentNas : 1;

  if (totalNas > 0 && totalNasCoverage < minTotalNasCoverage) {
    issues.push({
      severity: "error",
      path: "media-manifest.json",
      rule: "media-nas-total-coverage",
      message: `Total NAS real-image coverage is ${String(coveredNas)}/${String(totalNas)} (${formatPct(totalNasCoverage)}), below required ${formatPct(minTotalNasCoverage)}.`,
    });
  }

  if (currentNas > 0 && currentNasCoverage < minCurrentNasCoverage) {
    issues.push({
      severity: "error",
      path: "media-manifest.json",
      rule: "media-nas-current-coverage",
      message: `Current-model NAS real-image coverage is ${String(coveredCurrentNas)}/${String(currentNas)} (${formatPct(currentNasCoverage)}), below required ${formatPct(minCurrentNasCoverage)}.`,
    });
  }

  // 3. Core 6 brands current-model 100% gate
  const coreBrandStats: Record<string, CoreBrandCoverageStat> = {};
  for (const brandId of coreBrands) {
    const brandCurrent = currentNasModels.filter((n) => n.brand_id === brandId);
    const missingIds = brandCurrent.filter((n) => !validNasIds.has(n.id)).map((n) => n.id);
    const coveredCount = brandCurrent.length - missingIds.length;
    const coverage = brandCurrent.length > 0 ? coveredCount / brandCurrent.length : 1;
    coreBrandStats[brandId] = {
      totalCurrent: brandCurrent.length,
      coveredCurrent: coveredCount,
      coverage,
      missingIds,
    };

    if (brandCurrent.length > 0 && coverage < minCoreBrandCurrentCoverage) {
      issues.push({
        severity: "error",
        path: `brand:${brandId}`,
        rule: "media-core-brand-coverage",
        message: `Core brand '${brandId}' current NAS coverage is ${String(coveredCount)}/${String(brandCurrent.length)} (${formatPct(coverage)}), below required ${formatPct(minCoreBrandCurrentCoverage)}. Missing: ${missingIds.join(", ")}`,
      });
    }
  }

  // 4. Brand marks coverage (>= 12 brands with real logo or icon)
  const totalBrands = bundle.brands.length;
  const brandsWithMarks = bundle.brands.filter((b) => validBrandMarkIds.has(b.id)).length;
  if (brandsWithMarks < minBrandMarksCount) {
    issues.push({
      severity: "error",
      path: "brand-marks/",
      rule: "media-brand-marks-coverage",
      message: `Only ${String(brandsWithMarks)}/${String(totalBrands)} brands have a verified logo or icon in brand-marks/, below required minimum ${String(minBrandMarksCount)}.`,
    });
  }

  // 5. HDD coverage informational warning if 0
  const totalHdds = bundle.ref_hdds.length;
  const coveredHdds = bundle.ref_hdds.filter((h) => validHddIds.has(h.id)).length;
  if (totalHdds > 0 && coveredHdds === 0) {
    issues.push({
      severity: "warning",
      path: "media-manifest.json",
      rule: "media-hdds-empty",
      message: `0/${String(totalHdds)} reference HDDs have product images in media-manifest.json.`,
    });
  }

  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");

  return {
    ok: errors.length === 0,
    stats: {
      totalNas,
      coveredNas,
      totalNasCoverage,
      currentNas,
      coveredCurrentNas,
      currentNasCoverage,
      coreBrandStats,
      totalBrands,
      brandsWithMarks,
      totalHdds,
      coveredHdds,
      checkedFiles,
      missingFiles,
    },
    errors,
    warnings,
  };
}
