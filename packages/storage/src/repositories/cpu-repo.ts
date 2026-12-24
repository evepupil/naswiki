import { CpuProfileSchema, type CpuProfile } from "@homenas/catalog";
import type { SqliteDatabase } from "../db.js";

interface CpuProfileRow {
  readonly id: string;
  readonly name: string;
  readonly vendor: string;
  readonly architecture: string;
  readonly cores: number;
  readonly threads: number;
  readonly base_clock_ghz: number | null;
  readonly boost_clock_ghz: number | null;
  readonly tdp_w: number | null;
  readonly has_igpu: number;
  readonly igpu_name: string | null;
  readonly codec_h264: number;
  readonly codec_hevc_10bit: number;
  readonly codec_av1_decode: number;
  readonly codec_av1_encode: number;
  readonly hdr_tone_mapping_tier: string;
  readonly est_4k_streams: number;
  readonly immich_accel: string;
  readonly ecc_supported: number;
  readonly passmark_score: number | null;
  readonly confidence: string;
  readonly source_url: string;
  readonly verified_date: string;
  readonly notes: string | null;
}

export function upsertCpuProfiles(db: SqliteDatabase, profiles: readonly CpuProfile[]): void {
  const stmt = db.prepare(`
    INSERT INTO cpu_profiles (
      id, name, vendor, architecture, cores, threads, base_clock_ghz, boost_clock_ghz,
      tdp_w, has_igpu, igpu_name, codec_h264, codec_hevc_10bit, codec_av1_decode,
      codec_av1_encode, hdr_tone_mapping_tier, est_4k_streams, immich_accel,
      ecc_supported, passmark_score, confidence, source_url, verified_date, notes
    ) VALUES (
      @id, @name, @vendor, @architecture, @cores, @threads, @base_clock_ghz, @boost_clock_ghz,
      @tdp_w, @has_igpu, @igpu_name, @codec_h264, @codec_hevc_10bit, @codec_av1_decode,
      @codec_av1_encode, @hdr_tone_mapping_tier, @est_4k_streams, @immich_accel,
      @ecc_supported, @passmark_score, @confidence, @source_url, @verified_date, @notes
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      vendor = excluded.vendor,
      architecture = excluded.architecture,
      cores = excluded.cores,
      threads = excluded.threads,
      base_clock_ghz = excluded.base_clock_ghz,
      boost_clock_ghz = excluded.boost_clock_ghz,
      tdp_w = excluded.tdp_w,
      has_igpu = excluded.has_igpu,
      igpu_name = excluded.igpu_name,
      codec_h264 = excluded.codec_h264,
      codec_hevc_10bit = excluded.codec_hevc_10bit,
      codec_av1_decode = excluded.codec_av1_decode,
      codec_av1_encode = excluded.codec_av1_encode,
      hdr_tone_mapping_tier = excluded.hdr_tone_mapping_tier,
      est_4k_streams = excluded.est_4k_streams,
      immich_accel = excluded.immich_accel,
      ecc_supported = excluded.ecc_supported,
      passmark_score = excluded.passmark_score,
      confidence = excluded.confidence,
      source_url = excluded.source_url,
      verified_date = excluded.verified_date,
      notes = excluded.notes
  `);

  for (const cpu of profiles) {
    stmt.run({
      id: cpu.id,
      name: cpu.name,
      vendor: cpu.vendor,
      architecture: cpu.architecture,
      cores: cpu.cores,
      threads: cpu.threads,
      base_clock_ghz: cpu.base_clock_ghz,
      boost_clock_ghz: cpu.boost_clock_ghz,
      tdp_w: cpu.tdp_w,
      has_igpu: cpu.has_igpu ? 1 : 0,
      igpu_name: cpu.igpu_name,
      codec_h264: cpu.codec_h264 ? 1 : 0,
      codec_hevc_10bit: cpu.codec_hevc_10bit ? 1 : 0,
      codec_av1_decode: cpu.codec_av1_decode ? 1 : 0,
      codec_av1_encode: cpu.codec_av1_encode ? 1 : 0,
      hdr_tone_mapping_tier: cpu.hdr_tone_mapping_tier,
      est_4k_streams: cpu.est_4k_streams,
      immich_accel: cpu.immich_accel,
      ecc_supported: cpu.ecc_supported ? 1 : 0,
      passmark_score: cpu.passmark_score,
      confidence: cpu.confidence,
      source_url: cpu.source_url,
      verified_date: cpu.verified_date,
      notes: cpu.notes,
    });
  }
}

export function listCpuProfiles(db: SqliteDatabase): CpuProfile[] {
  const rows = db.prepare("SELECT * FROM cpu_profiles ORDER BY id ASC").all() as CpuProfileRow[];
  return rows.map((row) =>
    CpuProfileSchema.parse({
      ...row,
      has_igpu: row.has_igpu === 1,
      codec_h264: row.codec_h264 === 1,
      codec_hevc_10bit: row.codec_hevc_10bit === 1,
      codec_av1_decode: row.codec_av1_decode === 1,
      codec_av1_encode: row.codec_av1_encode === 1,
      ecc_supported: row.ecc_supported === 1,
    }),
  );
}
