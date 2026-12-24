import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadAndValidateInbox } from "./inbox-loader.js";

describe("@homenas/cli inbox validation", () => {
  it("validates content/site.json, content/retailers.json, and all seed inbox batches cleanly", () => {
    const repoRoot = resolve(import.meta.dirname, "..", "..", "..");
    const result = loadAndValidateInbox({ repoRoot });
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.filesScanned.length).toBeGreaterThanOrEqual(6);
    expect(result.payload.brands?.length).toBeGreaterThanOrEqual(5);
    expect(result.payload.cpu_profiles?.length).toBeGreaterThanOrEqual(8);
    expect(result.payload.nas_models?.length).toBeGreaterThanOrEqual(8);
    expect(result.payload.nas_m2_slots?.length).toBeGreaterThanOrEqual(16);
    expect(result.payload.ref_hdds?.some((h) => h.model_code === "WD60EFAX" && !h.raid_safe)).toBe(true);
    expect(result.payload.ref_ups_tiers?.length).toBeGreaterThanOrEqual(5);
  });
});
