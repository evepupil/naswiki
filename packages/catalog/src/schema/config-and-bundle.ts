import { z } from "zod";
import { CurrencyCodeSchema, MarketRegionSchema } from "../currency/index.js";
import { LocaleSchema } from "../i18n/index.js";
import { BrandSchema } from "./brand.js";
import { HttpsUrlSchema, SlugSchema } from "./common.js";
import { CompatibilityReportSchema } from "./compatibility.js";
import { CpuProfileSchema } from "./cpu-profile.js";
import { NasM2SlotSchema } from "./m2-slot.js";
import { NasModelSchema } from "./nas-model.js";
import { CalcPresetSchema, PolicyTimelineEventSchema } from "./preset-policy.js";
import { RefHddSchema, RefRamModuleSchema, RefUpsTierSchema } from "./reference-parts.js";

export const SiteConfigSchema = z.object({
  siteName: z.string().trim().min(1),
  siteUrl: HttpsUrlSchema,
  workerName: SlugSchema,
  defaultLocale: LocaleSchema,
  locales: z.array(LocaleSchema).min(1),
  defaultCurrency: CurrencyCodeSchema,
  defaultRegion: MarketRegionSchema,
  staleVerificationDays: z.int().min(7).max(365),
  openDataLicenseCode: z.string().trim().min(1),
  openDataLicenseData: z.string().trim().min(1),
  electricityDefaults: z.record(
    MarketRegionSchema,
    z.object({
      currency: CurrencyCodeSchema,
      ratePerKwh: z.number().positive(),
      offPeakRatePerKwh: z.number().positive(),
      peakRatePerKwh: z.number().positive(),
    }),
  ),
});
export type SiteConfig = z.infer<typeof SiteConfigSchema>;

export const RETAILER_TIERS = ["nas_direct_high_comm", "regional_retailer", "accessory_high_comm"] as const;
export type RetailerTier = (typeof RETAILER_TIERS)[number];
export const RetailerTierSchema = z.enum(RETAILER_TIERS);

export const AFFILIATE_NETWORKS = ["awin", "impact", "goaffpro", "cj", "amazon_associates", "direct"] as const;
export type AffiliateNetwork = (typeof AFFILIATE_NETWORKS)[number];
export const AffiliateNetworkSchema = z.enum(AFFILIATE_NETWORKS);

export const RetailerTemplateSchema = z
  .object({
    id: SlugSchema,
    name: z.string().trim().min(1),
    tier: RetailerTierSchema,
    network: AffiliateNetworkSchema,
    program_id: z.string().trim().min(1).nullable().default(null),
    regions: z.array(MarketRegionSchema).min(1),
    brand_ids: z.array(SlugSchema).default([]),
    part_categories: z.array(z.enum(["nas", "hdd", "ram", "nvme", "ups"])).min(1),
    commission_range_pct: z.string().trim().min(1),
    cookie_days: z.int().min(1).max(365),
    priority: z.int().min(1).max(100),
    domains: z.array(z.string().trim().min(1)).min(1),
    search_url_template: HttpsUrlSchema,
    affiliate_param_name: z.string().trim().min(1).nullable().default(null),
    affiliate_tag_env_var: z.string().trim().min(1).nullable().default(null),
    notes: z.string().trim().min(1).nullable().default(null),
  })
  .superRefine((retailer, ctx) => {
    const isRakuten =
      retailer.id.includes("rakuten") ||
      retailer.name.toLowerCase().includes("rakuten") ||
      retailer.domains.some((d) => d.toLowerCase().includes("rakuten"));
    if (isRakuten && retailer.regions.includes("JP")) {
      ctx.addIssue({
        code: "custom",
        path: ["regions"],
        message: "Rakuten templates are prohibited in JP region due to the JPY 1,000 commission cap",
      });
    }
  });
export type RetailerTemplate = z.infer<typeof RetailerTemplateSchema>;

export const RetailersConfigSchema = z.object({
  schema_version: z.literal(1),
  retailers: z.array(RetailerTemplateSchema).min(1),
});
export type RetailersConfig = z.infer<typeof RetailersConfigSchema>;

export const INBOX_SOURCE_TRACKS = ["seed", "tier1_api", "tier2_html", "tier3_curated", "parts"] as const;
export type InboxSourceTrack = (typeof INBOX_SOURCE_TRACKS)[number];
export const InboxSourceTrackSchema = z.enum(INBOX_SOURCE_TRACKS);

/**
 * Schema for any JSON file under content/catalog-inbox/{seed,tier1,tier2,parts}/*.json.
 * Parallel scrapers can each write their own file with any subset of the 10 normalized collections.
 */
export const CatalogInboxFileSchema = z.object({
  schema_version: z.literal(1),
  batch_id: z.string().trim().min(1),
  source_track: InboxSourceTrackSchema,
  brands: z.array(BrandSchema).default([]),
  cpu_profiles: z.array(CpuProfileSchema).default([]),
  nas_models: z.array(NasModelSchema).default([]),
  nas_m2_slots: z.array(NasM2SlotSchema).default([]),
  compatibility_reports: z.array(CompatibilityReportSchema).default([]),
  ref_hdds: z.array(RefHddSchema).default([]),
  ref_ram_modules: z.array(RefRamModuleSchema).default([]),
  ref_ups_tiers: z.array(RefUpsTierSchema).default([]),
  calc_presets: z.array(CalcPresetSchema).default([]),
  policy_timeline: z.array(PolicyTimelineEventSchema).default([]),
});
export type CatalogInboxFile = z.infer<typeof CatalogInboxFileSchema>;

/**
 * Canonical language-agnostic core bundle contract shared across L1 (catalog), L2 (nas-core),
 * L3 (storage), L4 (build), L5 (encyclopedia pages), and L6 (interactive workbenches).
 */
export const CatalogCoreBundleSchema = z.object({
  schema_version: z.literal(1),
  generated_at: z.string().min(10),
  brands: z.array(BrandSchema),
  cpu_profiles: z.array(CpuProfileSchema),
  nas_models: z.array(NasModelSchema),
  nas_m2_slots: z.array(NasM2SlotSchema),
  compatibility_reports: z.array(CompatibilityReportSchema),
  ref_hdds: z.array(RefHddSchema),
  ref_ram_modules: z.array(RefRamModuleSchema),
  ref_ups_tiers: z.array(RefUpsTierSchema),
  calc_presets: z.array(CalcPresetSchema),
  policy_timeline: z.array(PolicyTimelineEventSchema),
});
export type CatalogCoreBundle = z.infer<typeof CatalogCoreBundleSchema>;
