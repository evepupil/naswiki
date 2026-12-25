import type {
  Brand,
  CalcPreset,
  CatalogCoreBundle,
  CompatibilityReport,
  CpuProfile,
  Locale,
  MessageDictionary,
  NasM2Slot,
  NasModel,
  PolicyTimelineEvent,
  RefHdd,
  RefRamModule,
  RefUpsTier,
  SiteConfig,
} from "@homenas/catalog";
import { filterCompatibleRamModules } from "@homenas/nas-core";

import catalogCoreRaw from "@/data/catalog-core.json";
import i18nDeRaw from "@/data/i18n-de.json";
import i18nEnRaw from "@/data/i18n-en.json";
import i18nEsRaw from "@/data/i18n-es.json";
import i18nFrRaw from "@/data/i18n-fr.json";
import i18nJaRaw from "@/data/i18n-ja.json";
import i18nZhRaw from "@/data/i18n-zh.json";
import siteContentRaw from "@/data/site-content.json";
import { getHddImage, getNasImage, type SiteImageMeta } from "./media";

export type LocalizedTextMap = Readonly<Record<Locale, string>>;

export interface CuratedVsItem {
  readonly slug: string;
  readonly nas_a_id: string;
  readonly nas_b_id: string;
  readonly category: string;
  readonly highlight_reason: string;
  readonly titles: LocalizedTextMap;
  readonly summaries: LocalizedTextMap;
}

export interface CuratedVsCollection {
  readonly schema_version: 1;
  readonly updated_at: string;
  readonly items: readonly CuratedVsItem[];
}

export interface GlossaryItem {
  readonly id: string;
  readonly slug: string;
  readonly category: string;
  readonly related_path: string;
  readonly terms: LocalizedTextMap;
  readonly short_defs: LocalizedTextMap;
  readonly plain_explanations: LocalizedTextMap;
}

export interface GlossaryCollection {
  readonly schema_version: 1;
  readonly updated_at: string;
  readonly items: readonly GlossaryItem[];
}

export interface GuideSection {
  readonly id: string;
  readonly heading: LocalizedTextMap;
  readonly body: LocalizedTextMap;
  readonly key_facts?: readonly string[];
}

export interface GuideArticle {
  readonly schema_version: 1;
  readonly slug: string;
  readonly category: string;
  readonly updated_at: string;
  readonly reading_time_min: number;
  readonly related_tools: readonly string[];
  readonly related_nas_ids: readonly string[];
  readonly titles: LocalizedTextMap;
  readonly summaries: LocalizedTextMap;
  readonly sections: readonly GuideSection[];
}

export interface SiteContentBundle {
  readonly schema_version: 1;
  readonly generated_at: string;
  readonly site: SiteConfig;
  readonly curated_vs: CuratedVsCollection;
  readonly glossary: GlossaryCollection;
  readonly guides: readonly GuideArticle[];
}

export type QuickSearchCategory = "nas" | "hdd" | "ram";

export interface QuickSearchItem {
  readonly id: string;
  readonly category: QuickSearchCategory;
  readonly title: string;
  readonly subtitle: string;
  readonly keywords: string;
  readonly routePath: string;
  readonly thumbSrc?: string;
  readonly thumbWidth?: number;
  readonly thumbHeight?: number;
  readonly image?: SiteImageMeta | null;
  readonly badge?: string;
  readonly badgeTone?: "safe" | "caution" | "danger";
}

export const catalogCore = catalogCoreRaw as unknown as CatalogCoreBundle;
export const siteContent = siteContentRaw as unknown as SiteContentBundle;

export const siteConfig: SiteConfig = siteContent.site;

export const brands: readonly Brand[] = catalogCore.brands;
export const cpuProfiles: readonly CpuProfile[] = catalogCore.cpu_profiles;
export const nasModels: readonly NasModel[] = catalogCore.nas_models;
export const nasM2Slots: readonly NasM2Slot[] = catalogCore.nas_m2_slots;
export const compatibilityReports: readonly CompatibilityReport[] = catalogCore.compatibility_reports;
export const refHdds: readonly RefHdd[] = catalogCore.ref_hdds;
export const refRamModules: readonly RefRamModule[] = catalogCore.ref_ram_modules;
export const refUpsTiers: readonly RefUpsTier[] = catalogCore.ref_ups_tiers;
export const calcPresets: readonly CalcPreset[] = catalogCore.calc_presets;
export const policyTimeline: readonly PolicyTimelineEvent[] = catalogCore.policy_timeline;

export const curatedVsItems: readonly CuratedVsItem[] = siteContent.curated_vs.items;
export const glossaryItems: readonly GlossaryItem[] = siteContent.glossary.items;
export const guides: readonly GuideArticle[] = siteContent.guides;

const LOCALE_MESSAGES: Readonly<Record<Locale, MessageDictionary>> = {
  en: i18nEnRaw as MessageDictionary,
  de: i18nDeRaw as MessageDictionary,
  ja: i18nJaRaw as MessageDictionary,
  fr: i18nFrRaw as MessageDictionary,
  es: i18nEsRaw as MessageDictionary,
  zh: i18nZhRaw as MessageDictionary,
};

export function getMessagesForLocale(locale: Locale): MessageDictionary {
  return LOCALE_MESSAGES[locale];
}

export const brandById: ReadonlyMap<string, Brand> = new Map(brands.map((b) => [b.id, b]));
export const cpuProfileById: ReadonlyMap<string, CpuProfile> = new Map(cpuProfiles.map((c) => [c.id, c]));
export const nasModelById: ReadonlyMap<string, NasModel> = new Map(nasModels.map((n) => [n.id, n]));
export const hddById: ReadonlyMap<string, RefHdd> = new Map(refHdds.map((h) => [h.id, h]));
export const ramModuleById: ReadonlyMap<string, RefRamModule> = new Map(refRamModules.map((r) => [r.id, r]));
export const upsTierById: ReadonlyMap<string, RefUpsTier> = new Map(refUpsTiers.map((u) => [u.id, u]));
export const calcPresetById: ReadonlyMap<string, CalcPreset> = new Map(calcPresets.map((p) => [p.id, p]));
export const curatedVsBySlug: ReadonlyMap<string, CuratedVsItem> = new Map(curatedVsItems.map((v) => [v.slug, v]));
export const guideBySlug: ReadonlyMap<string, GuideArticle> = new Map(guides.map((g) => [g.slug, g]));
export const glossaryBySlug: ReadonlyMap<string, GlossaryItem> = new Map(glossaryItems.map((g) => [g.slug, g]));

const m2SlotsMap = new Map<string, NasM2Slot[]>();
for (const slot of nasM2Slots) {
  const existing = m2SlotsMap.get(slot.nas_id);
  if (existing !== undefined) {
    existing.push(slot);
  } else {
    m2SlotsMap.set(slot.nas_id, [slot]);
  }
}
for (const slots of m2SlotsMap.values()) {
  slots.sort((a, b) => a.slot_index - b.slot_index);
}
export const m2SlotsByNasId: ReadonlyMap<string, readonly NasM2Slot[]> = m2SlotsMap;

const compatMap = new Map<string, CompatibilityReport[]>();
for (const report of compatibilityReports) {
  const existing = compatMap.get(report.nas_id);
  if (existing !== undefined) {
    existing.push(report);
  } else {
    compatMap.set(report.nas_id, [report]);
  }
}
export const compatReportsByNasId: ReadonlyMap<string, readonly CompatibilityReport[]> = compatMap;

const nasByBrandMap = new Map<string, NasModel[]>();
for (const nas of nasModels) {
  const existing = nasByBrandMap.get(nas.brand_id);
  if (existing !== undefined) {
    existing.push(nas);
  } else {
    nasByBrandMap.set(nas.brand_id, [nas]);
  }
}
export const nasModelsByBrandId: ReadonlyMap<string, readonly NasModel[]> = nasByBrandMap;

const brandsByCountryMap = new Map<string, Brand[]>();
for (const brand of brands) {
  const code = brand.country_code.toUpperCase();
  const existing = brandsByCountryMap.get(code);
  if (existing !== undefined) {
    existing.push(brand);
  } else {
    brandsByCountryMap.set(code, [brand]);
  }
}
export const brandsByCountryCode: ReadonlyMap<string, readonly Brand[]> = brandsByCountryMap;

const policyByBrandMap = new Map<string, PolicyTimelineEvent[]>();
for (const event of policyTimeline) {
  const existing = policyByBrandMap.get(event.brand_id);
  if (existing !== undefined) {
    existing.push(event);
  } else {
    policyByBrandMap.set(event.brand_id, [event]);
  }
}
for (const events of policyByBrandMap.values()) {
  events.sort((a, b) => b.event_date.localeCompare(a.event_date));
}
export const policyTimelineByBrandId: ReadonlyMap<string, readonly PolicyTimelineEvent[]> = policyByBrandMap;

export function getBrandById(id: string): Brand | undefined {
  return brandById.get(id);
}

export function getCpuProfileById(id: string): CpuProfile | undefined {
  return cpuProfileById.get(id);
}

export function getNasModelById(id: string): NasModel | undefined {
  return nasModelById.get(id);
}

export function getNasModelBySlug(slug: string): NasModel | undefined {
  return nasModelById.get(slug);
}

export function getM2SlotsForNas(nasId: string): readonly NasM2Slot[] {
  return m2SlotsByNasId.get(nasId) ?? [];
}

export function getCompatReportsForNas(nasId: string): readonly CompatibilityReport[] {
  return compatReportsByNasId.get(nasId) ?? [];
}

export function getHddById(id: string): RefHdd | undefined {
  return hddById.get(id);
}

export function getRamModuleById(id: string): RefRamModule | undefined {
  return ramModuleById.get(id);
}

export function getUpsTierById(id: string): RefUpsTier | undefined {
  return upsTierById.get(id);
}

export function getCalcPresetById(id: string): CalcPreset | undefined {
  return calcPresetById.get(id);
}

export function getCuratedVsBySlug(slug: string): CuratedVsItem | undefined {
  return curatedVsBySlug.get(slug);
}

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return guideBySlug.get(slug);
}

export function getGlossaryBySlug(slug: string): GlossaryItem | undefined {
  return glossaryBySlug.get(slug);
}

export function getNasModelsByBrand(brandId: string): readonly NasModel[] {
  return nasModelsByBrandId.get(brandId) ?? [];
}

export function getBrandsByCountry(countryCode: string): readonly Brand[] {
  return brandsByCountryCode.get(countryCode.toUpperCase()) ?? [];
}

export function getCountryCodes(): readonly string[] {
  return [...brandsByCountryCode.keys()].sort((a, b) => a.localeCompare(b));
}

export function getPolicyTimelineForBrand(brandId: string): readonly PolicyTimelineEvent[] {
  return policyTimelineByBrandId.get(brandId) ?? [];
}

export function getCompatibleRamForNas(nasId: string): readonly RefRamModule[] {
  const nas = nasModelById.get(nasId);
  if (nas === undefined) {
    return [];
  }

  const reportedRamIds = new Set(
    getCompatReportsForNas(nasId)
      .filter((r) => r.part_category === "ram" && r.part_ref_id !== null && r.community_status !== "incompatible")
      .map((r) => r.part_ref_id as string),
  );

  return filterCompatibleRamModules(nas, refRamModules)
    .slice()
    .sort((a, b) => {
      const aReported = reportedRamIds.has(a.id) ? 0 : 1;
      const bReported = reportedRamIds.has(b.id) ? 0 : 1;
      if (aReported !== bReported) {
        return aReported - bReported;
      }
      if (a.ecc !== b.ecc && nas.ram_ecc_supported) {
        return a.ecc ? -1 : 1;
      }
      return a.capacity_gb - b.capacity_gb;
    });
}

function extractMediaContentKey(img: SiteImageMeta): string {
  const hashMatch = /-([0-9a-f]{8,})\.[a-z0-9]+$/i.exec(img.src);
  if (hashMatch?.[1] !== undefined) {
    return `hash:${hashMatch[1].toLowerCase()}`;
  }
  if (img.sourceUrl !== undefined && img.sourceUrl !== null && img.sourceUrl.length > 0) {
    return `url:${img.sourceUrl}`;
  }
  return `src:${img.src}`;
}

const hddImageUsageCounts: ReadonlyMap<string, number> = (() => {
  const counts = new Map<string, number>();
  for (const hdd of refHdds) {
    const img = getHddImage(hdd.id);
    if (img !== null) {
      const key = extractMediaContentKey(img);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
})();

/**
 * Returns true when an HDD shares a series-representative image with other capacity SKUs,
 * allowing UI cards/detail pages to display a clear "Series illustration" badge.
 */
export function isSharedHddSeriesPhoto(hddId: string): boolean {
  const img = getHddImage(hddId);
  if (img === null) {
    return false;
  }
  return (hddImageUsageCounts.get(extractMediaContentKey(img)) ?? 0) > 1;
}

let cachedQuickSearchItems: readonly QuickSearchItem[] | null = null;

/**
 * Returns a clean, commercial-free quick-search index covering all NAS models, HDDs, and RAM modules.
 */
export function getQuickSearchItems(): readonly QuickSearchItem[] {
  if (cachedQuickSearchItems !== null) {
    return cachedQuickSearchItems;
  }

  const items: QuickSearchItem[] = [];

  for (const nas of nasModels) {
    const cpu = cpuProfileById.get(nas.cpu_id);
    const brand = brandById.get(nas.brand_id);
    const baysLabel = nas.bays_35_sata > 0 ? `${String(nas.bays_35_sata)}-Bay` : "All-Flash";
    const lanLabel = `${String(nas.max_native_lan_gbps)}GbE`;
    const cpuLabel = cpu?.name ?? nas.cpu_id;

    items.push({
      id: `nas:${nas.id}`,
      category: "nas",
      title: nas.full_name,
      subtitle: `${baysLabel} · ${lanLabel} · ${cpuLabel}`,
      keywords: [nas.full_name, nas.model_name, nas.id, brand?.name ?? "", cpuLabel, baysLabel, lanLabel, nas.os_name]
        .join(" ")
        .toLowerCase(),
      routePath: `/nas/${nas.id}/`,
      image: getNasImage(nas.id),
      badge: baysLabel,
    });
  }

  for (const hdd of refHdds) {
    const techTone: "safe" | "danger" = hdd.recording_tech === "SMR" ? "danger" : "safe";
    items.push({
      id: `hdd:${hdd.id}`,
      category: "hdd",
      title: `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB`,
      subtitle: `${hdd.model_code} · ${String(hdd.rpm)} RPM · ${hdd.power_idle_w.toFixed(1)}W idle`,
      keywords: [hdd.brand, hdd.series, hdd.model_code, `${String(hdd.capacity_tb)}TB`, hdd.recording_tech]
        .join(" ")
        .toLowerCase(),
      routePath: `/drives/${hdd.id}/`,
      image: getHddImage(hdd.id),
      badge: hdd.recording_tech,
      badgeTone: techTone,
    });
  }

  for (const ram of refRamModules) {
    const eccLabel = ram.ecc ? "ECC" : "Non-ECC";
    items.push({
      id: `ram:${ram.id}`,
      category: "ram",
      title: `${ram.brand} ${String(ram.capacity_gb)}GB ${ram.ddr_gen} ${ram.form_factor}`,
      subtitle: `${ram.part_number} · ${String(ram.speed_mts)} MT/s · ${eccLabel}`,
      keywords: [ram.brand, ram.part_number, `${String(ram.capacity_gb)}GB`, ram.ddr_gen, ram.form_factor, eccLabel]
        .join(" ")
        .toLowerCase(),
      routePath: `/memory/`,
      image: null,
      badge: ram.ecc ? "ECC" : ram.ddr_gen,
    });
  }

  cachedQuickSearchItems = items;
  return cachedQuickSearchItems;
}
