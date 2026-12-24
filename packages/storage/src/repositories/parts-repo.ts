import {
  RefHddSchema,
  RefRamModuleSchema,
  RefUpsTierSchema,
  type RefHdd,
  type RefRamModule,
  type RefUpsTier,
} from "@homenas/catalog";
import type { SqliteDatabase } from "../db.js";

interface RefHddRow {
  readonly id: string;
  readonly brand: string;
  readonly series: string;
  readonly model_code: string;
  readonly capacity_tb: number;
  readonly form_factor: string;
  readonly recording_tech: string;
  readonly rpm: number;
  readonly cache_mb: number;
  readonly has_tler_erc: number;
  readonly raid_safe: number;
  readonly workload_rating_tb_yr: number | null;
  readonly warranty_years: number;
  readonly power_idle_w: number;
  readonly power_load_w: number;
  readonly noise_idle_dba: number | null;
  readonly noise_seek_dba: number | null;
  readonly msrp_usd: number;
  readonly msrp_eur: number | null;
  readonly msrp_jpy: number | null;
  readonly recommended_cmr_replacement_id: string | null;
  readonly affiliate_brand_key: string | null;
  readonly official_url: string;
  readonly confidence: string;
  readonly source_url: string;
  readonly verified_date: string;
  readonly notes: string | null;
}

interface RefRamModuleRow {
  readonly id: string;
  readonly brand: string;
  readonly part_number: string;
  readonly capacity_gb: number;
  readonly ddr_gen: string;
  readonly speed_mts: number;
  readonly ecc: number;
  readonly form_factor: string;
  readonly voltage_v: number;
  readonly is_vendor_original: number;
  readonly msrp_usd: number;
  readonly msrp_eur: number | null;
  readonly msrp_jpy: number | null;
  readonly confidence: string;
  readonly source_url: string;
  readonly verified_date: string;
  readonly notes: string | null;
}

interface RefUpsTierRow {
  readonly id: string;
  readonly tier_label: string;
  readonly representative_model: string;
  readonly brand: string;
  readonly va_rating: number;
  readonly watt_rating: number;
  readonly battery_wh: number;
  readonly usable_efficiency: number;
  readonly waveform: string;
  readonly has_usb_hid_nut: number;
  readonly msrp_usd: number;
  readonly msrp_eur: number | null;
  readonly msrp_jpy: number | null;
  readonly confidence: string;
  readonly source_url: string;
  readonly verified_date: string;
  readonly notes: string | null;
}

export function upsertRefHdds(db: SqliteDatabase, hdds: readonly RefHdd[]): void {
  const stmt = db.prepare(`
    INSERT INTO ref_hdds (
      id, brand, series, model_code, capacity_tb, form_factor, recording_tech, rpm,
      cache_mb, has_tler_erc, raid_safe, workload_rating_tb_yr, warranty_years,
      power_idle_w, power_load_w, noise_idle_dba, noise_seek_dba, msrp_usd, msrp_eur,
      msrp_jpy, recommended_cmr_replacement_id, affiliate_brand_key, official_url,
      confidence, source_url, verified_date, notes
    ) VALUES (
      @id, @brand, @series, @model_code, @capacity_tb, @form_factor, @recording_tech, @rpm,
      @cache_mb, @has_tler_erc, @raid_safe, @workload_rating_tb_yr, @warranty_years,
      @power_idle_w, @power_load_w, @noise_idle_dba, @noise_seek_dba, @msrp_usd, @msrp_eur,
      @msrp_jpy, @recommended_cmr_replacement_id, @affiliate_brand_key, @official_url,
      @confidence, @source_url, @verified_date, @notes
    )
    ON CONFLICT(id) DO UPDATE SET
      brand = excluded.brand,
      series = excluded.series,
      model_code = excluded.model_code,
      capacity_tb = excluded.capacity_tb,
      form_factor = excluded.form_factor,
      recording_tech = excluded.recording_tech,
      rpm = excluded.rpm,
      cache_mb = excluded.cache_mb,
      has_tler_erc = excluded.has_tler_erc,
      raid_safe = excluded.raid_safe,
      workload_rating_tb_yr = excluded.workload_rating_tb_yr,
      warranty_years = excluded.warranty_years,
      power_idle_w = excluded.power_idle_w,
      power_load_w = excluded.power_load_w,
      noise_idle_dba = excluded.noise_idle_dba,
      noise_seek_dba = excluded.noise_seek_dba,
      msrp_usd = excluded.msrp_usd,
      msrp_eur = excluded.msrp_eur,
      msrp_jpy = excluded.msrp_jpy,
      recommended_cmr_replacement_id = excluded.recommended_cmr_replacement_id,
      affiliate_brand_key = excluded.affiliate_brand_key,
      official_url = excluded.official_url,
      confidence = excluded.confidence,
      source_url = excluded.source_url,
      verified_date = excluded.verified_date,
      notes = excluded.notes
  `);

  // Two-pass upsert for self-referential recommended_cmr_replacement_id
  for (const hdd of hdds) {
    stmt.run({
      id: hdd.id,
      brand: hdd.brand,
      series: hdd.series,
      model_code: hdd.model_code,
      capacity_tb: hdd.capacity_tb,
      form_factor: hdd.form_factor,
      recording_tech: hdd.recording_tech,
      rpm: hdd.rpm,
      cache_mb: hdd.cache_mb,
      has_tler_erc: hdd.has_tler_erc ? 1 : 0,
      raid_safe: hdd.raid_safe ? 1 : 0,
      workload_rating_tb_yr: hdd.workload_rating_tb_yr,
      warranty_years: hdd.warranty_years,
      power_idle_w: hdd.power_idle_w,
      power_load_w: hdd.power_load_w,
      noise_idle_dba: hdd.noise_idle_dba,
      noise_seek_dba: hdd.noise_seek_dba,
      msrp_usd: hdd.msrp_usd,
      msrp_eur: hdd.msrp_eur,
      msrp_jpy: hdd.msrp_jpy,
      recommended_cmr_replacement_id: null,
      affiliate_brand_key: hdd.affiliate_brand_key,
      official_url: hdd.official_url,
      confidence: hdd.confidence,
      source_url: hdd.source_url,
      verified_date: hdd.verified_date,
      notes: hdd.notes,
    });
  }

  const updateRepl = db.prepare("UPDATE ref_hdds SET recommended_cmr_replacement_id = ? WHERE id = ?");
  for (const hdd of hdds) {
    if (hdd.recommended_cmr_replacement_id !== null) {
      updateRepl.run(hdd.recommended_cmr_replacement_id, hdd.id);
    }
  }
}

export function listRefHdds(db: SqliteDatabase): RefHdd[] {
  const rows = db.prepare("SELECT * FROM ref_hdds ORDER BY id ASC").all() as RefHddRow[];
  return rows.map((row) =>
    RefHddSchema.parse({
      ...row,
      has_tler_erc: row.has_tler_erc === 1,
      raid_safe: row.raid_safe === 1,
    }),
  );
}

export function upsertRefRamModules(db: SqliteDatabase, modules: readonly RefRamModule[]): void {
  const stmt = db.prepare(`
    INSERT INTO ref_ram_modules (
      id, brand, part_number, capacity_gb, ddr_gen, speed_mts, ecc, form_factor,
      voltage_v, is_vendor_original, msrp_usd, msrp_eur, msrp_jpy, confidence,
      source_url, verified_date, notes
    ) VALUES (
      @id, @brand, @part_number, @capacity_gb, @ddr_gen, @speed_mts, @ecc, @form_factor,
      @voltage_v, @is_vendor_original, @msrp_usd, @msrp_eur, @msrp_jpy, @confidence,
      @source_url, @verified_date, @notes
    )
    ON CONFLICT(id) DO UPDATE SET
      brand = excluded.brand,
      part_number = excluded.part_number,
      capacity_gb = excluded.capacity_gb,
      ddr_gen = excluded.ddr_gen,
      speed_mts = excluded.speed_mts,
      ecc = excluded.ecc,
      form_factor = excluded.form_factor,
      voltage_v = excluded.voltage_v,
      is_vendor_original = excluded.is_vendor_original,
      msrp_usd = excluded.msrp_usd,
      msrp_eur = excluded.msrp_eur,
      msrp_jpy = excluded.msrp_jpy,
      confidence = excluded.confidence,
      source_url = excluded.source_url,
      verified_date = excluded.verified_date,
      notes = excluded.notes
  `);

  for (const ram of modules) {
    stmt.run({
      id: ram.id,
      brand: ram.brand,
      part_number: ram.part_number,
      capacity_gb: ram.capacity_gb,
      ddr_gen: ram.ddr_gen,
      speed_mts: ram.speed_mts,
      ecc: ram.ecc ? 1 : 0,
      form_factor: ram.form_factor,
      voltage_v: ram.voltage_v,
      is_vendor_original: ram.is_vendor_original ? 1 : 0,
      msrp_usd: ram.msrp_usd,
      msrp_eur: ram.msrp_eur,
      msrp_jpy: ram.msrp_jpy,
      confidence: ram.confidence,
      source_url: ram.source_url,
      verified_date: ram.verified_date,
      notes: ram.notes,
    });
  }
}

export function listRefRamModules(db: SqliteDatabase): RefRamModule[] {
  const rows = db.prepare("SELECT * FROM ref_ram_modules ORDER BY id ASC").all() as RefRamModuleRow[];
  return rows.map((row) =>
    RefRamModuleSchema.parse({
      ...row,
      ecc: row.ecc === 1,
      is_vendor_original: row.is_vendor_original === 1,
    }),
  );
}

export function upsertRefUpsTiers(db: SqliteDatabase, tiers: readonly RefUpsTier[]): void {
  const stmt = db.prepare(`
    INSERT INTO ref_ups_tiers (
      id, tier_label, representative_model, brand, va_rating, watt_rating, battery_wh,
      usable_efficiency, waveform, has_usb_hid_nut, msrp_usd, msrp_eur, msrp_jpy,
      confidence, source_url, verified_date, notes
    ) VALUES (
      @id, @tier_label, @representative_model, @brand, @va_rating, @watt_rating, @battery_wh,
      @usable_efficiency, @waveform, @has_usb_hid_nut, @msrp_usd, @msrp_eur, @msrp_jpy,
      @confidence, @source_url, @verified_date, @notes
    )
    ON CONFLICT(id) DO UPDATE SET
      tier_label = excluded.tier_label,
      representative_model = excluded.representative_model,
      brand = excluded.brand,
      va_rating = excluded.va_rating,
      watt_rating = excluded.watt_rating,
      battery_wh = excluded.battery_wh,
      usable_efficiency = excluded.usable_efficiency,
      waveform = excluded.waveform,
      has_usb_hid_nut = excluded.has_usb_hid_nut,
      msrp_usd = excluded.msrp_usd,
      msrp_eur = excluded.msrp_eur,
      msrp_jpy = excluded.msrp_jpy,
      confidence = excluded.confidence,
      source_url = excluded.source_url,
      verified_date = excluded.verified_date,
      notes = excluded.notes
  `);

  for (const ups of tiers) {
    stmt.run({
      id: ups.id,
      tier_label: ups.tier_label,
      representative_model: ups.representative_model,
      brand: ups.brand,
      va_rating: ups.va_rating,
      watt_rating: ups.watt_rating,
      battery_wh: ups.battery_wh,
      usable_efficiency: ups.usable_efficiency,
      waveform: ups.waveform,
      has_usb_hid_nut: ups.has_usb_hid_nut ? 1 : 0,
      msrp_usd: ups.msrp_usd,
      msrp_eur: ups.msrp_eur,
      msrp_jpy: ups.msrp_jpy,
      confidence: ups.confidence,
      source_url: ups.source_url,
      verified_date: ups.verified_date,
      notes: ups.notes,
    });
  }
}

export function listRefUpsTiers(db: SqliteDatabase): RefUpsTier[] {
  const rows = db.prepare("SELECT * FROM ref_ups_tiers ORDER BY va_rating ASC, id ASC").all() as RefUpsTierRow[];
  return rows.map((row) =>
    RefUpsTierSchema.parse({
      ...row,
      has_usb_hid_nut: row.has_usb_hid_nut === 1,
    }),
  );
}
