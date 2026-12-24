import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  CatalogCoreBundleSchema,
  DEFAULT_LOCALE,
  RetailersConfigSchema,
  SiteConfigSchema,
  SUPPORTED_LOCALES,
  type CatalogCoreBundle,
  type Locale,
  type RetailersConfig,
  type SiteConfig,
} from "@homenas/catalog";
import { CatalogRepository, openCatalogDatabase } from "@homenas/storage";

export interface I18nLocaleAudit {
  readonly locale: Locale;
  readonly sourceExists: boolean;
  readonly keyCount: number;
  readonly missingKeys: readonly string[];
  readonly extraKeys: readonly string[];
  readonly outPath: string;
}

export interface SiteContentBundle {
  readonly schema_version: 1;
  readonly generated_at: string;
  readonly site: SiteConfig;
  readonly retailers: RetailersConfig;
  readonly curated_vs: unknown;
  readonly glossary: unknown;
  readonly guides: readonly unknown[];
}

export interface CatalogExportOptions {
  readonly repoRoot: string;
  readonly dbPath?: string;
  readonly bundle?: CatalogCoreBundle;
  readonly contentDir?: string;
  readonly outDataDir?: string;
  readonly generatedAt?: string;
}

export interface CatalogExportResult {
  readonly bundle: CatalogCoreBundle;
  readonly siteConfig: SiteConfig;
  readonly retailersConfig: RetailersConfig;
  readonly siteContent: SiteContentBundle;
  readonly catalogCorePath: string;
  readonly catalogCoreBytes: number;
  readonly siteContentPath: string;
  readonly i18nAudits: readonly I18nLocaleAudit[];
  readonly warnings: readonly string[];
}

function flattenMessages(input: unknown, prefix = ""): Record<string, string> {
  const flat: Record<string, string> = {};
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return flat;
  }

  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    const fullKey = prefix.length > 0 ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      flat[fullKey] = value;
    } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      Object.assign(flat, flattenMessages(value, fullKey));
    }
  }
  return flat;
}

function readJsonOrNull(filePath: string): unknown {
  if (!existsSync(filePath)) {
    return null;
  }
  const raw = readFileSync(filePath, "utf8");
  return JSON.parse(raw) as unknown;
}

function loadGuidesDirectory(guidesDir: string, warnings: string[]): unknown[] {
  if (!existsSync(guidesDir)) {
    warnings.push(`Optional guides directory not found at ${guidesDir}; exporting empty guides array.`);
    return [];
  }

  const entries = readdirSync(guidesDir)
    .filter((name) => name.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));

  const guides: unknown[] = [];
  for (const entry of entries) {
    const fullPath = join(guidesDir, entry);
    if (!statSync(fullPath).isFile()) {
      continue;
    }
    const parsed = JSON.parse(readFileSync(fullPath, "utf8")) as unknown;
    guides.push(parsed);
  }
  return guides;
}

function loadCoreBundleFromSource(options: CatalogExportOptions, generatedAt: string): CatalogCoreBundle {
  if (options.bundle !== undefined) {
    return CatalogCoreBundleSchema.parse(options.bundle);
  }

  const dbPath = resolve(options.dbPath ?? join(options.repoRoot, "workspace-data", "homenas.db"));
  if (!existsSync(dbPath)) {
    throw new Error(`SQLite catalog database not found at ${dbPath}. Run 'pnpm wiki ingest' first.`);
  }

  const db = openCatalogDatabase(dbPath, { readonly: true, fileMustExist: true });
  try {
    const repo = new CatalogRepository(db);
    return repo.exportCoreBundle(generatedAt);
  } finally {
    db.close();
  }
}

/**
 * Exports the language-agnostic `catalog-core.json` (all 10 normalized tables),
 * six lightweight `i18n-<locale>.json` packs with key-completeness validation,
 * and `site-content.json` (site config, retailers, curated-vs, glossary, guides)
 * for zero-IO static Next.js builds.
 */
export function exportCatalogData(options: CatalogExportOptions): CatalogExportResult {
  const repoRoot = resolve(options.repoRoot);
  const contentDir = resolve(options.contentDir ?? join(repoRoot, "content"));
  const outDataDir = resolve(options.outDataDir ?? join(repoRoot, "apps", "site", "src", "data"));
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  const warnings: string[] = [];

  const bundle = loadCoreBundleFromSource(options, generatedAt);

  const siteJsonPath = join(contentDir, "site.json");
  if (!existsSync(siteJsonPath)) {
    throw new Error(`Required site configuration not found at ${siteJsonPath}`);
  }
  const siteConfig = SiteConfigSchema.parse(JSON.parse(readFileSync(siteJsonPath, "utf8")) as unknown);

  const retailersJsonPath = join(contentDir, "retailers.json");
  if (!existsSync(retailersJsonPath)) {
    throw new Error(`Required retailers configuration not found at ${retailersJsonPath}`);
  }
  const retailersConfig = RetailersConfigSchema.parse(JSON.parse(readFileSync(retailersJsonPath, "utf8")) as unknown);

  mkdirSync(outDataDir, { recursive: true });

  const catalogCorePath = join(outDataDir, "catalog-core.json");
  // Keep full image_url in SQLite and returned bundle (for open-nas-specs),
  // but null it out in frontend catalog-core.json (site reads media-manifest.json) to stay under the 500 KB redline.
  const siteBundle: CatalogCoreBundle = {
    ...bundle,
    nas_models: bundle.nas_models.map((nas) => ({ ...nas, image_url: null })),
  };
  const catalogCoreJson = JSON.stringify(siteBundle);
  writeFileSync(catalogCorePath, catalogCoreJson, "utf8");
  const catalogCoreBytes = Buffer.byteLength(catalogCoreJson, "utf8");

  // Load and audit 6-locale i18n dictionaries
  const i18nDir = join(contentDir, "i18n");
  const loadedByLocale = new Map<Locale, { exists: boolean; messages: Record<string, string> }>();

  if (!existsSync(i18nDir)) {
    warnings.push(`i18n directory not found at ${i18nDir}; emitting empty fallback locale bundles.`);
  }

  for (const locale of SUPPORTED_LOCALES) {
    const localeSourcePath = join(i18nDir, `${locale}.json`);
    if (!existsSync(localeSourcePath)) {
      if (existsSync(i18nDir)) {
        warnings.push(`Missing locale message file: ${localeSourcePath}; emitting empty fallback object.`);
      }
      loadedByLocale.set(locale, { exists: false, messages: {} });
      continue;
    }

    const raw = JSON.parse(readFileSync(localeSourcePath, "utf8")) as unknown;
    const flat = flattenMessages(raw);
    loadedByLocale.set(locale, { exists: true, messages: flat });
  }

  const baseMessages = loadedByLocale.get(DEFAULT_LOCALE)?.messages ?? {};
  const baseKeys = new Set(Object.keys(baseMessages));
  const i18nAudits: I18nLocaleAudit[] = [];

  for (const locale of SUPPORTED_LOCALES) {
    const entry = loadedByLocale.get(locale) ?? { exists: false, messages: {} };
    const localeKeys = new Set(Object.keys(entry.messages));

    const missingKeys: string[] = [];
    const extraKeys: string[] = [];

    if (baseKeys.size > 0) {
      for (const key of baseKeys) {
        if (!localeKeys.has(key)) {
          missingKeys.push(key);
        }
      }
      for (const key of localeKeys) {
        if (!baseKeys.has(key)) {
          extraKeys.push(key);
        }
      }
      missingKeys.sort((a, b) => a.localeCompare(b));
      extraKeys.sort((a, b) => a.localeCompare(b));

      if (missingKeys.length > 0) {
        warnings.push(
          `Locale '${locale}' is missing ${String(missingKeys.length)} key(s) present in '${DEFAULT_LOCALE}': ${missingKeys.slice(0, 5).join(", ")}${missingKeys.length > 5 ? " ..." : ""}`,
        );
      }
      if (extraKeys.length > 0) {
        warnings.push(
          `Locale '${locale}' has ${String(extraKeys.length)} extra key(s) absent from '${DEFAULT_LOCALE}': ${extraKeys.slice(0, 5).join(", ")}${extraKeys.length > 5 ? " ..." : ""}`,
        );
      }
    }

    const outPath = join(outDataDir, `i18n-${locale}.json`);
    const sortedEntries = Object.entries(entry.messages).sort(([a], [b]) => a.localeCompare(b));
    const orderedObj: Record<string, string> = Object.fromEntries(sortedEntries);
    writeFileSync(outPath, JSON.stringify(orderedObj), "utf8");

    i18nAudits.push({
      locale,
      sourceExists: entry.exists,
      keyCount: sortedEntries.length,
      missingKeys,
      extraKeys,
      outPath,
    });
  }

  // Package static editorial/site content for zero-IO Next.js builds
  const curatedVsPath = join(contentDir, "curated-vs.json");
  const curatedVs = readJsonOrNull(curatedVsPath);
  if (curatedVs === null) {
    warnings.push(`Optional curated-vs file not found at ${curatedVsPath}; defaulting to empty array.`);
  }

  const glossaryPath = join(contentDir, "glossary.json");
  const glossary = readJsonOrNull(glossaryPath);
  if (glossary === null) {
    warnings.push(`Optional glossary file not found at ${glossaryPath}; defaulting to empty array.`);
  }

  const guides = loadGuidesDirectory(join(contentDir, "guides"), warnings);

  const siteContent: SiteContentBundle = {
    schema_version: 1,
    generated_at: generatedAt,
    site: siteConfig,
    retailers: retailersConfig,
    curated_vs: curatedVs ?? [],
    glossary: glossary ?? [],
    guides,
  };

  const siteContentPath = join(outDataDir, "site-content.json");
  writeFileSync(siteContentPath, JSON.stringify(siteContent), "utf8");

  return {
    bundle,
    siteConfig,
    retailersConfig,
    siteContent,
    catalogCorePath,
    catalogCoreBytes,
    siteContentPath,
    i18nAudits,
    warnings,
  };
}
