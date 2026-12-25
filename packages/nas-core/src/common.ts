import {
  convertCurrency,
  type CurrencyCode,
  type MarketRegion,
  type NasModel,
  type RefHdd,
  type RefRamModule,
  type RefUpsTier,
} from "@homenas/catalog";

export const TRAFFIC_LIGHT_STATUSES = ["safe", "caution", "danger"] as const;
export type TrafficLightStatus = (typeof TRAFFIC_LIGHT_STATUSES)[number];

export const DEFAULT_SYNOLOGY_M2_SCRIPT_URL = "https://github.com/007revad/Synology_enable_M2_volume";

const STATUS_SEVERITY: Record<TrafficLightStatus, number> = {
  safe: 0,
  caution: 1,
  danger: 2,
};

/**
 * Returns the most severe traffic light status from a non-empty or empty list.
 */
export function worstTrafficLight(statuses: readonly TrafficLightStatus[]): TrafficLightStatus {
  let worst: TrafficLightStatus = "safe";
  for (const status of statuses) {
    if (STATUS_SEVERITY[status] > STATUS_SEVERITY[worst]) {
      worst = status;
    }
  }
  return worst;
}

/**
 * Rounds a finite floating-point number to a fixed number of decimal places.
 */
export function roundTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Clamps a numeric input to a finite non-negative number, falling back when NaN/Infinity/negative.
 */
export function sanitizeNonNegative(value: number | null | undefined, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return value;
}

/**
 * Clamps an integer count input to a finite non-negative integer.
 */
export function sanitizeCount(value: number | null | undefined, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return Math.floor(value);
}

export interface RegionalPriceFields {
  readonly msrp_usd: number | null;
  readonly msrp_eur: number | null;
  readonly msrp_jpy: number | null;
}

/**
 * Resolves a hardware price in the target currency, preferring native regional MSRP
 * and falling back to deterministic reference exchange-rate conversion.
 */
export function resolveRegionalPrice(item: RegionalPriceFields, currency: CurrencyCode): number {
  if (currency === "USD" && item.msrp_usd !== null) {
    return item.msrp_usd;
  }
  if (currency === "EUR" && item.msrp_eur !== null) {
    return item.msrp_eur;
  }
  if (currency === "JPY" && item.msrp_jpy !== null) {
    return item.msrp_jpy;
  }
  if (item.msrp_usd !== null) {
    return roundTo(convertCurrency(item.msrp_usd, "USD", currency), currency === "JPY" ? 0 : 2);
  }
  if (item.msrp_eur !== null) {
    return roundTo(convertCurrency(item.msrp_eur, "EUR", currency), currency === "JPY" ? 0 : 2);
  }
  if (item.msrp_jpy !== null) {
    return roundTo(convertCurrency(item.msrp_jpy, "JPY", currency), currency === "JPY" ? 0 : 2);
  }
  return 0;
}

export function getRegionDefaultCurrency(region: MarketRegion): CurrencyCode {
  switch (region) {
    case "US":
      return "USD";
    case "DE":
    case "EU":
      return "EUR";
    case "UK":
      return "GBP";
    case "JP":
      return "JPY";
  }
}

export type PriceableHardware = Pick<
  NasModel | RefHdd | RefRamModule | RefUpsTier,
  "msrp_usd" | "msrp_eur" | "msrp_jpy"
>;
