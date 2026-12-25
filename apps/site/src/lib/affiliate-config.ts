import type { MarketRegion } from "@homenas/catalog";

/**
 * Reads public build-time affiliate tracking tags (`NEXT_PUBLIC_HOMENAS_AFF_*`)
 * and maps them to the `affiliate_tag_env_var` keys consumed by `@homenas/nas-core`.
 * When an env var is unset, routing gracefully emits clean un-tagged store URLs.
 */
export function getAffiliateEnvTags(): Readonly<Record<string, string | undefined>> {
  const tags: Record<string, string | undefined> = {
    HOMENAS_AFF_UGREEN_AWIN: process.env.NEXT_PUBLIC_HOMENAS_AFF_UGREEN_AWIN,
    HOMENAS_AFF_TERRAMASTER: process.env.NEXT_PUBLIC_HOMENAS_AFF_TERRAMASTER,
    HOMENAS_AFF_ZIMASPACE: process.env.NEXT_PUBLIC_HOMENAS_AFF_ZIMASPACE,
    HOMENAS_AFF_WD_CJ: process.env.NEXT_PUBLIC_HOMENAS_AFF_WD_CJ,
    HOMENAS_AFF_AMAZON_US: process.env.NEXT_PUBLIC_HOMENAS_AFF_AMAZON_US,
    HOMENAS_AFF_ADORAMA: process.env.NEXT_PUBLIC_HOMENAS_AFF_ADORAMA,
    HOMENAS_AFF_AMAZON_DE: process.env.NEXT_PUBLIC_HOMENAS_AFF_AMAZON_DE,
    HOMENAS_AFF_ALTERNATE_DE: process.env.NEXT_PUBLIC_HOMENAS_AFF_ALTERNATE_DE,
    HOMENAS_AFF_AMAZON_UK: process.env.NEXT_PUBLIC_HOMENAS_AFF_AMAZON_UK,
    HOMENAS_AFF_AMAZON_JP: process.env.NEXT_PUBLIC_HOMENAS_AFF_AMAZON_JP,
  };
  return tags;
}

export function isEuOrUkRegion(region: MarketRegion): boolean {
  return region === "DE" || region === "EU" || region === "UK";
}
