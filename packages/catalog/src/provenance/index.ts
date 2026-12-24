import { z } from "zod";

export const MISSING_REASONS = ["undisclosed", "conflicting", "not_applicable"] as const;
export type MissingReason = (typeof MISSING_REASONS)[number];
export const MissingReasonSchema = z.enum(MISSING_REASONS);

export const CONFIDENCE_TIERS = ["official", "teardown_verified", "community_consensus", "unverified"] as const;
export type ConfidenceTier = (typeof CONFIDENCE_TIERS)[number];
export const ConfidenceTierSchema = z.enum(CONFIDENCE_TIERS);

export const SOURCE_KINDS = [
  "official_spec",
  "official_hcl",
  "official_kb",
  "teardown",
  "community_report",
  "datasheet_pdf",
  "retailer",
] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];
export const SourceKindSchema = z.enum(SOURCE_KINDS);

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const IsoDateSchema = z
  .string()
  .regex(ISO_DATE_RE, "Must be an ISO calendar date (YYYY-MM-DD)")
  .refine((val) => {
    const parsed = Date.parse(`${val}T00:00:00Z`);
    if (Number.isNaN(parsed)) {
      return false;
    }
    return new Date(parsed).toISOString().slice(0, 10) === val;
  }, "Must be a valid calendar date");

export const HttpsUrlSchema = z
  .url({ protocol: /^https$/ })
  .refine((value) => value.startsWith("https://"), "Must be an https:// URL");

export const SourceCitationSchema = z.object({
  url: HttpsUrlSchema,
  kind: SourceKindSchema,
  title: z.string().min(1).nullable().default(null),
  verified_date: IsoDateSchema,
  excerpt: z.string().min(1).nullable().default(null),
});
export type SourceCitation = z.infer<typeof SourceCitationSchema>;

export interface PresentFieldValue<T> {
  readonly status: "present";
  readonly value: T;
  readonly confidence: ConfidenceTier;
  readonly source_url: string;
  readonly verified_date: string;
  readonly note: string | null;
}

export interface MissingFieldValue {
  readonly status: "missing";
  readonly missing_reason: MissingReason;
  readonly note: string | null;
  readonly conflict_sources: readonly string[];
}

export type ProvenanceField<T> = PresentFieldValue<T> | MissingFieldValue;

export function createProvenanceFieldSchema<T extends z.ZodType>(valueSchema: T) {
  const presentSchema = z.object({
    status: z.literal("present"),
    value: valueSchema,
    confidence: ConfidenceTierSchema,
    source_url: HttpsUrlSchema,
    verified_date: IsoDateSchema,
    note: z.string().nullable().default(null),
  });

  const missingSchema = z
    .object({
      status: z.literal("missing"),
      missing_reason: MissingReasonSchema,
      note: z.string().nullable().default(null),
      conflict_sources: z.array(HttpsUrlSchema).default([]),
    })
    .superRefine((val, ctx) => {
      if (val.missing_reason === "conflicting" && val.conflict_sources.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["conflict_sources"],
          message: "Conflicting missing reason requires at least two source URLs",
        });
      }
    });

  return z.discriminatedUnion("status", [presentSchema, missingSchema]);
}

export function createPresentValue<T>(
  value: T,
  confidence: ConfidenceTier,
  sourceUrl: string,
  verifiedDate: string,
  note: string | null = null,
): PresentFieldValue<T> {
  return {
    status: "present",
    value,
    confidence,
    source_url: sourceUrl,
    verified_date: verifiedDate,
    note,
  };
}

export function createMissingValue(
  missingReason: MissingReason,
  note: string | null = null,
  conflictSources: readonly string[] = [],
): MissingFieldValue {
  return {
    status: "missing",
    missing_reason: missingReason,
    note,
    conflict_sources: conflictSources,
  };
}

export interface ConfidenceBadgeMeta {
  readonly tier: ConfidenceTier;
  readonly rank: number;
  readonly i18nKey: string;
  readonly tone: "green" | "teal" | "amber" | "slate";
}

const CONFIDENCE_META_MAP: Record<ConfidenceTier, ConfidenceBadgeMeta> = {
  official: {
    tier: "official",
    rank: 4,
    i18nKey: "confidence.official",
    tone: "green",
  },
  teardown_verified: {
    tier: "teardown_verified",
    rank: 3,
    i18nKey: "confidence.teardown_verified",
    tone: "teal",
  },
  community_consensus: {
    tier: "community_consensus",
    rank: 2,
    i18nKey: "confidence.community_consensus",
    tone: "amber",
  },
  unverified: {
    tier: "unverified",
    rank: 1,
    i18nKey: "confidence.unverified",
    tone: "slate",
  },
};

export function getConfidenceMeta(tier: ConfidenceTier): ConfidenceBadgeMeta {
  return CONFIDENCE_META_MAP[tier];
}

export function getConfidenceRank(tier: ConfidenceTier): number {
  return CONFIDENCE_META_MAP[tier].rank;
}

export function getMissingReasonI18nKey(reason: MissingReason): string {
  switch (reason) {
    case "undisclosed":
      return "missing.undisclosed";
    case "conflicting":
      return "missing.conflicting";
    case "not_applicable":
      return "missing.not_applicable";
  }
}

/**
 * Checks whether a verified_date (YYYY-MM-DD) is older than maxAgeDays relative to referenceDate.
 */
export function isStaleVerification(
  verifiedDate: string,
  maxAgeDays: number,
  referenceDate: Date = new Date(),
): boolean {
  const verifiedMs = Date.parse(`${verifiedDate}T00:00:00Z`);
  if (Number.isNaN(verifiedMs)) {
    return true;
  }
  const refUtcMs = Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate());
  const diffDays = (refUtcMs - verifiedMs) / (1000 * 60 * 60 * 24);
  return diffDays > maxAgeDays;
}
