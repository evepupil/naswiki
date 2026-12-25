import type { RetailersConfig } from "@homenas/catalog";
import { describe, expect, it } from "vitest";
import {
  getBrand,
  getHdd,
  getNas,
  getRam,
  getUps,
  TEST_BRANDS,
  TEST_CPUS,
  TEST_HDDS,
  TEST_M2_SLOTS,
  TEST_NAS_MODELS,
  TEST_RETAILERS_CONFIG,
} from "./__fixtures__/seed-fixtures.js";
import {
  AFFILIATE_LINK_REL,
  calculateTcoPlan,
  compareTcoPlans,
  containsAffiliateUrl,
  decodeMigrationState,
  decodeScreenerState,
  decodeTcoState,
  DEFAULT_MIGRATION_STATE,
  DEFAULT_TCO_STATE,
  encodeMigrationState,
  encodeScreenerState,
  encodeTcoState,
  evaluateSynologyMigration,
  exportMigrationMarkdown,
  exportScreenerMarkdown,
  exportTcoMarkdown,
  routeHddOffers,
  routeNasOffers,
  routeProductPageOffers,
  runNasScreener,
} from "./index.js";

describe("synology-migrator", () => {
  const catalog = {
    nasModels: TEST_NAS_MODELS,
    cpuProfiles: TEST_CPUS,
    nasM2Slots: TEST_M2_SLOTS,
  };

  it("triggers reverseDowngradeDanger on DS920+ -> DS925+ when 4K transcoding is selected and adds staging cold-backup budget for cross-brand", () => {
    const analysis = evaluateSynologyMigration(
      {
        sourceNasId: "synology-ds920-plus",
        candidateNasIds: ["synology-ds925-plus", "ugreen-dxp4800-plus", "terramaster-f4-424-pro"],
        dependencies: ["shr_mixed_drives", "synology_photos", "plex_4k_hw_transcode"],
        existingDataTb: 16,
        hasSpareBackupDrives: false,
        willingToRunScript: false,
        region: "US",
      },
      catalog,
    );

    const ds925Card = analysis.sameBrandCandidates.find((c) => c.targetNas.id === "synology-ds925-plus");
    expect(ds925Card).toBeDefined();
    expect(ds925Card?.isSameBrand).toBe(true);
    expect(ds925Card?.migrationType).toBe("in_place_drive_swap");
    expect(ds925Card?.reverseDowngradeDanger).toBe(true);
    expect(ds925Card?.reverseDowngrades.some((d) => d.code === "igpu_transcode_loss" && d.severity === "danger")).toBe(
      true,
    );
    expect(ds925Card?.migrationCost.stagingBackupCost).toBe(0);

    const dxpCard = analysis.crossBrandCandidates.find((c) => c.targetNas.id === "ugreen-dxp4800-plus");
    expect(dxpCard).toBeDefined();
    expect(dxpCard?.migrationType).toBe("cold_backup_and_rebuild");
    expect(dxpCard?.reverseDowngradeDanger).toBe(false);
    expect(dxpCard?.migrationCost.stagingBackupRequired).toBe(true);
    // 16 TiB data exceeds one 16TB external drive's ~14.26 TiB usable binary capacity -> requires 2 drives
    expect(dxpCard?.migrationCost.stagingBackupDriveCount).toBe(2);
    expect(dxpCard?.migrationCost.stagingBackupCost).toBeGreaterThan(0);
    expect(dxpCard?.migrationCost.estimatedTotalMigrationCost).toBe(
      dxpCard !== undefined ? dxpCard.migrationCost.chassisCost + dxpCard.migrationCost.stagingBackupCost : -1,
    );
    expect(
      dxpCard?.ecosystemFriction.some(
        (f) => f.dependency === "synology_photos" && f.replacementStack.includes("Immich"),
      ),
    ).toBe(true);
    expect(dxpCard?.checklist.length).toBeGreaterThanOrEqual(5);
  });

  it("flags Mini 10GbE slot loss and DX517->DX525 incompatibility on DS923+ -> DS925+", () => {
    const analysis = evaluateSynologyMigration(
      {
        sourceNasId: "synology-ds923-plus",
        candidateNasIds: ["synology-ds925-plus"],
        dependencies: ["docker_files_only"],
        existingDataTb: 10,
        hasSpareBackupDrives: true,
        willingToRunScript: true,
        region: "US",
      },
      catalog,
    );

    const ds925 = analysis.sameBrandCandidates[0];
    expect(ds925?.reverseDowngrades.map((d) => d.code)).toEqual(
      expect.arrayContaining(["ten_gbe_slot_loss", "expansion_unit_incompatible"]),
    );
  });
});

describe("dual-tier-router", () => {
  const brandsById = new Map(TEST_BRANDS.map((b) => [b.id, b]));

  it("prioritizes UGREEN Awin direct and TerraMaster GoAffPro, routes Synology via regional retailers with open alternatives", () => {
    const dxp4800 = getNas("ugreen-dxp4800-plus");
    const ugreenBrand = getBrand("ugreen");

    const ugreenDe = routeNasOffers(dxp4800, ugreenBrand, TEST_RETAILERS_CONFIG, "DE", {
      envTags: { HOMENAS_AFF_UGREEN_AWIN: "homenas-awin", HOMENAS_AFF_AMAZON_DE: "homenas-de-21" },
    });
    expect(ugreenDe.chassisOffers[0]?.retailerId).toBe("ugreen-direct-awin");
    expect(ugreenDe.chassisOffers[0]?.url).toContain("nas-eu.ugreen.com");
    expect(ugreenDe.chassisOffers[0]?.url).toContain("utm_source=homenas-awin");
    expect(ugreenDe.chassisOffers[0]?.rel).toBe(AFFILIATE_LINK_REL);

    const ds925 = getNas("synology-ds925-plus");
    const synologyBrand = getBrand("synology");
    const synologyUs = routeNasOffers(ds925, synologyBrand, TEST_RETAILERS_CONFIG, "US", {
      catalogModels: TEST_NAS_MODELS,
      brandsById,
    });
    expect(synologyUs.chassisOffers.map((o) => o.retailerId)).toEqual(["amazon-us", "adorama-us"]);
    expect(synologyUs.openAlternatives.length).toBeGreaterThan(0);
    expect(synologyUs.openAlternatives.every((alt) => alt.bays === 4)).toBe(true);
  });

  it("prioritizes WD Official CJ for CMR WD Red Plus, suppresses SMR drives, and strictly blocks Rakuten in JP", () => {
    const wd80efpx = getHdd("wd-red-plus-8tb-wd80efpx");
    const wd60efax = getHdd("wd-red-6tb-wd60efax");

    const wdUs = routeHddOffers(wd80efpx, TEST_RETAILERS_CONFIG, "US", {
      envTags: { HOMENAS_AFF_WD_CJ: "homenas-wd-cj" },
    });
    expect(wdUs.suppressedForSafety).toBe(false);
    expect(wdUs.offers[0]?.retailerId).toBe("wd-official-cj");
    expect(wdUs.offers[0]?.network).toBe("cj");
    expect(wdUs.offers[0]?.rel).toBe(AFFILIATE_LINK_REL);

    // SMR drives must not produce affiliate offers
    const smrUs = routeHddOffers(wd60efax, TEST_RETAILERS_CONFIG, "US");
    expect(smrUs.suppressedForSafety).toBe(true);
    expect(smrUs.offers).toHaveLength(0);

    // Inject a rogue Rakuten entry into retailers config and verify JP hard-blocks it
    const rogueConfig: RetailersConfig = {
      schema_version: 1,
      retailers: [
        ...TEST_RETAILERS_CONFIG.retailers,
        {
          id: "rakuten-jp-rogue",
          name: "Rakuten Ichiba Japan",
          tier: "regional_retailer",
          network: "direct",
          program_id: "rakuten",
          regions: ["JP"],
          brand_ids: [],
          part_categories: ["nas", "hdd", "ram", "nvme", "ups"],
          commission_range_pct: "2%",
          cookie_days: 1,
          priority: 1,
          domains: ["search.rakuten.co.jp"],
          search_url_template: "https://search.rakuten.co.jp/search/mall/{query}/",
          affiliate_param_name: null,
          affiliate_tag_env_var: null,
          notes: "Should be blocked in JP.",
        },
      ],
    };

    const jpNas = routeNasOffers(getNas("ugreen-dxp4800-plus"), getBrand("ugreen"), rogueConfig, "JP");
    expect(jpNas.chassisOffers.some((o) => o.url.includes("rakuten"))).toBe(false);
    expect(jpNas.chassisOffers[0]?.url).toContain("nas.ugreen.jp");

    const jpHdd = routeHddOffers(wd80efpx, rogueConfig, "JP");
    expect(jpHdd.offers.some((o) => o.url.includes("rakuten"))).toBe(false);
    expect(jpHdd.offers[0]?.retailerId).toBe("amazon-jp");

    // TerraMaster GoAffPro direct priority & combined product page helper
    const pageOffers = routeProductPageOffers({
      nas: getNas("terramaster-f4-424-pro"),
      brand: getBrand("terramaster"),
      companionHdds: [wd80efpx, wd60efax],
      retailersConfig: TEST_RETAILERS_CONFIG,
      region: "UK",
      options: { envTags: { HOMENAS_AFF_TERRAMASTER: "tm-ref", HOMENAS_AFF_WD_CJ: "wd-uk" } },
    });
    expect(pageOffers.nasRoute.chassisOffers[0]?.retailerId).toBe("terramaster-direct-goaffpro");
    expect(pageOffers.nasRoute.chassisOffers[0]?.url).toContain("ref=tm-ref");
    expect(pageOffers.accessoryRoutes[0]?.offers[0]?.retailerId).toBe("wd-official-cj");
    expect(pageOffers.accessoryRoutes[1]?.suppressedForSafety).toBe(true);
  });
});

describe("url-codec and markdown-export", () => {
  it("round-trips Screener, TCO, and Migration URLs and safely recovers from corrupted inputs", () => {
    const screenerQuery = encodeScreenerState({
      required4kStreams: 3,
      requiresAv1Decode: true,
      driveFreedom: "require_open_m2_no_script",
      minNetwork: "10g_or_pcie",
      noisePreset: "bedroom",
      minBays: 4,
      maxBays: 6,
      maxBudget: 800,
      budgetCurrency: "EUR",
    });
    const decodedScreener = decodeScreenerState(screenerQuery);
    expect(decodedScreener.recoveredFromInvalid).toBe(false);
    expect(decodedScreener.state.required4kStreams).toBe(3);
    expect(decodedScreener.state.driveFreedom).toBe("require_open_m2_no_script");
    expect(decodedScreener.state.budgetCurrency).toBe("EUR");

    const badScreener = decodeScreenerState("s4k=999&dl=invalid&nb=8&xb=2&cur=BTC");
    expect(badScreener.recoveredFromInvalid).toBe(true);
    expect(badScreener.invalidParams).toEqual(expect.arrayContaining(["s4k", "dl", "nb", "xb", "cur"]));

    // TCO round-trip & corruption recovery to default DE DS925+ vs DXP4800 Plus
    const tcoQuery = encodeTcoState(DEFAULT_TCO_STATE);
    const decodedTco = decodeTcoState(tcoQuery);
    expect(decodedTco.recoveredFromInvalid).toBe(false);
    expect(decodedTco.state).toEqual(DEFAULT_TCO_STATE);

    const badTco = decodeTcoState("reg=MARS&ah=20&ih=20&sh=20&a_nas=INVALID SLUG");
    expect(badTco.recoveredFromInvalid).toBe(true);
    expect(badTco.state.region).toBe("DE");
    expect(badTco.state.scenarioA.nasId).toBe("synology-ds925-plus");
    expect(badTco.state.scenarioB.nasId).toBe("ugreen-dxp4800-plus");

    const malformedPercent = decodeTcoState("?reg=%ZZbroken");
    expect(malformedPercent.recoveredFromInvalid).toBe(true);
    expect(malformedPercent.state).toEqual(DEFAULT_TCO_STATE);

    // Migration round-trip & recovery
    const migQuery = encodeMigrationState(DEFAULT_MIGRATION_STATE);
    const decodedMig = decodeMigrationState(migQuery);
    expect(decodedMig.recoveredFromInvalid).toBe(false);
    expect(decodedMig.state).toEqual(DEFAULT_MIGRATION_STATE);

    const badMig = decodeMigrationState("src=BAD!!&tb=-50&dep=unknown_dep");
    expect(badMig.recoveredFromInvalid).toBe(true);
    expect(badMig.state.sourceNasId).toBe("synology-ds920-plus");
  });

  it("exports clean, affiliate-free Reddit Markdown for Screener, TCO, and Migration", () => {
    const screenerRes = runNasScreener(
      {
        required4kStreams: 2,
        driveFreedom: "require_open_m2_no_script",
        minNetwork: "2.5g",
        noisePreset: "living_room",
      },
      { nasModels: TEST_NAS_MODELS, cpuProfiles: TEST_CPUS, nasM2Slots: TEST_M2_SLOTS },
    );
    const screenerMd = exportScreenerMarkdown(screenerRes, {
      shareUrl: "https://homenaswiki.com/screener?s4k=2&tag=strip-me",
    });
    expect(screenerMd).toContain("UGREEN NASync DXP4800 Plus");
    expect(screenerMd).toContain("Synology DiskStation DS925+");
    expect(containsAffiliateUrl(screenerMd)).toBe(false);
    expect(screenerMd).not.toContain("tag=strip-me");

    const planA = calculateTcoPlan({
      nas: getNas("synology-ds925-plus"),
      hdd: getHdd("wd-red-plus-8tb-wd80efpx"),
      driveCount: 4,
      raidMode: "shr1",
      filesystemProfile: "btrfs_dsm",
      ramModule: getRam("kingston-16gb-ddr4-2666-ecc-sodimm"),
      ramQty: 1,
      ups: getUps("ups-tier-850va"),
      dutyCycle: { activeHours: 4, idleHours: 14, sleepHours: 6 },
      tariff: { region: "DE", mode: "flat" },
      availableHdds: TEST_HDDS,
    });
    const planB = calculateTcoPlan({
      nas: getNas("ugreen-dxp4800-plus"),
      hdd: getHdd("wd-red-plus-8tb-wd80efpx"),
      driveCount: 4,
      raidMode: "raid5",
      filesystemProfile: "btrfs_generic",
      ramModule: getRam("crucial-16gb-ddr5-4800-sodimm"),
      ramQty: 1,
      nvmeCount: 2,
      nvmeUnitPrice: 75,
      nvmeUnitPriceCurrency: "EUR",
      ups: getUps("ups-tier-850va"),
      dutyCycle: { activeHours: 4, idleHours: 14, sleepHours: 6 },
      tariff: { region: "DE", mode: "flat" },
      availableHdds: TEST_HDDS,
    });
    const tcoMd = exportTcoMarkdown(compareTcoPlans(planA, planB), {
      shareUrl: "https://homenaswiki.com/tco-calculator?reg=DE",
    });
    expect(tcoMd).toContain("Total 3-Year TCO");
    expect(tcoMd).toContain("Usable Space (Binary TiB)");
    expect(containsAffiliateUrl(tcoMd)).toBe(false);

    const migAnalysis = evaluateSynologyMigration(
      {
        sourceNasId: "synology-ds920-plus",
        candidateNasIds: ["synology-ds925-plus", "ugreen-dxp4800-plus"],
        dependencies: ["shr_mixed_drives", "plex_4k_hw_transcode"],
        existingDataTb: 16,
        hasSpareBackupDrives: false,
        willingToRunScript: false,
        region: "US",
      },
      { nasModels: TEST_NAS_MODELS, cpuProfiles: TEST_CPUS, nasM2Slots: TEST_M2_SLOTS },
    );
    const migMd = exportMigrationMarkdown(migAnalysis);
    expect(migMd).toContain("Migration Scorecard");
    expect(migMd).toContain("- [ ]");
    expect(containsAffiliateUrl(migMd)).toBe(false);
  });
});
