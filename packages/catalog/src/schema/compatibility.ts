import { z } from "zod";
import { ConfidenceTierSchema, HttpsUrlSchema, IsoDateSchema, SlugSchema } from "./common.js";

export const COMPAT_PART_CATEGORIES = ["hdd", "nvme", "ram", "ups", "expansion_unit", "nic"] as const;
export type CompatPartCategory = (typeof COMPAT_PART_CATEGORIES)[number];
export const CompatPartCategorySchema = z.enum(COMPAT_PART_CATEGORIES);

export const OFFICIAL_COMPAT_STATUSES = ["hcl_verified", "supported", "unsupported", "unlisted"] as const;
export type OfficialCompatStatus = (typeof OFFICIAL_COMPAT_STATUSES)[number];
export const OfficialCompatStatusSchema = z.enum(OFFICIAL_COMPAT_STATUSES);

export const COMMUNITY_COMPAT_STATUSES = [
  "verified_working",
  "works_with_warning",
  "works_with_script",
  "incompatible",
  "unknown",
] as const;
export type CommunityCompatStatus = (typeof COMMUNITY_COMPAT_STATUSES)[number];
export const CommunityCompatStatusSchema = z.enum(COMMUNITY_COMPAT_STATUSES);

export const CompatibilityReportSchema = z.object({
  id: SlugSchema,
  nas_id: SlugSchema,
  part_category: CompatPartCategorySchema,
  part_ref_id: SlugSchema.nullable().default(null),
  part_label: z.string().trim().min(1),
  official_status: OfficialCompatStatusSchema,
  community_status: CommunityCompatStatusSchema,
  min_os_ver: z.string().trim().min(1).nullable().default(null),
  confidence: ConfidenceTierSchema,
  source_url: HttpsUrlSchema,
  verified_date: IsoDateSchema,
  notes: z.string().trim().min(1).nullable().default(null),
});

export type CompatibilityReport = z.infer<typeof CompatibilityReportSchema>;
