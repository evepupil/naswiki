import { z } from "zod";
import { CountryCodeSchema, HttpsUrlSchema, IsoDateSchema, SlugSchema } from "./common.js";

export const SCRAPE_TIERS = ["tier1_api", "tier2_html", "tier3_curated"] as const;
export type ScrapeTier = (typeof SCRAPE_TIERS)[number];
export const ScrapeTierSchema = z.enum(SCRAPE_TIERS);

export const AFFILIATE_PROGRAMS = [
  "direct",
  "ugreen_awin",
  "terramaster_goaffpro",
  "zimaspace_awin",
  "beelink_webgains",
  "aoostar_direct",
  "retailer_only",
] as const;
export type AffiliateProgram = (typeof AFFILIATE_PROGRAMS)[number];
export const AffiliateProgramSchema = z.enum(AFFILIATE_PROGRAMS);

export const BrandSchema = z.object({
  id: SlugSchema,
  name: z.string().trim().min(1),
  country_code: CountryCodeSchema,
  default_os: z.string().trim().min(1),
  scrape_tier: ScrapeTierSchema,
  official_url: HttpsUrlSchema,
  compat_api_url: HttpsUrlSchema.nullable().default(null),
  affiliate_program: AffiliateProgramSchema.default("retailer_only"),
  notes: z.string().trim().min(1).nullable().default(null),
  verified_date: IsoDateSchema,
});

export type Brand = z.infer<typeof BrandSchema>;
