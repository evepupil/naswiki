import { z } from "zod";
import { ConfidenceTierSchema, HttpsUrlSchema, IsoDateSchema, SlugSchema } from "./common.js";

export const CPU_VENDORS = ["Intel", "AMD", "ARM", "Realtek", "Annapurna", "Rockchip", "Marvell", "Other"] as const;
export type CpuVendor = (typeof CPU_VENDORS)[number];
export const CpuVendorSchema = z.enum(CPU_VENDORS);

export const HDR_TONE_MAPPING_TIERS = [
  "none",
  "software_only",
  "quicksync_basic",
  "quicksync_hdr",
  "quicksync_hdr_av1",
  "high_perf",
] as const;
export type HdrToneMappingTier = (typeof HDR_TONE_MAPPING_TIERS)[number];
export const HdrToneMappingTierSchema = z.enum(HDR_TONE_MAPPING_TIERS);

export const IMMICH_ACCEL_MODES = ["cpu_only", "openvino_igpu", "cuda"] as const;
export type ImmichAccelMode = (typeof IMMICH_ACCEL_MODES)[number];
export const ImmichAccelModeSchema = z.enum(IMMICH_ACCEL_MODES);

export const CpuProfileSchema = z
  .object({
    id: SlugSchema,
    name: z.string().trim().min(1),
    vendor: CpuVendorSchema,
    architecture: z.string().trim().min(1),
    cores: z.int().min(1).max(128),
    threads: z.int().min(1).max(256),
    base_clock_ghz: z.number().positive().max(10).nullable().default(null),
    boost_clock_ghz: z.number().positive().max(10).nullable().default(null),
    tdp_w: z.number().nonnegative().max(300).nullable().default(null),
    has_igpu: z.boolean(),
    igpu_name: z.string().trim().min(1).nullable().default(null),
    codec_h264: z.boolean(),
    codec_hevc_10bit: z.boolean(),
    codec_av1_decode: z.boolean(),
    codec_av1_encode: z.boolean(),
    hdr_tone_mapping_tier: HdrToneMappingTierSchema,
    est_4k_streams: z.int().min(0).max(32),
    immich_accel: ImmichAccelModeSchema,
    ecc_supported: z.boolean(),
    passmark_score: z.int().positive().nullable().default(null),
    confidence: ConfidenceTierSchema,
    source_url: HttpsUrlSchema,
    verified_date: IsoDateSchema,
    notes: z.string().trim().min(1).nullable().default(null),
  })
  .superRefine((cpu, ctx) => {
    if (cpu.threads < cpu.cores) {
      ctx.addIssue({
        code: "custom",
        path: ["threads"],
        message: "CPU threads must be greater than or equal to cores",
      });
    }
    if (!cpu.has_igpu) {
      if (cpu.igpu_name !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["igpu_name"],
          message: "CPU with has_igpu=false must have igpu_name=null",
        });
      }
      if (cpu.est_4k_streams > 0) {
        ctx.addIssue({
          code: "custom",
          path: ["est_4k_streams"],
          message: "CPU with has_igpu=false must report est_4k_streams=0 for hardware 4K transcoding",
        });
      }
      if (cpu.hdr_tone_mapping_tier !== "none" && cpu.hdr_tone_mapping_tier !== "software_only") {
        ctx.addIssue({
          code: "custom",
          path: ["hdr_tone_mapping_tier"],
          message: "CPU without iGPU cannot claim a hardware HDR tone mapping tier",
        });
      }
      if (cpu.immich_accel === "openvino_igpu") {
        ctx.addIssue({
          code: "custom",
          path: ["immich_accel"],
          message: "CPU without iGPU cannot use openvino_igpu acceleration",
        });
      }
    } else if (cpu.igpu_name === null) {
      ctx.addIssue({
        code: "custom",
        path: ["igpu_name"],
        message: "CPU with has_igpu=true must specify igpu_name",
      });
    }
    if (cpu.base_clock_ghz !== null && cpu.boost_clock_ghz !== null && cpu.boost_clock_ghz < cpu.base_clock_ghz) {
      ctx.addIssue({
        code: "custom",
        path: ["boost_clock_ghz"],
        message: "boost_clock_ghz must be greater than or equal to base_clock_ghz",
      });
    }
  });

export type CpuProfile = z.infer<typeof CpuProfileSchema>;
