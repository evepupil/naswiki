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
  readonly curated_vs: unknown;
  readonly glossary: unknown;
  readonly guides: readonly unknown[];
}

export interface CompactSearchIndexItem {
  readonly id: string;
  readonly category: "nas" | "hdd" | "ram";
  readonly title: string;
  readonly subtitle: string;
  readonly keywords: string;
  readonly routePath: string;
  readonly thumbSrc?: string;
  readonly thumbWidth?: number;
  readonly thumbHeight?: number;
  readonly badge?: string;
  readonly badgeTone?: "safe" | "caution" | "danger";
}

export interface SearchIndexExportResult {
  readonly filePath: string;
  readonly itemCount: number;
  readonly bytes: number;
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
  readonly retailersConfigPath: string;
  readonly nasNotesZhPath: string;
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
  // Keep full image_url, compat_api_url, and affiliate_program in SQLite and returned bundle,
  // while sanitizing frontend catalog-core.json so clean tool pages never bundle internal
  // scraper endpoints or affiliate network program labels and stay under the 500 KB redline.
  const siteBundle: CatalogCoreBundle = {
    ...bundle,
    brands: bundle.brands.map((brand) => ({
      ...brand,
      compat_api_url: null,
      affiliate_program: brand.affiliate_program === "retailer_only" ? "retailer_only" : "direct",
    })),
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
    curated_vs: curatedVs ?? [],
    glossary: glossary ?? [],
    guides,
  };

  const siteContentPath = join(outDataDir, "site-content.json");
  writeFileSync(siteContentPath, JSON.stringify(siteContent), "utf8");

  // Export commercial retailer configuration separately so clean tool pages never bundle affiliate domains
  const retailersConfigPath = join(outDataDir, "retailers-config.json");
  writeFileSync(retailersConfigPath, JSON.stringify(retailersConfig), "utf8");

  // Export localized Chinese NAS notes map for zero-IO detail page rendering
  const nasNotesZhSourcePath = join(i18nDir, "nas-notes-zh.json");
  const nasNotesZhData = readJsonOrNull(nasNotesZhSourcePath) ?? {};
  const nasNotesZhPath = join(outDataDir, "nas-notes-zh.json");
  writeFileSync(nasNotesZhPath, JSON.stringify(nasNotesZhData), "utf8");

  return {
    bundle,
    siteConfig,
    retailersConfig,
    siteContent,
    catalogCorePath,
    catalogCoreBytes,
    siteContentPath,
    retailersConfigPath,
    nasNotesZhPath,
    i18nAudits,
    warnings,
  };
}

const BRAND_SEARCH_ALIASES: Readonly<Record<string, string>> = {
  synology: "群晖 群暉 シノロジー",
  ugreen: "绿联 綠聯 ユーグリーン nasync",
  qnap: "威联通 威聯通 キューナップ",
  terramaster: "铁威马 鐵威馬 テラマスター",
  zspace: "极空间 極空間",
  asustor: "华芸 華芸 アサスター",
  minisforum: "铭凡 銘凡 ミニスフォーラム",
  aoostar: "天钡 天鋇",
  beelink: "零刻 ビーリンク",
  buffalo: "巴法络 巴法絡 バッファロー",
  ubiquiti: "优倍快 優倍快 unifi",
  truenas: "truenas ixsystems zfs",
  zimaspace: "zima zimacube zimaboard",
  wd: "西数 西部数据 红盘 ウエスタンデジタル western digital",
  lincplus: "lincstation 零刻合作 unraid",
};

const HDD_BRAND_ALIASES: Readonly<Record<string, string>> = {
  "western digital": "西数 西部数据 红盘 wd",
  seagate: "希捷 酷狼 银河 barracuda ironwolf exos",
  toshiba: "东芝 東芝 n300",
  synology: "群晖 原厂盘 hat",
};

/**
 * Exports a compact static `public/search-index.json` fetched on-demand by the header SearchPill
 * instead of embedding ~115 KB of search payload into every statically exported HTML/RSC page.
 * Includes Chinese & multilingual brand aliases and feature keywords (盘锁/万兆/全闪/叠瓦/转码/ECC).
 */
export function exportSearchIndexFile(options: {
  readonly bundle: CatalogCoreBundle;
  readonly publicDir: string;
  readonly mediaManifest?: {
    readonly nas?: Readonly<Record<string, { readonly src: string; readonly width: number; readonly height: number }>>;
    readonly hdds?: Readonly<Record<string, { readonly src: string; readonly width: number; readonly height: number }>>;
  };
}): SearchIndexExportResult {
  const { bundle, publicDir, mediaManifest } = options;
  const brandById = new Map(bundle.brands.map((b) => [b.id, b]));
  const cpuById = new Map(bundle.cpu_profiles.map((c) => [c.id, c]));
  const m2CountByNas = new Map<string, number>();
  for (const slot of bundle.nas_m2_slots) {
    m2CountByNas.set(slot.nas_id, (m2CountByNas.get(slot.nas_id) ?? 0) + 1);
  }

  const items: CompactSearchIndexItem[] = [];

  for (const nas of bundle.nas_models) {
    const brand = brandById.get(nas.brand_id);
    const cpu = cpuById.get(nas.cpu_id);
    const m2Count = m2CountByNas.get(nas.id) ?? 0;
    const isAllFlash = nas.bays_35_sata === 0 && nas.bays_25_dedicated === 0;
    const bayText = isAllFlash
      ? `${String(m2Count)}× M.2 NVMe`
      : `${String(nas.bays_35_sata + nas.bays_25_dedicated)}-Bay`;

    const featureTags: string[] = [];
    if (nas.sata_drive_lock_policy !== "open" || nas.m2_drive_lock_policy !== "open") {
      featureTags.push("drive lock 盘锁 硬盘锁 白名单 hcl");
    } else {
      featureTags.push("open bays 无盘锁 开放盘位");
    }
    if (nas.max_native_lan_gbps >= 10) {
      featureTags.push("10gbe 10g 万兆 万兆网口");
    } else if (nas.max_native_lan_gbps >= 2.5) {
      featureTags.push("2.5gbe 2.5g");
    }
    if (isAllFlash) {
      featureTags.push("all-flash nvme 全闪 全闪存 固态");
    }
    if (cpu?.has_igpu) {
      featureTags.push("4k transcode igpu quicksync 转码 硬解 核显");
    }
    if (nas.ram_ecc_supported) {
      featureTags.push("ecc 内存");
    }

    const brandAlias = BRAND_SEARCH_ALIASES[nas.brand_id] ?? "";
    const thumb = mediaManifest?.nas?.[nas.id];
    const hasLock = nas.sata_drive_lock_policy !== "open" || nas.m2_drive_lock_policy !== "open";

    items.push({
      id: nas.id,
      category: "nas",
      title: nas.full_name,
      subtitle: `${bayText} · ${cpu?.name ?? nas.cpu_id} · ${String(nas.max_native_lan_gbps)}GbE`,
      keywords: [
        nas.id,
        nas.model_name,
        nas.full_name,
        nas.series ?? "",
        brand?.name ?? "",
        brandAlias,
        cpu?.name ?? "",
        nas.os_name,
        `${String(nas.bays_35_sata)}盘位`,
        ...featureTags,
      ]
        .filter((s) => s.length > 0)
        .join(" "),
      routePath: `/nas/${nas.id}/`,
      ...(thumb !== undefined ? { thumbSrc: thumb.src, thumbWidth: thumb.width, thumbHeight: thumb.height } : {}),
      ...(hasLock
        ? { badge: nas.sata_drive_lock_policy === "open" ? "M.2 HCL" : "Lock", badgeTone: "caution" as const }
        : {}),
    });
  }

  for (const hdd of bundle.ref_hdds) {
    const hddBrandAlias = HDD_BRAND_ALIASES[hdd.brand.toLowerCase()] ?? "";
    const techKeywords =
      hdd.recording_tech === "SMR" ? "smr 叠瓦 叠瓦盘 避坑 raid 风险" : "cmr 垂直 垂直盘 raid 安全 机械硬盘 硬盘";
    const thumb = mediaManifest?.hdds?.[hdd.id];

    items.push({
      id: hdd.id,
      category: "hdd",
      title: `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB`,
      subtitle: `${hdd.model_code} · ${hdd.recording_tech} · ${String(hdd.rpm)} RPM`,
      keywords: [
        hdd.id,
        hdd.brand,
        hddBrandAlias,
        hdd.series,
        hdd.model_code,
        `${String(hdd.capacity_tb)}TB`,
        hdd.recording_tech,
        techKeywords,
      ]
        .filter((s) => s.length > 0)
        .join(" "),
      routePath: `/drives/${hdd.id}/`,
      ...(thumb !== undefined ? { thumbSrc: thumb.src, thumbWidth: thumb.width, thumbHeight: thumb.height } : {}),
      badge: hdd.recording_tech,
      badgeTone: hdd.recording_tech === "SMR" ? "danger" : "safe",
    });
  }

  for (const ram of bundle.ref_ram_modules) {
    items.push({
      id: ram.id,
      category: "ram",
      title: `${ram.brand} ${String(ram.capacity_gb)}GB ${ram.ddr_gen}-${String(ram.speed_mts)}`,
      subtitle: `${ram.part_number} · ${ram.form_factor}${ram.ecc ? " · ECC" : ""}`,
      keywords: [
        ram.id,
        ram.brand,
        ram.part_number,
        ram.ddr_gen,
        `${String(ram.capacity_gb)}GB`,
        ram.form_factor,
        ram.ecc ? "ecc 内存 内存条 扩容" : "内存 内存条 扩容",
      ].join(" "),
      routePath: `/memory/?q=${encodeURIComponent(ram.part_number)}`,
      badge: ram.ecc ? "ECC" : ram.ddr_gen,
      badgeTone: "safe",
    });
  }

  mkdirSync(publicDir, { recursive: true });
  const filePath = join(publicDir, "search-index.json");
  const payload = JSON.stringify({ schema_version: 1, items });
  writeFileSync(filePath, payload, "utf8");

  return {
    filePath,
    itemCount: items.length,
    bytes: Buffer.byteLength(payload, "utf8"),
  };
}
