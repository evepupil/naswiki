import { z } from "zod";
import { MarketRegionSchema } from "../currency/index.js";
import { ConfidenceTierSchema, HttpsUrlSchema, IsoDateSchema, SlugSchema } from "./common.js";

export const RAID_MODES = ["raid1", "raid5", "raid6", "raid10", "shr1", "shr2", "zfs_raidz1", "zfs_raidz2"] as const;
export type RaidMode = (typeof RAID_MODES)[number];
export const RaidModeSchema = z.enum(RAID_MODES);

export const FILESYSTEM_TYPES = ["btrfs", "ext4", "zfs"] as const;
export type FilesystemType = (typeof FILESYSTEM_TYPES)[number];
export const FilesystemTypeSchema = z.enum(FILESYSTEM_TYPES);

export const CalcScenarioSchema = z.object({
  nas_id: SlugSchema,
  hdd_id: SlugSchema,
  drive_count: z.int().min(1).max(24),
  raid_mode: RaidModeSchema,
  filesystem: FilesystemTypeSchema,
  ram_id: SlugSchema.nullable().default(null),
  ram_qty: z.int().min(0).max(4).default(0),
  nvme_count: z.int().min(0).max(8).default(0),
  nvme_unit_usd: z.number().nonnegative().max(1000).default(0),
  ups_id: SlugSchema.nullable().default(null),
});
export type CalcScenario = z.infer<typeof CalcScenarioSchema>;

export const CalcPresetSchema = z
  .object({
    id: SlugSchema,
    title_en: z.string().trim().min(1),
    description_en: z.string().trim().min(1),
    region: MarketRegionSchema,
    scenario_a: CalcScenarioSchema,
    scenario_b: CalcScenarioSchema,
    electricity_rate_override: z.number().positive().max(200).nullable().default(null),
    daily_active_hours: z.number().min(0).max(24),
    daily_idle_hours: z.number().min(0).max(24),
    daily_sleep_hours: z.number().min(0).max(24),
    featured: z.boolean().default(false),
    verified_date: IsoDateSchema,
  })
  .superRefine((preset, ctx) => {
    const totalHours = preset.daily_active_hours + preset.daily_idle_hours + preset.daily_sleep_hours;
    if (Math.abs(totalHours - 24) > 0.001) {
      ctx.addIssue({
        code: "custom",
        path: ["daily_active_hours"],
        message: `daily_active_hours + daily_idle_hours + daily_sleep_hours must equal 24 (got ${String(totalHours)})`,
      });
    }
  });
export type CalcPreset = z.infer<typeof CalcPresetSchema>;

export const POLICY_AREAS = [
  "sata_drive_lock",
  "m2_nvme_lock",
  "ram_warning",
  "expansion_lock",
  "software_deprecation",
  "hardware_change",
] as const;
export type PolicyArea = (typeof POLICY_AREAS)[number];
export const PolicyAreaSchema = z.enum(POLICY_AREAS);

export const POLICY_SEVERITIES = ["restrictive", "partial_reversal", "open", "info"] as const;
export type PolicySeverity = (typeof POLICY_SEVERITIES)[number];
export const PolicySeveritySchema = z.enum(POLICY_SEVERITIES);

export const PolicyTimelineEventSchema = z.object({
  id: SlugSchema,
  brand_id: SlugSchema,
  event_date: IsoDateSchema,
  os_version: z.string().trim().min(1).nullable().default(null),
  affected_models: z.array(z.string().trim().min(1)).min(1),
  policy_area: PolicyAreaSchema,
  severity: PolicySeveritySchema,
  title_en: z.string().trim().min(1),
  summary_en: z.string().trim().min(1),
  source_url: HttpsUrlSchema,
  confidence: ConfidenceTierSchema,
  verified_date: IsoDateSchema,
});
export type PolicyTimelineEvent = z.infer<typeof PolicyTimelineEventSchema>;
