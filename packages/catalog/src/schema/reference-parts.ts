import { z } from "zod";
import { ConfidenceTierSchema, HttpsUrlSchema, IsoDateSchema, SlugSchema } from "./common.js";

export const HDD_FORM_FACTORS = ["3.5_sata", "2.5_sata"] as const;
export type HddFormFactor = (typeof HDD_FORM_FACTORS)[number];
export const HddFormFactorSchema = z.enum(HDD_FORM_FACTORS);

export const RECORDING_TECHS = ["CMR", "SMR"] as const;
export type RecordingTech = (typeof RECORDING_TECHS)[number];
export const RecordingTechSchema = z.enum(RECORDING_TECHS);

const WD_RED_SMR_EFAX_CODE_RE = /^WD[2346]0EFAX\b/i;

/**
 * Checks whether a drive model is one of the known WD Red 2/3/4/6TB EFAX SMR SKUs.
 */
export function isWdRedSmrEfaxModel(brand: string, modelCode: string, capacityTb: number): boolean {
  const normalizedCode = modelCode.trim().toUpperCase();
  if (WD_RED_SMR_EFAX_CODE_RE.test(normalizedCode)) {
    return true;
  }
  const isWd = brand.toLowerCase().includes("western digital") || brand.toLowerCase() === "wd";
  return isWd && normalizedCode.includes("EFAX") && capacityTb <= 6;
}

export const RefHddSchema = z
  .object({
    id: SlugSchema,
    brand: z.string().trim().min(1),
    series: z.string().trim().min(1),
    model_code: z.string().trim().min(1),
    capacity_tb: z.number().positive().max(40),
    form_factor: HddFormFactorSchema,
    recording_tech: RecordingTechSchema,
    rpm: z.int().min(4200).max(15000),
    cache_mb: z.int().min(16).max(2048),
    has_tler_erc: z.boolean(),
    raid_safe: z.boolean(),
    workload_rating_tb_yr: z.int().positive().max(1000).nullable().default(null),
    warranty_years: z.int().min(1).max(10),
    power_idle_w: z.number().nonnegative().max(30),
    power_load_w: z.number().nonnegative().max(40),
    noise_idle_dba: z.number().positive().max(50).nullable().default(null),
    noise_seek_dba: z.number().positive().max(60).nullable().default(null),
    msrp_usd: z.number().positive().max(5000),
    msrp_eur: z.number().positive().max(5000).nullable().default(null),
    msrp_jpy: z.number().positive().max(750000).nullable().default(null),
    recommended_cmr_replacement_id: SlugSchema.nullable().default(null),
    affiliate_brand_key: z.string().trim().min(1).nullable().default(null),
    official_url: HttpsUrlSchema,
    confidence: ConfidenceTierSchema,
    source_url: HttpsUrlSchema,
    verified_date: IsoDateSchema,
    notes: z.string().trim().min(1).nullable().default(null),
  })
  .superRefine((hdd, ctx) => {
    if (hdd.recording_tech === "SMR" && hdd.raid_safe) {
      ctx.addIssue({
        code: "custom",
        path: ["raid_safe"],
        message: "SMR drives must have raid_safe=false and cannot be marked RAID-safe",
      });
    }

    if (isWdRedSmrEfaxModel(hdd.brand, hdd.model_code, hdd.capacity_tb)) {
      if (hdd.recording_tech !== "SMR") {
        ctx.addIssue({
          code: "custom",
          path: ["recording_tech"],
          message: `WD Red EFAX 2/3/4/6TB model (${hdd.model_code}) is DM-SMR and must be labeled recording_tech='SMR'`,
        });
      }
      if (hdd.raid_safe) {
        ctx.addIssue({
          code: "custom",
          path: ["raid_safe"],
          message: `WD Red EFAX 2/3/4/6TB model (${hdd.model_code}) must be marked raid_safe=false`,
        });
      }
    }

    if (hdd.power_idle_w > hdd.power_load_w) {
      ctx.addIssue({
        code: "custom",
        path: ["power_idle_w"],
        message: "HDD power_idle_w must not exceed power_load_w",
      });
    }
  });

export type RefHdd = z.infer<typeof RefHddSchema>;

export const DDR_GENERATIONS = ["DDR3", "DDR4", "DDR5"] as const;
export type DdrGeneration = (typeof DDR_GENERATIONS)[number];
export const DdrGenerationSchema = z.enum(DDR_GENERATIONS);

export const RAM_MODULE_FORM_FACTORS = ["SO-DIMM", "UDIMM"] as const;
export type RamModuleFormFactor = (typeof RAM_MODULE_FORM_FACTORS)[number];
export const RamModuleFormFactorSchema = z.enum(RAM_MODULE_FORM_FACTORS);

export const RefRamModuleSchema = z.object({
  id: SlugSchema,
  brand: z.string().trim().min(1),
  part_number: z.string().trim().min(1),
  capacity_gb: z.int().min(2).max(128),
  ddr_gen: DdrGenerationSchema,
  speed_mts: z.int().min(1333).max(8400),
  ecc: z.boolean(),
  form_factor: RamModuleFormFactorSchema,
  voltage_v: z.number().positive().max(2),
  is_vendor_original: z.boolean(),
  msrp_usd: z.number().positive().max(2000),
  msrp_eur: z.number().positive().max(2000).nullable().default(null),
  msrp_jpy: z.number().positive().max(300000).nullable().default(null),
  confidence: ConfidenceTierSchema,
  source_url: HttpsUrlSchema,
  verified_date: IsoDateSchema,
  notes: z.string().trim().min(1).nullable().default(null),
});

export type RefRamModule = z.infer<typeof RefRamModuleSchema>;

export const UPS_WAVEFORMS = ["simulated_sine", "pure_sine"] as const;
export type UpsWaveform = (typeof UPS_WAVEFORMS)[number];
export const UpsWaveformSchema = z.enum(UPS_WAVEFORMS);

export const RefUpsTierSchema = z
  .object({
    id: SlugSchema,
    tier_label: z.string().trim().min(1),
    representative_model: z.string().trim().min(1),
    brand: z.string().trim().min(1),
    va_rating: z.int().min(300).max(5000),
    watt_rating: z.int().min(180).max(4500),
    battery_wh: z.number().positive().max(3000),
    usable_efficiency: z.number().min(0.5).max(0.95),
    waveform: UpsWaveformSchema,
    has_usb_hid_nut: z.boolean(),
    msrp_usd: z.number().positive().max(3000),
    msrp_eur: z.number().positive().max(3000).nullable().default(null),
    msrp_jpy: z.number().positive().max(450000).nullable().default(null),
    confidence: ConfidenceTierSchema,
    source_url: HttpsUrlSchema,
    verified_date: IsoDateSchema,
    notes: z.string().trim().min(1).nullable().default(null),
  })
  .superRefine((ups, ctx) => {
    if (ups.watt_rating > ups.va_rating) {
      ctx.addIssue({
        code: "custom",
        path: ["watt_rating"],
        message: "UPS watt_rating cannot exceed va_rating",
      });
    }
  });

export type RefUpsTier = z.infer<typeof RefUpsTierSchema>;
