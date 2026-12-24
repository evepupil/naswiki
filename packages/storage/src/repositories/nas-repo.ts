import {
  CompatibilityReportSchema,
  NasM2SlotSchema,
  NasModelSchema,
  type CompatibilityReport,
  type NasM2Slot,
  type NasModel,
} from "@homenas/catalog";
import type { SqliteDatabase } from "../db.js";

interface NasModelRow {
  readonly id: string;
  readonly brand_id: string;
  readonly model_name: string;
  readonly full_name: string;
  readonly series: string | null;
  readonly device_class: string;
  readonly form_factor: string;
  readonly status: string;
  readonly release_year: number;
  readonly predecessor_id: string | null;
  readonly cpu_id: string;
  readonly os_name: string;
  readonly supports_third_party_os: number;
  readonly bays_35_sata: number;
  readonly bays_25_dedicated: number;
  readonly max_bays_with_expansion: number;
  readonly expansion_port_protocol: string;
  readonly expansion_unit_models_json: string;
  readonly sata_drive_lock_policy: string;
  readonly m2_drive_lock_policy: string;
  readonly drive_lock_min_os_ver: string | null;
  readonly drive_lock_script_workaround: number;
  readonly drive_lock_script_url: string | null;
  readonly drive_lock_notes: string | null;
  readonly ram_stock_gb: number;
  readonly ram_type: string;
  readonly ram_form_factor: string;
  readonly ram_slots_total: number;
  readonly ram_soldered_gb: number;
  readonly ram_official_max_gb: number;
  readonly ram_community_max_gb: number | null;
  readonly ram_ecc_supported: number;
  readonly ram_confidence: string;
  readonly ram_notes: string | null;
  readonly lan_ports_json: string;
  readonly max_native_lan_gbps: number;
  readonly pcie_expansion_slot: string;
  readonly pcie_expansion_notes: string | null;
  readonly usb_ports_summary: string | null;
  readonly hdmi_port: string | null;
  readonly power_sleep_w: number | null;
  readonly power_idle_w: number | null;
  readonly power_load_w: number | null;
  readonly power_psu_w: number | null;
  readonly power_confidence: string;
  readonly power_missing_reason: string | null;
  readonly noise_idle_dba: number | null;
  readonly noise_load_dba: number | null;
  readonly noise_missing_reason: string | null;
  readonly dimensions_mm_json: string | null;
  readonly weight_kg: number | null;
  readonly msrp_usd: number | null;
  readonly msrp_eur: number | null;
  readonly msrp_jpy: number | null;
  readonly official_product_url: string;
  readonly image_url: string | null;
  readonly confidence: string;
  readonly source_urls_json: string;
  readonly verified_date: string;
  readonly notes: string | null;
}

interface NasM2SlotRow {
  readonly id: string;
  readonly nas_id: string;
  readonly slot_index: number;
  readonly form_factors_json: string;
  readonly interface_type: string;
  readonly pcie_gen: number | null;
  readonly pcie_lanes: number | null;
  readonly effective_max_mbps: number;
  readonly allowed_usage: string;
  readonly heatsink_clearance_mm: number | null;
  readonly confidence: string;
  readonly source_url: string;
  readonly verified_date: string;
  readonly notes: string | null;
}

interface CompatibilityReportRow {
  readonly id: string;
  readonly nas_id: string;
  readonly part_category: string;
  readonly part_ref_id: string | null;
  readonly part_label: string;
  readonly official_status: string;
  readonly community_status: string;
  readonly min_os_ver: string | null;
  readonly confidence: string;
  readonly source_url: string;
  readonly verified_date: string;
  readonly notes: string | null;
}

export function upsertNasModels(db: SqliteDatabase, models: readonly NasModel[]): void {
  const stmt = db.prepare(`
    INSERT INTO nas_models (
      id, brand_id, model_name, full_name, series, device_class, form_factor, status,
      release_year, predecessor_id, cpu_id, os_name, supports_third_party_os,
      bays_35_sata, bays_25_dedicated, max_bays_with_expansion, expansion_port_protocol,
      expansion_unit_models_json, sata_drive_lock_policy, m2_drive_lock_policy,
      drive_lock_min_os_ver, drive_lock_script_workaround, drive_lock_script_url,
      drive_lock_notes, ram_stock_gb, ram_type, ram_form_factor, ram_slots_total,
      ram_soldered_gb, ram_official_max_gb, ram_community_max_gb, ram_ecc_supported,
      ram_confidence, ram_notes, lan_ports_json, max_native_lan_gbps, pcie_expansion_slot,
      pcie_expansion_notes, usb_ports_summary, hdmi_port, power_sleep_w, power_idle_w,
      power_load_w, power_psu_w, power_confidence, power_missing_reason, noise_idle_dba,
      noise_load_dba, noise_missing_reason, dimensions_mm_json, weight_kg, msrp_usd,
      msrp_eur, msrp_jpy, official_product_url, image_url, confidence, source_urls_json,
      verified_date, notes
    ) VALUES (
      @id, @brand_id, @model_name, @full_name, @series, @device_class, @form_factor, @status,
      @release_year, @predecessor_id, @cpu_id, @os_name, @supports_third_party_os,
      @bays_35_sata, @bays_25_dedicated, @max_bays_with_expansion, @expansion_port_protocol,
      @expansion_unit_models_json, @sata_drive_lock_policy, @m2_drive_lock_policy,
      @drive_lock_min_os_ver, @drive_lock_script_workaround, @drive_lock_script_url,
      @drive_lock_notes, @ram_stock_gb, @ram_type, @ram_form_factor, @ram_slots_total,
      @ram_soldered_gb, @ram_official_max_gb, @ram_community_max_gb, @ram_ecc_supported,
      @ram_confidence, @ram_notes, @lan_ports_json, @max_native_lan_gbps, @pcie_expansion_slot,
      @pcie_expansion_notes, @usb_ports_summary, @hdmi_port, @power_sleep_w, @power_idle_w,
      @power_load_w, @power_psu_w, @power_confidence, @power_missing_reason, @noise_idle_dba,
      @noise_load_dba, @noise_missing_reason, @dimensions_mm_json, @weight_kg, @msrp_usd,
      @msrp_eur, @msrp_jpy, @official_product_url, @image_url, @confidence, @source_urls_json,
      @verified_date, @notes
    )
    ON CONFLICT(id) DO UPDATE SET
      brand_id = excluded.brand_id,
      model_name = excluded.model_name,
      full_name = excluded.full_name,
      series = excluded.series,
      device_class = excluded.device_class,
      form_factor = excluded.form_factor,
      status = excluded.status,
      release_year = excluded.release_year,
      predecessor_id = excluded.predecessor_id,
      cpu_id = excluded.cpu_id,
      os_name = excluded.os_name,
      supports_third_party_os = excluded.supports_third_party_os,
      bays_35_sata = excluded.bays_35_sata,
      bays_25_dedicated = excluded.bays_25_dedicated,
      max_bays_with_expansion = excluded.max_bays_with_expansion,
      expansion_port_protocol = excluded.expansion_port_protocol,
      expansion_unit_models_json = excluded.expansion_unit_models_json,
      sata_drive_lock_policy = excluded.sata_drive_lock_policy,
      m2_drive_lock_policy = excluded.m2_drive_lock_policy,
      drive_lock_min_os_ver = excluded.drive_lock_min_os_ver,
      drive_lock_script_workaround = excluded.drive_lock_script_workaround,
      drive_lock_script_url = excluded.drive_lock_script_url,
      drive_lock_notes = excluded.drive_lock_notes,
      ram_stock_gb = excluded.ram_stock_gb,
      ram_type = excluded.ram_type,
      ram_form_factor = excluded.ram_form_factor,
      ram_slots_total = excluded.ram_slots_total,
      ram_soldered_gb = excluded.ram_soldered_gb,
      ram_official_max_gb = excluded.ram_official_max_gb,
      ram_community_max_gb = excluded.ram_community_max_gb,
      ram_ecc_supported = excluded.ram_ecc_supported,
      ram_confidence = excluded.ram_confidence,
      ram_notes = excluded.ram_notes,
      lan_ports_json = excluded.lan_ports_json,
      max_native_lan_gbps = excluded.max_native_lan_gbps,
      pcie_expansion_slot = excluded.pcie_expansion_slot,
      pcie_expansion_notes = excluded.pcie_expansion_notes,
      usb_ports_summary = excluded.usb_ports_summary,
      hdmi_port = excluded.hdmi_port,
      power_sleep_w = excluded.power_sleep_w,
      power_idle_w = excluded.power_idle_w,
      power_load_w = excluded.power_load_w,
      power_psu_w = excluded.power_psu_w,
      power_confidence = excluded.power_confidence,
      power_missing_reason = excluded.power_missing_reason,
      noise_idle_dba = excluded.noise_idle_dba,
      noise_load_dba = excluded.noise_load_dba,
      noise_missing_reason = excluded.noise_missing_reason,
      dimensions_mm_json = excluded.dimensions_mm_json,
      weight_kg = excluded.weight_kg,
      msrp_usd = excluded.msrp_usd,
      msrp_eur = excluded.msrp_eur,
      msrp_jpy = excluded.msrp_jpy,
      official_product_url = excluded.official_product_url,
      image_url = excluded.image_url,
      confidence = excluded.confidence,
      source_urls_json = excluded.source_urls_json,
      verified_date = excluded.verified_date,
      notes = excluded.notes
  `);

  // Insert models with null predecessor first so self-referential FK predecessor_id always resolves cleanly.
  const ordered = [...models].sort((a, b) => {
    if (a.predecessor_id === null && b.predecessor_id !== null) return -1;
    if (a.predecessor_id !== null && b.predecessor_id === null) return 1;
    return a.release_year - b.release_year;
  });

  // Two-pass upsert for predecessor_id in case a chain appears in arbitrary order.
  for (const nas of ordered) {
    stmt.run({
      id: nas.id,
      brand_id: nas.brand_id,
      model_name: nas.model_name,
      full_name: nas.full_name,
      series: nas.series,
      device_class: nas.device_class,
      form_factor: nas.form_factor,
      status: nas.status,
      release_year: nas.release_year,
      predecessor_id: null,
      cpu_id: nas.cpu_id,
      os_name: nas.os_name,
      supports_third_party_os: nas.supports_third_party_os ? 1 : 0,
      bays_35_sata: nas.bays_35_sata,
      bays_25_dedicated: nas.bays_25_dedicated,
      max_bays_with_expansion: nas.max_bays_with_expansion,
      expansion_port_protocol: nas.expansion_port_protocol,
      expansion_unit_models_json: JSON.stringify(nas.expansion_unit_models),
      sata_drive_lock_policy: nas.sata_drive_lock_policy,
      m2_drive_lock_policy: nas.m2_drive_lock_policy,
      drive_lock_min_os_ver: nas.drive_lock_min_os_ver,
      drive_lock_script_workaround: nas.drive_lock_script_workaround ? 1 : 0,
      drive_lock_script_url: nas.drive_lock_script_url,
      drive_lock_notes: nas.drive_lock_notes,
      ram_stock_gb: nas.ram_stock_gb,
      ram_type: nas.ram_type,
      ram_form_factor: nas.ram_form_factor,
      ram_slots_total: nas.ram_slots_total,
      ram_soldered_gb: nas.ram_soldered_gb,
      ram_official_max_gb: nas.ram_official_max_gb,
      ram_community_max_gb: nas.ram_community_max_gb,
      ram_ecc_supported: nas.ram_ecc_supported ? 1 : 0,
      ram_confidence: nas.ram_confidence,
      ram_notes: nas.ram_notes,
      lan_ports_json: JSON.stringify(nas.lan_ports),
      max_native_lan_gbps: nas.max_native_lan_gbps,
      pcie_expansion_slot: nas.pcie_expansion_slot,
      pcie_expansion_notes: nas.pcie_expansion_notes,
      usb_ports_summary: nas.usb_ports_summary,
      hdmi_port: nas.hdmi_port,
      power_sleep_w: nas.power_sleep_w,
      power_idle_w: nas.power_idle_w,
      power_load_w: nas.power_load_w,
      power_psu_w: nas.power_psu_w,
      power_confidence: nas.power_confidence,
      power_missing_reason: nas.power_missing_reason,
      noise_idle_dba: nas.noise_idle_dba,
      noise_load_dba: nas.noise_load_dba,
      noise_missing_reason: nas.noise_missing_reason,
      dimensions_mm_json: nas.dimensions_mm !== null ? JSON.stringify(nas.dimensions_mm) : null,
      weight_kg: nas.weight_kg,
      msrp_usd: nas.msrp_usd,
      msrp_eur: nas.msrp_eur,
      msrp_jpy: nas.msrp_jpy,
      official_product_url: nas.official_product_url,
      image_url: nas.image_url,
      confidence: nas.confidence,
      source_urls_json: JSON.stringify(nas.source_urls),
      verified_date: nas.verified_date,
      notes: nas.notes,
    });
  }

  const updatePredStmt = db.prepare("UPDATE nas_models SET predecessor_id = ? WHERE id = ?");
  for (const nas of ordered) {
    if (nas.predecessor_id !== null) {
      updatePredStmt.run(nas.predecessor_id, nas.id);
    }
  }
}

export function listNasModels(db: SqliteDatabase): NasModel[] {
  const rows = db.prepare("SELECT * FROM nas_models ORDER BY id ASC").all() as NasModelRow[];
  return rows.map((row) =>
    NasModelSchema.parse({
      id: row.id,
      brand_id: row.brand_id,
      model_name: row.model_name,
      full_name: row.full_name,
      series: row.series,
      device_class: row.device_class,
      form_factor: row.form_factor,
      status: row.status,
      release_year: row.release_year,
      predecessor_id: row.predecessor_id,
      cpu_id: row.cpu_id,
      os_name: row.os_name,
      supports_third_party_os: row.supports_third_party_os === 1,
      bays_35_sata: row.bays_35_sata,
      bays_25_dedicated: row.bays_25_dedicated,
      max_bays_with_expansion: row.max_bays_with_expansion,
      expansion_port_protocol: row.expansion_port_protocol,
      expansion_unit_models: JSON.parse(row.expansion_unit_models_json) as unknown,
      sata_drive_lock_policy: row.sata_drive_lock_policy,
      m2_drive_lock_policy: row.m2_drive_lock_policy,
      drive_lock_min_os_ver: row.drive_lock_min_os_ver,
      drive_lock_script_workaround: row.drive_lock_script_workaround === 1,
      drive_lock_script_url: row.drive_lock_script_url,
      drive_lock_notes: row.drive_lock_notes,
      ram_stock_gb: row.ram_stock_gb,
      ram_type: row.ram_type,
      ram_form_factor: row.ram_form_factor,
      ram_slots_total: row.ram_slots_total,
      ram_soldered_gb: row.ram_soldered_gb,
      ram_official_max_gb: row.ram_official_max_gb,
      ram_community_max_gb: row.ram_community_max_gb,
      ram_ecc_supported: row.ram_ecc_supported === 1,
      ram_confidence: row.ram_confidence,
      ram_notes: row.ram_notes,
      lan_ports: JSON.parse(row.lan_ports_json) as unknown,
      max_native_lan_gbps: row.max_native_lan_gbps,
      pcie_expansion_slot: row.pcie_expansion_slot,
      pcie_expansion_notes: row.pcie_expansion_notes,
      usb_ports_summary: row.usb_ports_summary,
      hdmi_port: row.hdmi_port,
      power_sleep_w: row.power_sleep_w,
      power_idle_w: row.power_idle_w,
      power_load_w: row.power_load_w,
      power_psu_w: row.power_psu_w,
      power_confidence: row.power_confidence,
      power_missing_reason: row.power_missing_reason,
      noise_idle_dba: row.noise_idle_dba,
      noise_load_dba: row.noise_load_dba,
      noise_missing_reason: row.noise_missing_reason,
      dimensions_mm: row.dimensions_mm_json !== null ? (JSON.parse(row.dimensions_mm_json) as unknown) : null,
      weight_kg: row.weight_kg,
      msrp_usd: row.msrp_usd,
      msrp_eur: row.msrp_eur,
      msrp_jpy: row.msrp_jpy,
      official_product_url: row.official_product_url,
      image_url: row.image_url,
      confidence: row.confidence,
      source_urls: JSON.parse(row.source_urls_json) as unknown,
      verified_date: row.verified_date,
      notes: row.notes,
    }),
  );
}

export function upsertNasM2Slots(db: SqliteDatabase, slots: readonly NasM2Slot[]): void {
  const stmt = db.prepare(`
    INSERT INTO nas_m2_slots (
      id, nas_id, slot_index, form_factors_json, interface_type, pcie_gen, pcie_lanes,
      effective_max_mbps, allowed_usage, heatsink_clearance_mm, confidence, source_url,
      verified_date, notes
    ) VALUES (
      @id, @nas_id, @slot_index, @form_factors_json, @interface_type, @pcie_gen, @pcie_lanes,
      @effective_max_mbps, @allowed_usage, @heatsink_clearance_mm, @confidence, @source_url,
      @verified_date, @notes
    )
    ON CONFLICT(id) DO UPDATE SET
      nas_id = excluded.nas_id,
      slot_index = excluded.slot_index,
      form_factors_json = excluded.form_factors_json,
      interface_type = excluded.interface_type,
      pcie_gen = excluded.pcie_gen,
      pcie_lanes = excluded.pcie_lanes,
      effective_max_mbps = excluded.effective_max_mbps,
      allowed_usage = excluded.allowed_usage,
      heatsink_clearance_mm = excluded.heatsink_clearance_mm,
      confidence = excluded.confidence,
      source_url = excluded.source_url,
      verified_date = excluded.verified_date,
      notes = excluded.notes
  `);

  for (const slot of slots) {
    stmt.run({
      id: slot.id,
      nas_id: slot.nas_id,
      slot_index: slot.slot_index,
      form_factors_json: JSON.stringify(slot.form_factors),
      interface_type: slot.interface_type,
      pcie_gen: slot.pcie_gen,
      pcie_lanes: slot.pcie_lanes,
      effective_max_mbps: slot.effective_max_mbps,
      allowed_usage: slot.allowed_usage,
      heatsink_clearance_mm: slot.heatsink_clearance_mm,
      confidence: slot.confidence,
      source_url: slot.source_url,
      verified_date: slot.verified_date,
      notes: slot.notes,
    });
  }
}

export function listNasM2Slots(db: SqliteDatabase): NasM2Slot[] {
  const rows = db.prepare("SELECT * FROM nas_m2_slots ORDER BY nas_id ASC, slot_index ASC").all() as NasM2SlotRow[];
  return rows.map((row) =>
    NasM2SlotSchema.parse({
      id: row.id,
      nas_id: row.nas_id,
      slot_index: row.slot_index,
      form_factors: JSON.parse(row.form_factors_json) as unknown,
      interface_type: row.interface_type,
      pcie_gen: row.pcie_gen,
      pcie_lanes: row.pcie_lanes,
      effective_max_mbps: row.effective_max_mbps,
      allowed_usage: row.allowed_usage,
      heatsink_clearance_mm: row.heatsink_clearance_mm,
      confidence: row.confidence,
      source_url: row.source_url,
      verified_date: row.verified_date,
      notes: row.notes,
    }),
  );
}

export function upsertCompatibilityReports(db: SqliteDatabase, reports: readonly CompatibilityReport[]): void {
  const stmt = db.prepare(`
    INSERT INTO compatibility_reports (
      id, nas_id, part_category, part_ref_id, part_label, official_status,
      community_status, min_os_ver, confidence, source_url, verified_date, notes
    ) VALUES (
      @id, @nas_id, @part_category, @part_ref_id, @part_label, @official_status,
      @community_status, @min_os_ver, @confidence, @source_url, @verified_date, @notes
    )
    ON CONFLICT(id) DO UPDATE SET
      nas_id = excluded.nas_id,
      part_category = excluded.part_category,
      part_ref_id = excluded.part_ref_id,
      part_label = excluded.part_label,
      official_status = excluded.official_status,
      community_status = excluded.community_status,
      min_os_ver = excluded.min_os_ver,
      confidence = excluded.confidence,
      source_url = excluded.source_url,
      verified_date = excluded.verified_date,
      notes = excluded.notes
  `);

  for (const report of reports) {
    stmt.run({
      id: report.id,
      nas_id: report.nas_id,
      part_category: report.part_category,
      part_ref_id: report.part_ref_id,
      part_label: report.part_label,
      official_status: report.official_status,
      community_status: report.community_status,
      min_os_ver: report.min_os_ver,
      confidence: report.confidence,
      source_url: report.source_url,
      verified_date: report.verified_date,
      notes: report.notes,
    });
  }
}

export function listCompatibilityReports(db: SqliteDatabase): CompatibilityReport[] {
  const rows = db
    .prepare("SELECT * FROM compatibility_reports ORDER BY nas_id ASC, id ASC")
    .all() as CompatibilityReportRow[];
  return rows.map((row) => CompatibilityReportSchema.parse(row));
}
