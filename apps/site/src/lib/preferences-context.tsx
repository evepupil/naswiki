"use client";

import type { MarketRegion } from "@homenas/catalog";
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

const DEFAULT_PREFERENCES: UserPreferences = {
  region: "US",
  currency: "USD",
  theme: "light",
};

const VALID_REGIONS = new Set<MarketRegion>(["US", "DE", "EU", "UK", "JP"]);
const VALID_CURRENCIES = new Set<SiteCurrency>(["USD", "EUR", "GBP", "JPY"]);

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

function readStoredPreferences(): UserPreferences {
  if (typeof window === "undefined") {
    return DEFAULT_PREFERENCES;
  }

  let region: MarketRegion = DEFAULT_PREFERENCES.region;
  let currency: SiteCurrency = DEFAULT_PREFERENCES.currency;
  let theme: ThemeMode = DEFAULT_PREFERENCES.theme;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as Partial<Record<keyof UserPreferences, unknown>>;
      if (typeof parsed.region === "string" && VALID_REGIONS.has(parsed.region as MarketRegion)) {
        region = parsed.region as MarketRegion;
      }
      if (typeof parsed.currency === "string" && VALID_CURRENCIES.has(parsed.currency as SiteCurrency)) {
        currency = parsed.currency as SiteCurrency;
      } else {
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

  return { region, currency, theme };
}

function persistPreferences(prefs: UserPreferences): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode exceptions
  }
}

let currentSnapshot: UserPreferences = DEFAULT_PREFERENCES;
let isClientInitialized = false;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function ensureClientSnapshot(): UserPreferences {
  if (!isClientInitialized && typeof window !== "undefined") {
    isClientInitialized = true;
    currentSnapshot = readStoredPreferences();
  }
  return currentSnapshot;
}

function updatePreferences(updater: (prev: UserPreferences) => UserPreferences): void {
  const prev = ensureClientSnapshot();
  const next = updater(prev);
  if (next.region === prev.region && next.currency === prev.currency && next.theme === prev.theme) {
    return;
  }
  currentSnapshot = next;
  persistPreferences(next);
  applyThemeToDocument(next.theme);
  notifyListeners();
}

function subscribePreferences(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const handleStorage = (event: StorageEvent): void => {
      if (event.key === STORAGE_KEY) {
        currentSnapshot = readStoredPreferences();
        applyThemeToDocument(currentSnapshot.theme);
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

function getClientSnapshot(): UserPreferences {
  return ensureClientSnapshot();
}

function getServerSnapshot(): UserPreferences {
  return DEFAULT_PREFERENCES;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { readonly children: ReactNode }) {
  const prefs = useSyncExternalStore(subscribePreferences, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    applyThemeToDocument(prefs.theme);
  }, [prefs.theme]);

  const setRegion = useCallback((region: MarketRegion) => {
    updatePreferences((prev) => ({
      ...prev,
      region,
      currency: defaultCurrencyForRegion(region),
    }));
  }, []);

  const setCurrency = useCallback((currency: SiteCurrency) => {
    updatePreferences((prev) => ({
      ...prev,
      currency,
    }));
  }, []);

  const setRegionAndCurrency = useCallback((region: MarketRegion, currency: SiteCurrency) => {
    updatePreferences((prev) => ({
      ...prev,
      region,
      currency,
    }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    updatePreferences((prev) => ({
      ...prev,
      theme,
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    updatePreferences((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      region: prefs.region,
      currency: prefs.currency,
      theme: prefs.theme,
      setRegion,
      setCurrency,
      setRegionAndCurrency,
      setTheme,
      toggleTheme,
    }),
    [prefs.region, prefs.currency, prefs.theme, setRegion, setCurrency, setRegionAndCurrency, setTheme, toggleTheme],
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
