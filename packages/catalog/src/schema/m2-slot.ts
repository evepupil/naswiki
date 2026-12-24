import { z } from "zod";
import { ConfidenceTierSchema, HttpsUrlSchema, IsoDateSchema, SlugSchema } from "./common.js";

export const M2_FORM_FACTORS = ["2230", "2242", "2260", "2280", "22110"] as const;
export type M2FormFactor = (typeof M2_FORM_FACTORS)[number];
export const M2FormFactorSchema = z.enum(M2_FORM_FACTORS);

export const M2_INTERFACE_TYPES = ["nvme_pcie", "sata_m2", "nvme_or_sata"] as const;
export type M2InterfaceType = (typeof M2_INTERFACE_TYPES)[number];
export const M2InterfaceTypeSchema = z.enum(M2_INTERFACE_TYPES);

export const M2_ALLOWED_USAGES = ["cache_only", "hcl_pool", "open_pool", "os_and_pool"] as const;
export type M2AllowedUsage = (typeof M2_ALLOWED_USAGES)[number];
export const M2AllowedUsageSchema = z.enum(M2_ALLOWED_USAGES);

const MAX_MBPS_PER_LANE_BY_GEN: Record<2 | 3 | 4 | 5, number> = {
  2: 550,
  3: 1100,
  4: 2100,
  5: 4200,
};

export const NasM2SlotSchema = z
  .object({
    id: SlugSchema,
    nas_id: SlugSchema,
    slot_index: z.int().min(1).max(16),
    form_factors: z.array(M2FormFactorSchema).min(1),
    interface_type: M2InterfaceTypeSchema,
    pcie_gen: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).nullable(),
    pcie_lanes: z.union([z.literal(1), z.literal(2), z.literal(4)]).nullable(),
    effective_max_mbps: z.int().positive().max(20000),
    allowed_usage: M2AllowedUsageSchema,
    heatsink_clearance_mm: z.number().positive().max(50).nullable().default(null),
    confidence: ConfidenceTierSchema,
    source_url: HttpsUrlSchema,
    verified_date: IsoDateSchema,
    notes: z.string().trim().min(1).nullable().default(null),
  })
  .superRefine((slot, ctx) => {
    if (slot.interface_type !== "sata_m2") {
      if (slot.pcie_gen === null || slot.pcie_lanes === null) {
        ctx.addIssue({
          code: "custom",
          path: ["pcie_gen"],
          message: "NVMe M.2 slots must specify both pcie_gen and pcie_lanes",
        });
        return;
      }
      const ceilingMbps = MAX_MBPS_PER_LANE_BY_GEN[slot.pcie_gen] * slot.pcie_lanes;
      if (slot.effective_max_mbps > ceilingMbps) {
        ctx.addIssue({
          code: "custom",
          path: ["effective_max_mbps"],
          message: `effective_max_mbps (${String(slot.effective_max_mbps)}) exceeds physical ceiling (${String(ceilingMbps)} MB/s) for PCIe Gen${String(slot.pcie_gen)} x${String(slot.pcie_lanes)}`,
        });
      }
    } else if (slot.effective_max_mbps > 650) {
      ctx.addIssue({
        code: "custom",
        path: ["effective_max_mbps"],
        message: "SATA M.2 slots cannot exceed 650 MB/s effective throughput",
      });
    }
  });

export type NasM2Slot = z.infer<typeof NasM2SlotSchema>;
