"use client";

import type { Locale, MarketRegion } from "@homenas/catalog";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type SiteCurrency = "USD" | "EUR" | "GBP" | "JPY";
export type ThemeMode = "light" | "dark";

export interface UserPreferences {
  readonly region: MarketRegion;
  readonly currency: SiteCurrency;
  readonly theme: ThemeMode;
}

export interface PreferencesContextValue extends UserPreferences {
  readonly setRegion: (region: MarketRegion) => void;
  readonly setCurrency: (currency: SiteCurrency) => void;
  readonly setRegionAndCurrency: (region: MarketRegion, currency: SiteCurrency) => void;
  readonly setTheme: (theme: ThemeMode) => void;
  readonly toggleTheme: () => void;
}

const STORAGE_KEY = "homenaswiki:prefs:v1";

const VALID_REGIONS = new Set<MarketRegion>(["US", "DE", "EU", "UK", "JP"]);
const VALID_CURRENCIES = new Set<SiteCurrency>(["USD", "EUR", "GBP", "JPY"]);

export function defaultRegionForLocale(locale: Locale = "en"): MarketRegion {
  switch (locale) {
    case "de":
      return "DE";
    case "fr":
    case "es":
      return "EU";
    case "ja":
      return "JP";
    case "en":
    case "zh":
      return "US";
  }
}

export function defaultCurrencyForRegion(region: MarketRegion): SiteCurrency {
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

export function defaultPreferencesForLocale(locale: Locale = "en"): UserPreferences {
  const region = defaultRegionForLocale(locale);
  return {
    region,
    currency: defaultCurrencyForRegion(region),
    theme: "light",
  };
}

/**
 * Inline script placed inside <head> to apply persisted or OS-preferred theme
 * before first paint and prevent light/dark flash.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem("${STORAGE_KEY}");var theme=null;if(raw){var parsed=JSON.parse(raw);if(parsed&&(parsed.theme==="light"||parsed.theme==="dark")){theme=parsed.theme;}}if(!theme&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches){theme="dark";}if(!theme){theme="light";}var root=document.documentElement;root.dataset.theme=theme;root.classList.toggle("dark",theme==="dark");root.classList.toggle("light",theme==="light");root.style.colorScheme=theme;}catch(e){}})();`;

function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
  root.style.colorScheme = theme;
}

interface StoredUserOverrides {
  readonly region?: MarketRegion;
  readonly currency?: SiteCurrency;
  readonly theme?: ThemeMode;
}

function readStoredOverrides(): StoredUserOverrides {
  if (typeof window === "undefined") {
    return {};
  }

  let region: MarketRegion | undefined;
  let currency: SiteCurrency | undefined;
  let theme: ThemeMode | undefined;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as Partial<Record<keyof UserPreferences, unknown>>;
      if (typeof parsed.region === "string" && VALID_REGIONS.has(parsed.region as MarketRegion)) {
        region = parsed.region as MarketRegion;
      }
      if (typeof parsed.currency === "string" && VALID_CURRENCIES.has(parsed.currency as SiteCurrency)) {
        currency = parsed.currency as SiteCurrency;
      } else if (region !== undefined) {
        currency = defaultCurrencyForRegion(region);
      }
      if (parsed.theme === "light" || parsed.theme === "dark") {
        theme = parsed.theme;
      }
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      theme = "dark";
    }
  } catch {
    if (typeof document !== "undefined" && document.documentElement.dataset.theme === "dark") {
      theme = "dark";
    }
  }

  return {
    ...(region !== undefined ? { region } : {}),
    ...(currency !== undefined ? { currency } : {}),
    ...(theme !== undefined ? { theme } : {}),
  };
}

function persistOverrides(overrides: StoredUserOverrides): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore storage quota or private-mode exceptions
  }
}

let currentOverrides: StoredUserOverrides = {};
let isClientInitialized = false;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function ensureClientOverrides(): StoredUserOverrides {
  if (!isClientInitialized && typeof window !== "undefined") {
    isClientInitialized = true;
    currentOverrides = readStoredOverrides();
  }
  return currentOverrides;
}

function updateOverrides(updater: (prev: StoredUserOverrides) => StoredUserOverrides): void {
  const prev = ensureClientOverrides();
  const next = updater(prev);
  if (next.region === prev.region && next.currency === prev.currency && next.theme === prev.theme) {
    return;
  }
  currentOverrides = next;
  persistOverrides(next);
  if (next.theme !== undefined) {
    applyThemeToDocument(next.theme);
  }
  notifyListeners();
}

function subscribePreferences(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const handleStorage = (event: StorageEvent): void => {
      if (event.key === STORAGE_KEY) {
        currentOverrides = readStoredOverrides();
        if (currentOverrides.theme !== undefined) {
          applyThemeToDocument(currentOverrides.theme);
        }
        notifyListeners();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", handleStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

const EMPTY_SERVER_OVERRIDES: StoredUserOverrides = {};

function getClientOverridesSnapshot(): StoredUserOverrides {
  return ensureClientOverrides();
}

function getServerOverridesSnapshot(): StoredUserOverrides {
  return EMPTY_SERVER_OVERRIDES;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({
  initialLocale = "en",
  children,
}: {
  readonly initialLocale?: Locale;
  readonly children: ReactNode;
}) {
  const overrides = useSyncExternalStore(subscribePreferences, getClientOverridesSnapshot, getServerOverridesSnapshot);
  const localeDefaults = useMemo(() => defaultPreferencesForLocale(initialLocale), [initialLocale]);

  const region = overrides.region ?? localeDefaults.region;
  const currency = overrides.currency ?? defaultCurrencyForRegion(region);
  const theme = overrides.theme ?? localeDefaults.theme;

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setRegion = useCallback((nextRegion: MarketRegion) => {
    updateOverrides((prev) => ({
      ...prev,
      region: nextRegion,
      currency: defaultCurrencyForRegion(nextRegion),
    }));
  }, []);

  const setCurrency = useCallback((nextCurrency: SiteCurrency) => {
    updateOverrides((prev) => ({
      ...prev,
      currency: nextCurrency,
    }));
  }, []);

  const setRegionAndCurrency = useCallback((nextRegion: MarketRegion, nextCurrency: SiteCurrency) => {
    updateOverrides((prev) => ({
      ...prev,
      region: nextRegion,
      currency: nextCurrency,
    }));
  }, []);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    updateOverrides((prev) => ({
      ...prev,
      theme: nextTheme,
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    updateOverrides((prev) => {
      const currentTheme = prev.theme ?? localeDefaults.theme;
      return {
        ...prev,
        theme: currentTheme === "dark" ? "light" : "dark",
      };
    });
  }, [localeDefaults.theme]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      region,
      currency,
      theme,
      setRegion,
      setCurrency,
      setRegionAndCurrency,
      setTheme,
      toggleTheme,
    }),
    [region, currency, theme, setRegion, setCurrency, setRegionAndCurrency, setTheme, toggleTheme],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (context === null) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return context;
}
