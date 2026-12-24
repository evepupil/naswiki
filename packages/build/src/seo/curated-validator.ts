import { existsSync, readFileSync } from "node:fs";
import type { CatalogCoreBundle } from "@homenas/catalog";

export interface NormalizedCuratedVsPair {
  readonly slug: string;
  readonly nas_a_id: string;
  readonly nas_b_id: string;
  readonly category?: string;
}

export interface CuratedVsValidationResult {
  readonly ok: boolean;
  readonly totalPairs: number;
  readonly validPairs: readonly NormalizedCuratedVsPair[];
  readonly errors: readonly string[];
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function extractRawEntries(raw: unknown): readonly unknown[] | null {
  if (Array.isArray(raw)) {
    return raw as readonly unknown[];
  }
  if (typeof raw === "object" && raw !== null) {
    const record = raw as Record<string, unknown>;
    for (const key of ["pairs", "comparisons", "items", "curated_vs"]) {
      const candidate = record[key];
      if (Array.isArray(candidate)) {
        return candidate as readonly unknown[];
      }
    }
  }
  return null;
}

/**
 * Validates all `A vs B` entries in `content/curated-vs.json` against the catalog NAS model IDs.
 * Ensures every referenced model ID exists, rejects self-comparisons, and catches duplicate slugs or unordered pairs.
 */
export function validateCuratedVsData(rawData: unknown, validNasIds: ReadonlySet<string>): CuratedVsValidationResult {
  const entries = extractRawEntries(rawData);
  if (entries === null) {
    return {
      ok: false,
      totalPairs: 0,
      validPairs: [],
      errors: ["curated-vs.json must be a JSON array or an object containing a 'pairs'/'comparisons'/'items' array."],
    };
  }

  const errors: string[] = [];
  const validPairs: NormalizedCuratedVsPair[] = [];
  const seenSlugs = new Set<string>();
  const seenUnorderedPairs = new Set<string>();

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      errors.push(`curated-vs[${String(i)}]: entry must be a JSON object.`);
      continue;
    }

    const obj = entry as Record<string, unknown>;
    const nasA = asString(obj["nas_a_id"] ?? obj["model_a_id"] ?? obj["left_id"] ?? obj["a"]);
    const nasB = asString(obj["nas_b_id"] ?? obj["model_b_id"] ?? obj["right_id"] ?? obj["b"]);
    const rawSlug = asString(obj["slug"] ?? obj["id"]);
    const category = asString(obj["category"]);

    if (nasA === undefined || nasB === undefined) {
      errors.push(`curated-vs[${String(i)}]: missing required nas_a_id or nas_b_id.`);
      continue;
    }

    const slug = rawSlug ?? `${nasA}-vs-${nasB}`;
    let entryValid = true;

    if (nasA === nasB) {
      errors.push(`curated-vs '${slug}': self-comparison is invalid (${nasA} vs ${nasB}).`);
      entryValid = false;
    }
    if (!validNasIds.has(nasA)) {
      errors.push(`curated-vs '${slug}': unknown nas_a_id '${nasA}' (not found in catalog nas_models).`);
      entryValid = false;
    }
    if (!validNasIds.has(nasB)) {
      errors.push(`curated-vs '${slug}': unknown nas_b_id '${nasB}' (not found in catalog nas_models).`);
      entryValid = false;
    }

    if (seenSlugs.has(slug)) {
      errors.push(`curated-vs '${slug}': duplicate comparison slug.`);
      entryValid = false;
    } else {
      seenSlugs.add(slug);
    }

    const unorderedKey = [nasA, nasB].sort((x, y) => x.localeCompare(y)).join("::");
    if (seenUnorderedPairs.has(unorderedKey)) {
      errors.push(`curated-vs '${slug}': duplicate A vs B model pair (${nasA}, ${nasB}).`);
      entryValid = false;
    } else {
      seenUnorderedPairs.add(unorderedKey);
    }

    if (entryValid) {
      validPairs.push({
        slug,
        nas_a_id: nasA,
        nas_b_id: nasB,
        ...(category !== undefined ? { category } : {}),
      });
    }
  }

  return {
    ok: errors.length === 0,
    totalPairs: entries.length,
    validPairs,
    errors,
  };
}

export function validateCuratedVsFile(
  filePath: string,
  bundle: Pick<CatalogCoreBundle, "nas_models">,
): CuratedVsValidationResult {
  if (!existsSync(filePath)) {
    return {
      ok: true,
      totalPairs: 0,
      validPairs: [],
      errors: [],
    };
  }
  const raw = JSON.parse(readFileSync(filePath, "utf8")) as unknown;
  const nasIds = new Set(bundle.nas_models.map((m) => m.id));
  return validateCuratedVsData(raw, nasIds);
}
