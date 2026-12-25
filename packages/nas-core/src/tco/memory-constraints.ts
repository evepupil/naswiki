import type { NasModel, RefRamModule } from "@homenas/catalog";

export interface MemoryUpgradeConstraints {
  readonly slotsTotal: number;
  readonly solderedGb: number;
  readonly stockGb: number;
  readonly stockRemovableGb: number;
  readonly officialMaxGb: number;
  readonly effectiveMaxGb: number;
  readonly maxAddableGb: number;
  readonly maxSingleModuleGb: number;
  readonly isStockMaxedOut: boolean;
  readonly upgradeRecommended: boolean;
}

export interface FilterRamOptions {
  /**
   * When true, excludes modules that would downgrade or make no capacity improvement
   * on single-slot chassis (e.g. TerraMaster F4-424 Pro shipping with 32GB in its only slot).
   */
  readonly forUpgradeRecommendation?: boolean;
}

/**
 * Computes physical RAM slot constraints, soldered-memory deductions, and whether a NAS
 * already ships maxed out in its available slot(s).
 */
export function getMemoryUpgradeConstraints(nas: NasModel): MemoryUpgradeConstraints {
  const slotsTotal = Math.max(0, Math.floor(nas.ram_slots_total));
  const solderedGb = Math.max(0, nas.ram_soldered_gb);
  const stockGb = Math.max(solderedGb, nas.ram_stock_gb);
  const stockRemovableGb = Math.max(0, stockGb - solderedGb);
  const officialMaxGb = Math.max(stockGb, nas.ram_official_max_gb);
  const effectiveMaxGb = Math.max(officialMaxGb, nas.ram_community_max_gb ?? officialMaxGb);
  const maxAddableGb = Math.max(0, effectiveMaxGb - solderedGb);
  const maxSingleModuleGb = slotsTotal > 0 ? maxAddableGb : 0;

  const isStockMaxedOut =
    nas.ram_form_factor === "soldered_only" || slotsTotal === 0 || stockGb >= effectiveMaxGb || maxAddableGb <= 0;

  return {
    slotsTotal,
    solderedGb,
    stockGb,
    stockRemovableGb,
    officialMaxGb,
    effectiveMaxGb,
    maxAddableGb,
    maxSingleModuleGb,
    isStockMaxedOut,
    upgradeRecommended: !isStockMaxedOut,
  };
}

function normalizeDdrFamily(ramType: string): "DDR3" | "DDR4" | "DDR5" | "OTHER" {
  const upper = ramType.toUpperCase();
  if (upper.startsWith("DDR5")) {
    return "DDR5";
  }
  if (upper.startsWith("DDR4")) {
    return "DDR4";
  }
  if (upper.startsWith("DDR3")) {
    return "DDR3";
  }
  return "OTHER";
}

/**
 * Filters reference RAM modules by DDR generation, form factor, ECC support, soldered
 * memory deduction, and single-slot capacity ceiling.
 */
export function filterCompatibleRamModules(
  nas: NasModel,
  modules: readonly RefRamModule[],
  options: FilterRamOptions = {},
): readonly RefRamModule[] {
  const constraints = getMemoryUpgradeConstraints(nas);
  if (constraints.slotsTotal === 0 || nas.ram_form_factor === "soldered_only") {
    return [];
  }
  if (options.forUpgradeRecommendation === true && constraints.isStockMaxedOut) {
    return [];
  }

  const nasFamily = normalizeDdrFamily(nas.ram_type);
  if (nasFamily === "OTHER") {
    return [];
  }

  return modules.filter((mod) => {
    if (mod.form_factor !== nas.ram_form_factor) {
      return false;
    }
    if (mod.ddr_gen !== nasFamily) {
      return false;
    }
    // Non-ECC NAS cannot take ECC-only modules reliably, while ECC-capable NAS can also accept non-ECC unless strict.
    if (mod.ecc && !nas.ram_ecc_supported) {
      return false;
    }
    // Single module plus soldered memory must not exceed the chassis effective ceiling.
    if (mod.capacity_gb > constraints.maxAddableGb) {
      return false;
    }
    // For single-slot upgrade recommendations, reject modules that would downgrade or match stock capacity.
    if (
      options.forUpgradeRecommendation === true &&
      constraints.slotsTotal === 1 &&
      mod.capacity_gb <= constraints.stockRemovableGb
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Clamps requested RAM module quantity to the chassis physical total slot count.
 */
export function clampRamQuantityToSlots(nas: NasModel, requestedQty: number): number {
  const slots = Math.max(0, Math.floor(nas.ram_slots_total));
  if (slots === 0 || !Number.isFinite(requestedQty) || requestedQty <= 0) {
    return 0;
  }
  return Math.min(slots, Math.floor(requestedQty));
}
