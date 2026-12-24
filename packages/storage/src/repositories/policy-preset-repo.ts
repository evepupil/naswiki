import {
  CalcPresetSchema,
  PolicyTimelineEventSchema,
  type CalcPreset,
  type PolicyTimelineEvent,
} from "@homenas/catalog";
import type { SqliteDatabase } from "../db.js";

interface CalcPresetRow {
  readonly id: string;
  readonly title_en: string;
  readonly description_en: string;
  readonly region: string;
  readonly scenario_a_json: string;
  readonly scenario_b_json: string;
  readonly electricity_rate_override: number | null;
  readonly daily_active_hours: number;
  readonly daily_idle_hours: number;
  readonly daily_sleep_hours: number;
  readonly featured: number;
  readonly verified_date: string;
}

interface PolicyTimelineRow {
  readonly id: string;
  readonly brand_id: string;
  readonly event_date: string;
  readonly os_version: string | null;
  readonly affected_models_json: string;
  readonly policy_area: string;
  readonly severity: string;
  readonly title_en: string;
  readonly summary_en: string;
  readonly source_url: string;
  readonly confidence: string;
  readonly verified_date: string;
}

export function upsertCalcPresets(db: SqliteDatabase, presets: readonly CalcPreset[]): void {
  const stmt = db.prepare(`
    INSERT INTO calc_presets (
      id, title_en, description_en, region,
      scenario_a_nas_id, scenario_a_hdd_id, scenario_a_json,
      scenario_b_nas_id, scenario_b_hdd_id, scenario_b_json,
      electricity_rate_override, daily_active_hours, daily_idle_hours,
      daily_sleep_hours, featured, verified_date
    ) VALUES (
      @id, @title_en, @description_en, @region,
      @scenario_a_nas_id, @scenario_a_hdd_id, @scenario_a_json,
      @scenario_b_nas_id, @scenario_b_hdd_id, @scenario_b_json,
      @electricity_rate_override, @daily_active_hours, @daily_idle_hours,
      @daily_sleep_hours, @featured, @verified_date
    )
    ON CONFLICT(id) DO UPDATE SET
      title_en = excluded.title_en,
      description_en = excluded.description_en,
      region = excluded.region,
      scenario_a_nas_id = excluded.scenario_a_nas_id,
      scenario_a_hdd_id = excluded.scenario_a_hdd_id,
      scenario_a_json = excluded.scenario_a_json,
      scenario_b_nas_id = excluded.scenario_b_nas_id,
      scenario_b_hdd_id = excluded.scenario_b_hdd_id,
      scenario_b_json = excluded.scenario_b_json,
      electricity_rate_override = excluded.electricity_rate_override,
      daily_active_hours = excluded.daily_active_hours,
      daily_idle_hours = excluded.daily_idle_hours,
      daily_sleep_hours = excluded.daily_sleep_hours,
      featured = excluded.featured,
      verified_date = excluded.verified_date
  `);

  for (const preset of presets) {
    stmt.run({
      id: preset.id,
      title_en: preset.title_en,
      description_en: preset.description_en,
      region: preset.region,
      scenario_a_nas_id: preset.scenario_a.nas_id,
      scenario_a_hdd_id: preset.scenario_a.hdd_id,
      scenario_a_json: JSON.stringify(preset.scenario_a),
      scenario_b_nas_id: preset.scenario_b.nas_id,
      scenario_b_hdd_id: preset.scenario_b.hdd_id,
      scenario_b_json: JSON.stringify(preset.scenario_b),
      electricity_rate_override: preset.electricity_rate_override,
      daily_active_hours: preset.daily_active_hours,
      daily_idle_hours: preset.daily_idle_hours,
      daily_sleep_hours: preset.daily_sleep_hours,
      featured: preset.featured ? 1 : 0,
      verified_date: preset.verified_date,
    });
  }
}

export function listCalcPresets(db: SqliteDatabase): CalcPreset[] {
  const rows = db.prepare("SELECT * FROM calc_presets ORDER BY id ASC").all() as CalcPresetRow[];
  return rows.map((row) =>
    CalcPresetSchema.parse({
      id: row.id,
      title_en: row.title_en,
      description_en: row.description_en,
      region: row.region,
      scenario_a: JSON.parse(row.scenario_a_json) as unknown,
      scenario_b: JSON.parse(row.scenario_b_json) as unknown,
      electricity_rate_override: row.electricity_rate_override,
      daily_active_hours: row.daily_active_hours,
      daily_idle_hours: row.daily_idle_hours,
      daily_sleep_hours: row.daily_sleep_hours,
      featured: row.featured === 1,
      verified_date: row.verified_date,
    }),
  );
}

export function upsertPolicyTimelineEvents(db: SqliteDatabase, events: readonly PolicyTimelineEvent[]): void {
  const stmt = db.prepare(`
    INSERT INTO policy_timeline (
      id, brand_id, event_date, os_version, affected_models_json, policy_area,
      severity, title_en, summary_en, source_url, confidence, verified_date
    ) VALUES (
      @id, @brand_id, @event_date, @os_version, @affected_models_json, @policy_area,
      @severity, @title_en, @summary_en, @source_url, @confidence, @verified_date
    )
    ON CONFLICT(id) DO UPDATE SET
      brand_id = excluded.brand_id,
      event_date = excluded.event_date,
      os_version = excluded.os_version,
      affected_models_json = excluded.affected_models_json,
      policy_area = excluded.policy_area,
      severity = excluded.severity,
      title_en = excluded.title_en,
      summary_en = excluded.summary_en,
      source_url = excluded.source_url,
      confidence = excluded.confidence,
      verified_date = excluded.verified_date
  `);

  for (const event of events) {
    stmt.run({
      id: event.id,
      brand_id: event.brand_id,
      event_date: event.event_date,
      os_version: event.os_version,
      affected_models_json: JSON.stringify(event.affected_models),
      policy_area: event.policy_area,
      severity: event.severity,
      title_en: event.title_en,
      summary_en: event.summary_en,
      source_url: event.source_url,
      confidence: event.confidence,
      verified_date: event.verified_date,
    });
  }
}

export function listPolicyTimelineEvents(db: SqliteDatabase): PolicyTimelineEvent[] {
  const rows = db
    .prepare("SELECT * FROM policy_timeline ORDER BY event_date DESC, id ASC")
    .all() as PolicyTimelineRow[];
  return rows.map((row) =>
    PolicyTimelineEventSchema.parse({
      id: row.id,
      brand_id: row.brand_id,
      event_date: row.event_date,
      os_version: row.os_version,
      affected_models: JSON.parse(row.affected_models_json) as unknown,
      policy_area: row.policy_area,
      severity: row.severity,
      title_en: row.title_en,
      summary_en: row.summary_en,
      source_url: row.source_url,
      confidence: row.confidence,
      verified_date: row.verified_date,
    }),
  );
}
