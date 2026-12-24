import type { CatalogCoreBundle } from "./config-and-bundle.js";

export interface IntegrityValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

function checkUniqueIds(
  collectionName: string,
  items: readonly { readonly id: string }[],
  errors: string[],
): Set<string> {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) {
      errors.push(`Duplicate id '${item.id}' in ${collectionName}`);
    } else {
      seen.add(item.id);
    }
  }
  return seen;
}

/**
 * Validates cross-table foreign keys, composite uniqueness, and domain invariants
 * across all 10 normalized collections before SQLite ingestion or static export.
 */
export function validateCatalogIntegrity(
  bundle: Omit<CatalogCoreBundle, "schema_version" | "generated_at">,
): IntegrityValidationResult {
  const errors: string[] = [];

  const brandIds = checkUniqueIds("brands", bundle.brands, errors);
  const cpuIds = checkUniqueIds("cpu_profiles", bundle.cpu_profiles, errors);
  const nasIds = checkUniqueIds("nas_models", bundle.nas_models, errors);
  checkUniqueIds("nas_m2_slots", bundle.nas_m2_slots, errors);
  checkUniqueIds("compatibility_reports", bundle.compatibility_reports, errors);
  const hddIds = checkUniqueIds("ref_hdds", bundle.ref_hdds, errors);
  const ramIds = checkUniqueIds("ref_ram_modules", bundle.ref_ram_modules, errors);
  const upsIds = checkUniqueIds("ref_ups_tiers", bundle.ref_ups_tiers, errors);
  checkUniqueIds("calc_presets", bundle.calc_presets, errors);
  checkUniqueIds("policy_timeline", bundle.policy_timeline, errors);

  const hddById = new Map(bundle.ref_hdds.map((h) => [h.id, h]));

  for (const nas of bundle.nas_models) {
    if (!brandIds.has(nas.brand_id)) {
      errors.push(`nas_models['${nas.id}'] references unknown brand_id '${nas.brand_id}'`);
    }
    if (!cpuIds.has(nas.cpu_id)) {
      errors.push(`nas_models['${nas.id}'] references unknown cpu_id '${nas.cpu_id}'`);
    }
    if (nas.predecessor_id !== null && !nasIds.has(nas.predecessor_id)) {
      errors.push(`nas_models['${nas.id}'] references unknown predecessor_id '${nas.predecessor_id}'`);
    }
  }

  const slotKeySet = new Set<string>();
  for (const slot of bundle.nas_m2_slots) {
    if (!nasIds.has(slot.nas_id)) {
      errors.push(`nas_m2_slots['${slot.id}'] references unknown nas_id '${slot.nas_id}'`);
    }
    const compositeKey = `${slot.nas_id}#${String(slot.slot_index)}`;
    if (slotKeySet.has(compositeKey)) {
      errors.push(`Duplicate M.2 slot_index ${String(slot.slot_index)} for nas_id '${slot.nas_id}'`);
    } else {
      slotKeySet.add(compositeKey);
    }
  }

  for (const report of bundle.compatibility_reports) {
    if (!nasIds.has(report.nas_id)) {
      errors.push(`compatibility_reports['${report.id}'] references unknown nas_id '${report.nas_id}'`);
    }
    if (report.part_ref_id !== null) {
      if (report.part_category === "hdd" && !hddIds.has(report.part_ref_id)) {
        errors.push(`compatibility_reports['${report.id}'] references unknown ref_hdds '${report.part_ref_id}'`);
      } else if (report.part_category === "ram" && !ramIds.has(report.part_ref_id)) {
        errors.push(`compatibility_reports['${report.id}'] references unknown ref_ram_modules '${report.part_ref_id}'`);
      } else if (report.part_category === "ups" && !upsIds.has(report.part_ref_id)) {
        errors.push(`compatibility_reports['${report.id}'] references unknown ref_ups_tiers '${report.part_ref_id}'`);
      }
    }
  }

  for (const hdd of bundle.ref_hdds) {
    if (hdd.recommended_cmr_replacement_id !== null) {
      const replacement = hddById.get(hdd.recommended_cmr_replacement_id);
      if (replacement === undefined) {
        errors.push(
          `ref_hdds['${hdd.id}'] references unknown recommended_cmr_replacement_id '${hdd.recommended_cmr_replacement_id}'`,
        );
      } else if (replacement.recording_tech !== "CMR" || !replacement.raid_safe) {
        errors.push(
          `ref_hdds['${hdd.id}'] recommended_cmr_replacement_id '${replacement.id}' must be a raid_safe CMR drive`,
        );
      }
    }
  }

  for (const event of bundle.policy_timeline) {
    if (!brandIds.has(event.brand_id)) {
      errors.push(`policy_timeline['${event.id}'] references unknown brand_id '${event.brand_id}'`);
    }
  }

  for (const preset of bundle.calc_presets) {
    const scenarios = [
      { label: "scenario_a", value: preset.scenario_a },
      { label: "scenario_b", value: preset.scenario_b },
    ] as const;

    for (const { label, value } of scenarios) {
      if (!nasIds.has(value.nas_id)) {
        errors.push(`calc_presets['${preset.id}'].${label} references unknown nas_id '${value.nas_id}'`);
      }
      if (!hddIds.has(value.hdd_id)) {
        errors.push(`calc_presets['${preset.id}'].${label} references unknown hdd_id '${value.hdd_id}'`);
      }
      if (value.ram_id !== null && !ramIds.has(value.ram_id)) {
        errors.push(`calc_presets['${preset.id}'].${label} references unknown ram_id '${value.ram_id}'`);
      }
      if (value.ups_id !== null && !upsIds.has(value.ups_id)) {
        errors.push(`calc_presets['${preset.id}'].${label} references unknown ups_id '${value.ups_id}'`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}
