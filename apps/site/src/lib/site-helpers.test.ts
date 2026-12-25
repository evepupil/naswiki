import { describe, expect, it } from "vitest";
import searchIndexRaw from "../../public/search-index.json" with { type: "json" };
import { filterSearchSuggestions } from "./search-filter";
import type { QuickSearchItem } from "./catalog-data";
import { getCompatibleRamForNas, isSharedHddSeriesPhoto } from "./catalog-data";
import { isEuOrUkRegion } from "./affiliate-config";
import { buildPageMetadata } from "./metadata";
import { getLocalizedNasNote } from "./nas-notes-zh";
import { defaultCurrencyForRegion, defaultPreferencesForLocale, defaultRegionForLocale } from "./preferences-context";

describe("@homenas/site core integration helpers (P0-4, P1-4, P1-7, P1-10, P1-13)", () => {
  it("[P0-4] maps each locale to its regional market and currency defaults", () => {
    expect(defaultRegionForLocale("de")).toBe("DE");
    expect(defaultPreferencesForLocale("de").currency).toBe("EUR");
    expect(defaultRegionForLocale("fr")).toBe("EU");
    expect(defaultRegionForLocale("es")).toBe("EU");
    expect(defaultRegionForLocale("ja")).toBe("JP");
    expect(defaultPreferencesForLocale("ja").currency).toBe("JPY");
    expect(defaultCurrencyForRegion("UK")).toBe("GBP");
    expect(isEuOrUkRegion("DE")).toBe(true);
    expect(isEuOrUkRegion("EU")).toBe(true);
    expect(isEuOrUkRegion("UK")).toBe(true);
    expect(isEuOrUkRegion("US")).toBe(false);
    expect(isEuOrUkRegion("JP")).toBe(false);
  });

  it("[P1-4] strips duplicate trailing site name in page metadata and localizes zh NAS notes", () => {
    const meta = buildPageMetadata({
      locale: "zh",
      pathname: "/nas/synology-ds925-plus/",
      title: "Synology DS925+ 参数 | HomeNASWiki",
      description: "测试描述",
    });
    expect(meta.title).toBe("Synology DS925+ 参数");
    expect(meta.openGraph?.title).toBe("Synology DS925+ 参数 | HomeNASWiki");

    const zhNote = getLocalizedNasNote({ id: "synology-ds925-plus", notes: "English note" }, "zh");
    expect(zhNote).toContain("V1500B");
    expect(zhNote).toContain("DX525");
  });

  it("[P1-7] matches Chinese brand aliases and feature keywords against exported public/search-index.json", () => {
    const payload = searchIndexRaw as unknown as { readonly items: readonly QuickSearchItem[] };
    expect(payload.items.length).toBeGreaterThanOrEqual(180);

    for (const query of ["群晖", "绿联", "威联通", "铁威马", "盘锁", "万兆", "全闪", "叠瓦"]) {
      const hits = filterSearchSuggestions(payload.items, query);
      expect(hits.length, `Expected hits for Chinese query '${query}'`).toBeGreaterThan(0);
    }
  });

  it("[P1-10 & P1-13] detects shared HDD series photos and deducts soldered RAM in compatible RAM lookup", () => {
    expect(isSharedHddSeriesPhoto("wd-red-plus-8tb-wd80efpx")).toBe(true);
    const ds423Ram = getCompatibleRamForNas("synology-ds423-plus");
    expect(ds423Ram.every((mod) => mod.capacity_gb <= 16)).toBe(true);
  });
});
