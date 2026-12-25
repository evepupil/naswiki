import { z } from "zod";
import { ConfidenceTierSchema, HttpsUrlSchema, IsoDateSchema, MissingReasonSchema, SlugSchema } from "./common.js";

export const NAS_DEVICE_CLASSES = ["nas"] as const;
export type NasDeviceClass = (typeof NAS_DEVICE_CLASSES)[number];
export const NasDeviceClassSchema = z.enum(NAS_DEVICE_CLASSES);

export const NAS_FORM_FACTORS = ["desktop", "all_flash", "rackmount_1u", "rackmount_2u", "compact"] as const;
export type NasFormFactor = (typeof NAS_FORM_FACTORS)[number];
export const NasFormFactorSchema = z.enum(NAS_FORM_FACTORS);

export const NAS_AVAILABILITY_STATUSES = ["current", "discontinued", "upcoming"] as const;
export type NasAvailabilityStatus = (typeof NAS_AVAILABILITY_STATUSES)[number];
export const NasAvailabilityStatusSchema = z.enum(NAS_AVAILABILITY_STATUSES);

export const EXPANSION_PORT_PROTOCOLS = [
  "none",
  "esata_dx517",
  "usbc_proprietary_dx525",
  "usb_generic",
  "sas_sff",
  "pcie_external",
] as const;
export type ExpansionPortProtocol = (typeof EXPANSION_PORT_PROTOCOLS)[number];
export const ExpansionPortProtocolSchema = z.enum(EXPANSION_PORT_PROTOCOLS);

export const SATA_DRIVE_LOCK_POLICIES = ["open", "warn_only", "hcl_required_pool", "vendor_locked"] as const;
export type SataDriveLockPolicy = (typeof SATA_DRIVE_LOCK_POLICIES)[number];
export const SataDriveLockPolicySchema = z.enum(SATA_DRIVE_LOCK_POLICIES);

export const M2_DRIVE_LOCK_POLICIES = [
  "open",
  "warn_only",
  "hcl_required_pool",
  "cache_only_hcl",
  "vendor_locked",
  "not_applicable",
] as const;
export type M2DriveLockPolicy = (typeof M2_DRIVE_LOCK_POLICIES)[number];
export const M2DriveLockPolicySchema = z.enum(M2_DRIVE_LOCK_POLICIES);

export const RAM_TYPES = ["DDR3", "DDR4", "DDR4_ECC", "DDR5", "DDR5_ECC", "LPDDR4X", "LPDDR5"] as const;
export type RamType = (typeof RAM_TYPES)[number];
export const RamTypeSchema = z.enum(RAM_TYPES);

export const RAM_FORM_FACTORS = ["SO-DIMM", "UDIMM", "soldered_only"] as const;
export type RamFormFactor = (typeof RAM_FORM_FACTORS)[number];
export const RamFormFactorSchema = z.enum(RAM_FORM_FACTORS);

export const POWER_MEASUREMENT_BASES = ["populated_drives", "diskless"] as const;
export type PowerMeasurementBasis = (typeof POWER_MEASUREMENT_BASES)[number];
export const PowerMeasurementBasisSchema = z.enum(POWER_MEASUREMENT_BASES);

export const PCIE_EXPANSION_SLOTS = [
  "none",
  "proprietary_mini_10g",
  "pcie_gen3_x2_half",
  "pcie_gen3_x4_half",
  "pcie_gen3_x8_half",
  "pcie_gen4_x4_half",
  "pcie_gen4_x8_half",
] as const;
export type PcieExpansionSlot = (typeof PCIE_EXPANSION_SLOTS)[number];
export const PcieExpansionSlotSchema = z.enum(PCIE_EXPANSION_SLOTS);

export const LanPortSchema = z.object({
  speed_gbps: z.union([z.literal(1), z.literal(2.5), z.literal(5), z.literal(10), z.literal(25)]),
  count: z.int().min(1).max(16),
  connector: z.enum(["rj45", "sfp_plus"]),
});
export type LanPort = z.infer<typeof LanPortSchema>;

export const DimensionsMmSchema = z.object({
  width: z.number().positive().max(2000),
  height: z.number().positive().max(2000),
  depth: z.number().positive().max(2000),
});
export type DimensionsMm = z.infer<typeof DimensionsMmSchema>;

export const NasModelSchema = z
  .object({
    id: SlugSchema,
    brand_id: SlugSchema,
    model_name: z.string().trim().min(1),
    full_name: z.string().trim().min(1),
    series: z.string().trim().min(1).nullable().default(null),
    device_class: NasDeviceClassSchema.default("nas"),
    form_factor: NasFormFactorSchema,
    status: NasAvailabilityStatusSchema,
    release_year: z.int().min(2015).max(2035),
    predecessor_id: SlugSchema.nullable().default(null),
    cpu_id: SlugSchema,
    os_name: z.string().trim().min(1),
    supports_third_party_os: z.boolean(),

    bays_35_sata: z.int().min(0).max(24),
    bays_25_dedicated: z.int().min(0).max(24).default(0),
    max_bays_with_expansion: z.int().min(0).max(64),
    expansion_port_protocol: ExpansionPortProtocolSchema,
    expansion_unit_models: z.array(z.string().trim().min(1)).default([]),

    sata_drive_lock_policy: SataDriveLockPolicySchema,
    m2_drive_lock_policy: M2DriveLockPolicySchema,
    drive_lock_min_os_ver: z.string().trim().nullable().default(null),
    drive_lock_script_workaround: z.boolean().default(false),
    drive_lock_script_url: HttpsUrlSchema.nullable().default(null),
    drive_lock_notes: z.string().trim().min(1).nullable().default(null),

    ram_stock_gb: z.number().positive().max(256),
    ram_type: RamTypeSchema,
    ram_form_factor: RamFormFactorSchema,
    ram_slots_total: z.int().min(0).max(8),
    ram_soldered_gb: z.number().nonnegative().max(128),
    ram_official_max_gb: z.number().positive().max(512),
    ram_community_max_gb: z.number().positive().max(512).nullable().default(null),
    ram_ecc_supported: z.boolean(),
    ram_confidence: ConfidenceTierSchema,
    ram_notes: z.string().trim().min(1).nullable().default(null),

    lan_ports: z.array(LanPortSchema).min(1),
    max_native_lan_gbps: z.number().positive().max(100),
    pcie_expansion_slot: PcieExpansionSlotSchema,
    pcie_expansion_notes: z.string().trim().min(1).nullable().default(null),
    usb_ports_summary: z.string().trim().min(1).nullable().default(null),
    hdmi_port: z.string().trim().min(1).nullable().default(null),

    power_sleep_w: z.number().nonnegative().max(500).nullable().default(null),
    power_idle_w: z.number().nonnegative().max(500).nullable().default(null),
    power_load_w: z.number().nonnegative().max(1000).nullable().default(null),
    power_psu_w: z.number().positive().max(2000).nullable().default(null),
    power_measurement_basis: PowerMeasurementBasisSchema.optional(),
    power_confidence: ConfidenceTierSchema,
    power_missing_reason: MissingReasonSchema.nullable().default(null),

    noise_idle_dba: z.number().positive().max(80).nullable().default(null),
    noise_load_dba: z.number().positive().max(90).nullable().default(null),
    noise_missing_reason: MissingReasonSchema.nullable().default(null),

    dimensions_mm: DimensionsMmSchema.nullable().default(null),
    weight_kg: z.number().positive().max(50).nullable().default(null),

    msrp_usd: z.number().positive().max(20000).nullable().default(null),
    msrp_eur: z.number().positive().max(20000).nullable().default(null),
    msrp_jpy: z.number().positive().max(3000000).nullable().default(null),

    official_product_url: HttpsUrlSchema,
    image_url: HttpsUrlSchema.nullable().default(null),
    confidence: ConfidenceTierSchema,
    source_urls: z.array(HttpsUrlSchema).min(1),
    verified_date: IsoDateSchema,
    notes: z.string().trim().min(1).nullable().default(null),
  })
  .superRefine((nas, ctx) => {
    const hasRestrictedSata = nas.sata_drive_lock_policy !== "open";
    const hasRestrictedM2 = nas.m2_drive_lock_policy !== "open" && nas.m2_drive_lock_policy !== "not_applicable";
    if (
      (hasRestrictedSata || hasRestrictedM2) &&
      (nas.drive_lock_min_os_ver === null || nas.drive_lock_min_os_ver.trim().length === 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["drive_lock_min_os_ver"],
        message:
          "drive_lock_min_os_ver must be a non-empty version string (e.g. 'DSM 7.3+') whenever SATA or M.2 drive lock policy is restricted",
      });
    }

    if (nas.ram_community_max_gb !== null && nas.ram_community_max_gb < nas.ram_official_max_gb) {
      ctx.addIssue({
        code: "custom",
        path: ["ram_community_max_gb"],
        message: "ram_community_max_gb must not be less than ram_official_max_gb",
      });
    }

    if (nas.ram_official_max_gb < nas.ram_stock_gb) {
      ctx.addIssue({
        code: "custom",
        path: ["ram_official_max_gb"],
        message: "ram_official_max_gb must be greater than or equal to ram_stock_gb",
      });
    }

    if (nas.ram_stock_gb < nas.ram_soldered_gb) {
      ctx.addIssue({
        code: "custom",
        path: ["ram_stock_gb"],
        message: "ram_stock_gb must be greater than or equal to ram_soldered_gb",
      });
    }

    if (nas.ram_form_factor === "soldered_only" && nas.ram_slots_total > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["ram_slots_total"],
        message: "soldered_only NAS models must have ram_slots_total=0",
      });
    }

    const totalBaseBays = nas.bays_35_sata + nas.bays_25_dedicated;
    if (nas.max_bays_with_expansion < totalBaseBays) {
      ctx.addIssue({
        code: "custom",
        path: ["max_bays_with_expansion"],
        message: "max_bays_with_expansion must be greater than or equal to total internal SATA bays",
      });
    }

    const maxLanFromPorts = Math.max(...nas.lan_ports.map((p) => p.speed_gbps));
    if (nas.max_native_lan_gbps !== maxLanFromPorts) {
      ctx.addIssue({
        code: "custom",
        path: ["max_native_lan_gbps"],
        message: `max_native_lan_gbps (${String(nas.max_native_lan_gbps)}) must equal highest lan_ports speed (${String(maxLanFromPorts)})`,
      });
    }

    if (nas.power_sleep_w !== null && nas.power_idle_w !== null && nas.power_sleep_w > nas.power_idle_w) {
      ctx.addIssue({
        code: "custom",
        path: ["power_sleep_w"],
        message: "power_sleep_w must not exceed power_idle_w",
      });
    }

    if (nas.power_idle_w !== null && nas.power_load_w !== null && nas.power_idle_w > nas.power_load_w) {
      ctx.addIssue({
        code: "custom",
        path: ["power_idle_w"],
        message: "power_idle_w must not exceed power_load_w",
      });
    }

    if (nas.power_idle_w === null && nas.power_missing_reason === null) {
      ctx.addIssue({
        code: "custom",
        path: ["power_missing_reason"],
        message: "power_missing_reason is required when power_idle_w is null",
      });
    }

    if (nas.noise_idle_dba === null && nas.noise_missing_reason === null) {
      ctx.addIssue({
        code: "custom",
        path: ["noise_missing_reason"],
        message: "noise_missing_reason is required when noise_idle_dba is null",
      });
    }
  });

export type NasModel = z.infer<typeof NasModelSchema>;
