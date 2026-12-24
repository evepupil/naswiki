import { z } from "zod";

export const CURRENCY_CODES = ["USD", "EUR", "GBP", "JPY", "CNY"] as const;
export type CurrencyCode = (typeof CURRENCY_CODES)[number];
export const CurrencyCodeSchema = z.enum(CURRENCY_CODES);

export const MARKET_REGIONS = ["US", "DE", "EU", "UK", "JP"] as const;
export type MarketRegion = (typeof MARKET_REGIONS)[number];
export const MarketRegionSchema = z.enum(MARKET_REGIONS);

export interface ElectricityPreset {
  readonly region: MarketRegion;
  readonly currency: CurrencyCode;
  readonly ratePerKwh: number;
  readonly offPeakRatePerKwh: number;
  readonly peakRatePerKwh: number;
  readonly labelI18nKey: string;
}

export const ELECTRICITY_PRESETS: Record<MarketRegion, ElectricityPreset> = {
  US: {
    region: "US",
    currency: "USD",
    ratePerKwh: 0.17,
    offPeakRatePerKwh: 0.11,
    peakRatePerKwh: 0.24,
    labelI18nKey: "electricity.region.us",
  },
  DE: {
    region: "DE",
    currency: "EUR",
    ratePerKwh: 0.38,
    offPeakRatePerKwh: 0.28,
    peakRatePerKwh: 0.44,
    labelI18nKey: "electricity.region.de",
  },
  EU: {
    region: "EU",
    currency: "EUR",
    ratePerKwh: 0.26,
    offPeakRatePerKwh: 0.18,
    peakRatePerKwh: 0.32,
    labelI18nKey: "electricity.region.eu",
  },
  UK: {
    region: "UK",
    currency: "GBP",
    ratePerKwh: 0.28,
    offPeakRatePerKwh: 0.15,
    peakRatePerKwh: 0.34,
    labelI18nKey: "electricity.region.uk",
  },
  JP: {
    region: "JP",
    currency: "JPY",
    ratePerKwh: 35,
    offPeakRatePerKwh: 26,
    peakRatePerKwh: 42,
    labelI18nKey: "electricity.region.jp",
  },
};

/**
 * Static reference exchange rates relative to 1 USD for offline TCO estimation.
 * Callers may pass overrides when displaying custom currency conversions.
 */
export const REFERENCE_USD_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 152,
  CNY: 7.25,
};

export function getElectricityPreset(region: MarketRegion): ElectricityPreset {
  return ELECTRICITY_PRESETS[region];
}

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: Readonly<Record<CurrencyCode, number>> = REFERENCE_USD_RATES,
): number {
  if (from === to) {
    return amount;
  }
  const usdValue = amount / rates[from];
  return usdValue * rates[to];
}

export interface FormatCurrencyOptions {
  readonly locale?: string;
  readonly maximumFractionDigits?: number;
  readonly minimumFractionDigits?: number;
}

export function formatCurrency(amount: number, currency: CurrencyCode, options?: FormatCurrencyOptions): string {
  const defaultDecimals = currency === "JPY" ? 0 : 2;
  const maxFrac = options?.maximumFractionDigits ?? defaultDecimals;
  const minFrac = options?.minimumFractionDigits ?? (currency === "JPY" ? 0 : Math.min(defaultDecimals, maxFrac));
  const locale = options?.locale ?? "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(amount);
}

export function formatElectricityRate(ratePerKwh: number, currency: CurrencyCode, locale = "en-US"): string {
  const formatted = formatCurrency(ratePerKwh, currency, {
    locale,
    minimumFractionDigits: currency === "JPY" ? 0 : 2,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  });
  return `${formatted}/kWh`;
}
