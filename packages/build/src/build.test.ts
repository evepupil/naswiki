import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { SUPPORTED_LOCALES, localizePath, type CatalogCoreBundle, type Locale } from "@homenas/catalog";
import { CatalogRepository, migrateDatabase, openCatalogDatabase } from "@homenas/storage";
import {
  assertZeroCommercialFields,
  buildSeoFiles,
  cleanupOrphanWebpImages,
  deployToCloudflareWorkers,
  diffChangedIndexNowUrls,
  exportCatalogData,
  exportLlmsFiles,
  exportOpenNasSpecs,
  exportSiteMediaFromDb,
  markTone,
  renderCloudflareHeaders,
  runImagePipeline,
  scanToolHtmlForCommercialPollution,
  submitIndexNowBatch,
  validateCuratedVsData,
  validateSitemapHreflangSymmetry,
  verifyCleanTools,
  verifyMediaCoverage,
  verifySiteOutput,
  verifyWorkersDevNoindexHeader,
  writeBrandMarkImage,
  writeIndexNowKeyFile,
  writeProductWebpImage,
  type SiteMediaManifest,
} from "./index.js";

const REPO_ROOT = resolve(import.meta.dirname, "..", "..", "..");
const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir !== undefined && existsSync(dir)) {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  }
});

function loadSeedBundle(): CatalogCoreBundle {
  const seedDir = join(REPO_ROOT, "content", "catalog-inbox", "seed");
  const readJson = (file: string): Record<string, unknown> =>
    JSON.parse(readFileSync(join(seedDir, file), "utf8")) as Record<string, unknown>;

  const f1 = readJson("01-brands.json");
  const f2 = readJson("02-cpu-profiles.json");
  const f3 = readJson("03-nas-models.json");
  const f4 = readJson("04-m2-slots.json");
  const f5 = readJson("05-reference-parts.json");
  const f6 = readJson("06-compatibility-presets-policy.json");

  const db = openCatalogDatabase(":memory:");
  try {
    migrateDatabase(db);
    const repo = new CatalogRepository(db);
    repo.ingestAtomic({
      brands: f1["brands"] as CatalogCoreBundle["brands"],
      cpu_profiles: f2["cpu_profiles"] as CatalogCoreBundle["cpu_profiles"],
      nas_models: f3["nas_models"] as CatalogCoreBundle["nas_models"],
      nas_m2_slots: f4["nas_m2_slots"] as CatalogCoreBundle["nas_m2_slots"],
      ref_hdds: f5["ref_hdds"] as CatalogCoreBundle["ref_hdds"],
      ref_ram_modules: f5["ref_ram_modules"] as CatalogCoreBundle["ref_ram_modules"],
      ref_ups_tiers: f5["ref_ups_tiers"] as CatalogCoreBundle["ref_ups_tiers"],
      compatibility_reports: f6["compatibility_reports"] as CatalogCoreBundle["compatibility_reports"],
      calc_presets: f6["calc_presets"] as CatalogCoreBundle["calc_presets"],
      policy_timeline: f6["policy_timeline"] as CatalogCoreBundle["policy_timeline"],
    });
    return repo.exportCoreBundle("2026-12-24T12:00:00.000Z");
  } finally {
    db.close();
  }
}

function buildHtmlWithHreflang(
  routePath: string,
  siteUrl: string,
  bodyHtml: string,
  locales: readonly Locale[] = SUPPORTED_LOCALES,
  includeXDefault = true,
  htmlLang: Locale = "en",
): string {
  const origin = siteUrl.replace(/\/+$/, "");
  const links = locales.map((loc) => {
    const localized = localizePath(routePath, loc);
    const trailing = localized === "/" ? "/" : `${localized}/`;
    return `  <link rel="alternate" hreflang="${loc}" href="${origin}${trailing}" />`;
  });
  if (includeXDefault) {
    const defPath = localizePath(routePath, "en");
    const defTrailing = defPath === "/" ? "/" : `${defPath}/`;
    links.push(`  <link rel="alternate" hreflang="x-default" href="${origin}${defTrailing}" />`);
  }
  return [
    "<!DOCTYPE html>",
    `<html lang="${htmlLang}">`,
    "<head>",
    '  <meta charset="utf-8" />',
    "  <title>HomeNASWiki Test Page</title>",
    ...links,
    "</head>",
    `<body>${bodyHtml}</body>`,
    "</html>",
  ].join("\n");
}

describe("@homenas/build open-nas-specs export & zero commercial leakage", () => {
  it("exports all open-nas-specs files with MIT/CC-BY-4.0 metadata and zero affiliate_brand_key residue", () => {
    const bundle = loadSeedBundle();
    // Ensure the seed actually has an HDD with affiliate_brand_key so stripping is genuinely exercised
    expect(bundle.ref_hdds.some((h) => h.affiliate_brand_key !== null)).toBe(true);

    const outDir = createTempDir("homenas-opendata-");
    const result = exportOpenNasSpecs({ bundle, outDir });

    expect(result.manifest.dataset_name).toBe("open-nas-specs");
    expect(result.manifest.commercial_tracking_free).toBe(true);
    expect(result.manifest.licenses).toEqual({ code: "MIT", data: "CC-BY-4.0" });
    expect(result.manifest.files.map((f) => f.filename)).toEqual([
      "models.json",
      "models.csv",
      "cpu-profiles.json",
      "m2-slots.json",
      "drive-lock-history.json",
      "hdd-cmr-smr.json",
    ]);

    for (const filename of [
      "models.json",
      "models.csv",
      "cpu-profiles.json",
      "m2-slots.json",
      "drive-lock-history.json",
      "hdd-cmr-smr.json",
      "manifest.json",
    ]) {
      const content = readFileSync(join(outDir, filename), "utf8");
      expect(content).not.toContain("affiliate_brand_key");
      expect(content).not.toContain("affiliate_program");
      expect(content).not.toMatch(/awin1\.com|goaffpro|anrdoezrs\.net|dpbolvw\.net|rakuten|adsbygoogle/i);
    }

    const hdds = JSON.parse(readFileSync(join(outDir, "hdd-cmr-smr.json"), "utf8")) as Record<string, unknown>[];
    expect(hdds.length).toBe(bundle.ref_hdds.length);
    for (const hdd of hdds) {
      expect("affiliate_brand_key" in hdd).toBe(false);
    }
  });

  it("assertZeroCommercialFields rejects affiliate keys and tracking URLs", () => {
    expect(() => {
      assertZeroCommercialFields({ id: "wd", affiliate_brand_key: "wd_cj" });
    }).toThrow(/affiliate_brand_key/i);
    expect(() => {
      assertZeroCommercialFields({ link: "https://www.amazon.com/s?k=ds925&tag=homenas-20" });
    }).toThrow(/tag=/i);
    expect(() => {
      assertZeroCommercialFields({ link: "https://www.awin1.com/cread.php?id=90851" });
    }).toThrow(/awin1/i);
  });
});

describe("@homenas/build catalog-export, image-pipeline, and llms-export", () => {
  it("exports catalog-core.json, 6 i18n packs with fallback warnings when content/i18n is absent, and site-content.json", () => {
    const bundle = loadSeedBundle();
    const fakeContent = createTempDir("homenas-content-");
    const outData = createTempDir("homenas-outdata-");

    writeFileSync(join(fakeContent, "site.json"), readFileSync(join(REPO_ROOT, "content", "site.json"), "utf8"));
    writeFileSync(
      join(fakeContent, "retailers.json"),
      readFileSync(join(REPO_ROOT, "content", "retailers.json"), "utf8"),
    );

    const res = exportCatalogData({
      repoRoot: REPO_ROOT,
      bundle: {
        ...bundle,
        nas_models: bundle.nas_models.map((nas) => ({
          ...nas,
          image_url: `https://example.com/images/${nas.id}.png`,
        })),
      },
      contentDir: fakeContent,
      outDataDir: outData,
    });

    expect(existsSync(res.catalogCorePath)).toBe(true);
    expect(res.catalogCoreBytes).toBeGreaterThan(1000);
    expect(res.catalogCoreBytes).toBeLessThan(500 * 1024);
    // Returned bundle preserves real image_url for open-nas-specs, while serialized catalog-core.json nulls it out
    expect(res.bundle.nas_models[0]?.image_url).toMatch(/^https:\/\/example\.com\/images\//);
    const writtenCore = JSON.parse(readFileSync(res.catalogCorePath, "utf8")) as CatalogCoreBundle;
    expect(writtenCore.nas_models.every((nas) => nas.image_url === null)).toBe(true);
    expect(existsSync(res.siteContentPath)).toBe(true);
    expect(res.i18nAudits).toHaveLength(6);
    expect(res.warnings.some((w) => w.includes("i18n directory not found"))).toBe(true);

    for (const locale of SUPPORTED_LOCALES) {
      const p = join(outData, `i18n-${locale}.json`);
      expect(existsSync(p)).toBe(true);
      expect(JSON.parse(readFileSync(p, "utf8"))).toEqual({});
    }
  });

  it("audits i18n key completeness and flags missing/extra keys", () => {
    const bundle = loadSeedBundle();
    const fakeContent = createTempDir("homenas-i18n-content-");
    const outData = createTempDir("homenas-i18n-out-");
    mkdirSync(join(fakeContent, "i18n"), { recursive: true });
    writeFileSync(join(fakeContent, "site.json"), readFileSync(join(REPO_ROOT, "content", "site.json"), "utf8"));
    writeFileSync(
      join(fakeContent, "retailers.json"),
      readFileSync(join(REPO_ROOT, "content", "retailers.json"), "utf8"),
    );

    writeFileSync(join(fakeContent, "i18n", "en.json"), JSON.stringify({ "nav.home": "Home", "nav.tco": "TCO" }));
    writeFileSync(join(fakeContent, "i18n", "de.json"), JSON.stringify({ "nav.home": "Start", "extra.key": "Oops" }));

    const res = exportCatalogData({
      repoRoot: REPO_ROOT,
      bundle,
      contentDir: fakeContent,
      outDataDir: outData,
    });

    const deAudit = res.i18nAudits.find((a) => a.locale === "de");
    expect(deAudit?.missingKeys).toEqual(["nav.tco"]);
    expect(deAudit?.extraKeys).toEqual(["extra.key"]);
  });

  it("compresses images via sharp with SHA-256 filenames and safely skips missing originals", async () => {
    const outDir = createTempDir("homenas-img-");
    const samplePng = await sharp({
      create: { width: 120, height: 80, channels: 4, background: { r: 240, g: 245, b: 250, alpha: 1 } },
    })
      .png()
      .toBuffer();

    const first = await runImagePipeline({
      outDir,
      items: [
        { entityType: "nas_model", entityId: "synology-ds925-plus", sourceBuffer: samplePng, alt: "DS925+" },
        {
          entityType: "nas_model",
          entityId: "ugreen-dxp4800-plus",
          sourcePath: join(outDir, "does-not-exist.png"),
          alt: "DXP4800 Plus",
        },
      ],
    });

    expect(first.processedCount).toBe(1);
    expect(first.reusedCount).toBe(0);
    expect(first.placeholderCount).toBe(1);
    expect(existsSync(first.manifestPath)).toBe(true);
    expect(first.manifest.assets[0]?.fileName).toMatch(/^synology-ds925-plus-[a-f0-9]{12}\.webp$/);

    // Second run reuses content-hashed file
    const second = await runImagePipeline({
      outDir,
      items: [{ entityType: "nas_model", entityId: "synology-ds925-plus", sourceBuffer: samplePng, alt: "DS925+" }],
    });
    expect(second.processedCount).toBe(0);
    expect(second.reusedCount).toBe(1);
  });

  it("generates llms.txt, llms-full.txt (with DSM 7.3 & pitfalls), and per-model markdown sheets", () => {
    const bundle = loadSeedBundle();
    const publicDir = createTempDir("homenas-llms-");
    const res = exportLlmsFiles({ bundle, publicDir });

    const llmsTxt = readFileSync(res.llmsTxtPath, "utf8");
    const llmsFull = readFileSync(res.llmsFullTxtPath, "utf8");

    expect(llmsTxt).toContain("https://homenaswiki.com/screener/");
    expect(llmsTxt).toContain("/md/nas/synology-ds925-plus.md");
    expect(llmsFull).toContain("DSM 7.3");
    expect(llmsFull).toContain("WD60EFAX");
    expect(llmsFull).toContain("UGREEN NASync DXP4800 Plus");
    expect(res.modelMarkdownPaths).toHaveLength(bundle.nas_models.length);

    const ds925Md = readFileSync(join(publicDir, "md", "nas", "synology-ds925-plus.md"), "utf8");
    expect(ds925Md).toContain("DSM 7.3+");
    expect(ds925Md).toContain("hcl_required_pool");
  });
});

describe("@homenas/build SEO sitemap bidirectional hreflang & curated-vs validation", () => {
  it("generates 6-locale sharded sitemaps with strict bidirectional hreflang symmetry and x-default", () => {
    const bundle = loadSeedBundle();
    const publicDir = createTempDir("homenas-seo-");
    const seo = buildSeoFiles({
      bundle,
      publicDir,
      curatedVsSlugs: ["synology-ds925-plus-vs-ugreen-dxp4800-plus"],
    });

    expect(seo.shards).toHaveLength(6);
    const symmetry = validateSitemapHreflangSymmetry(seo.shards.map((s) => s.xml));
    expect(symmetry.errors).toEqual([]);
    expect(symmetry.ok).toBe(true);
    expect(symmetry.totalUrls).toBe(seo.canonicalPaths.length * 6);

    const robots = readFileSync(seo.robotsTxtPath, "utf8");
    expect(robots).toContain("User-agent: GPTBot");
    expect(robots).toContain("User-agent: ClaudeBot");
    expect(robots).toContain("Sitemap: https://homenaswiki.com/sitemap.xml");

    const headers = readFileSync(seo.headersPath, "utf8");
    expect(verifyWorkersDevNoindexHeader(headers).ok).toBe(true);
  });

  it("detects broken hreflang symmetry in sitemap shards", () => {
    const brokenXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://homenaswiki.com/</loc>
    <xhtml:link rel="alternate" hreflang="en" href="https://homenaswiki.com/" />
    <xhtml:link rel="alternate" hreflang="de" href="https://homenaswiki.com/de/" />
  </url>
  <url>
    <loc>https://homenaswiki.com/de/</loc>
    <xhtml:link rel="alternate" hreflang="de" href="https://homenaswiki.com/de/" />
  </url>
</urlset>`;

    const check = validateSitemapHreflangSymmetry([brokenXml], ["en", "de"]);
    expect(check.ok).toBe(false);
    expect(check.errors.some((e) => e.includes("x-default"))).toBe(true);
    expect(check.errors.some((e) => e.includes("Broken hreflang symmetry"))).toBe(true);
  });

  it("validates curated-vs model IDs and catches missing IDs, self-comparisons, and duplicates", () => {
    const validIds = new Set(["synology-ds925-plus", "ugreen-dxp4800-plus", "qnap-ts-464"]);

    const ok = validateCuratedVsData(
      [{ slug: "ds925-vs-dxp4800", nas_a_id: "synology-ds925-plus", nas_b_id: "ugreen-dxp4800-plus" }],
      validIds,
    );
    expect(ok.ok).toBe(true);
    expect(ok.validPairs).toHaveLength(1);

    const bad = validateCuratedVsData(
      [
        { slug: "self-vs", nas_a_id: "qnap-ts-464", nas_b_id: "qnap-ts-464" },
        { slug: "missing-id", nas_a_id: "qnap-ts-464", nas_b_id: "ghost-nas-999" },
        { slug: "pair-1", nas_a_id: "synology-ds925-plus", nas_b_id: "ugreen-dxp4800-plus" },
        { slug: "pair-2-dup", nas_a_id: "ugreen-dxp4800-plus", nas_b_id: "synology-ds925-plus" },
      ],
      validIds,
    );
    expect(bad.ok).toBe(false);
    expect(bad.errors.some((e) => e.includes("self-comparison"))).toBe(true);
    expect(bad.errors.some((e) => e.includes("ghost-nas-999"))).toBe(true);
    expect(bad.errors.some((e) => e.includes("duplicate A vs B"))).toBe(true);
  });
});

describe("@homenas/build verify-clean-tools community hard gate", () => {
  it("passes clean 6-locale /screener/, /tco-calculator/, and /migration/ pages", () => {
    const outDir = createTempDir("homenas-clean-ok-");
    const toolRoutes = [
      "screener/index.html",
      "de/screener/index.html",
      "ja/tco-calculator/index.html",
      "fr/migration/index.html",
      "es/tco-calculator/index.html",
      "zh/migration/index.html",
    ];
    for (const rel of toolRoutes) {
      const target = join(outDir, rel);
      mkdirSync(resolve(target, ".."), { recursive: true });
      writeFileSync(
        target,
        '<!DOCTYPE html><html lang="en"><body><a href="/nas/synology-ds925-plus/">DS925+</a><a href="https://github.com/007revad/Synology_enable_M2_volume" rel="noopener">Script</a></body></html>',
      );
    }

    // Commercial product detail page MAY contain rel="sponsored" without triggering clean-tools gate
    const nasPage = join(outDir, "nas", "ugreen-dxp4800-plus", "index.html");
    mkdirSync(resolve(nasPage, ".."), { recursive: true });
    writeFileSync(
      nasPage,
      '<!DOCTYPE html><html><body><a href="https://www.awin1.com/cread.php?awinmid=90851" rel="sponsored nofollow noopener">Buy UGREEN</a></body></html>',
    );

    const result = verifyCleanTools({ outDir, requireToolPagesPresent: true });
    expect(result.violations).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.scannedPages).toHaveLength(6);
  });

  it("blocks any tool page containing rel='sponsored', affiliate domains/params, or ad scripts", () => {
    const cases: readonly { readonly name: string; readonly html: string; readonly expectedRule: string }[] = [
      {
        name: "rel=sponsored",
        html: '<a href="https://example.com" rel="nofollow sponsored noopener">Buy</a>',
        expectedRule: "rel-sponsored",
      },
      {
        name: "awin1.com",
        html: '<a href="https://www.awin1.com/cread.php?awinmid=90851">UGREEN</a>',
        expectedRule: "affiliate-domain-awin",
      },
      {
        name: "goaffpro",
        html: '<script src="https://api.goaffpro.com/loader.js"></script>',
        expectedRule: "affiliate-domain-goaffpro",
      },
      {
        name: "anrdoezrs.net (CJ)",
        html: '<a href="https://www.anrdoezrs.net/links/1234/type/dlg/https://westerndigital.com">WD</a>',
        expectedRule: "affiliate-domain-cj-anrdoezrs",
      },
      {
        name: "dpbolvw.net (CJ)",
        html: '<a href="https://www.dpbolvw.net/click-1234">WD</a>',
        expectedRule: "affiliate-domain-cj-dpbolvw",
      },
      {
        name: "Amazon tag=",
        html: '<a href="https://www.amazon.com/s?k=ds925&tag=homenas-20">Amazon</a>',
        expectedRule: "affiliate-param-tag",
      },
      {
        name: "Rakuten",
        html: '<a href="https://hb.afl.rakuten.co.jp/ichiba/">Rakuten</a>',
        expectedRule: "affiliate-domain-rakuten",
      },
      {
        name: "googlesyndication",
        html: '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>',
        expectedRule: "ad-network-googlesyndication",
      },
      {
        name: "adsbygoogle inline",
        html: '<ins class="adsbygoogle"></ins><script>(adsbygoogle = window.adsbygoogle || []).push({});</script>',
        expectedRule: "ad-network-adsbygoogle",
      },
    ];

    for (const testCase of cases) {
      const violations = scanToolHtmlForCommercialPollution(testCase.html, `de/screener/index.html`);
      expect(violations.length, `Expected violation for ${testCase.name}`).toBeGreaterThan(0);
      expect(violations.some((v) => v.rule === testCase.expectedRule)).toBe(true);
    }

    // End-to-end directory scan must fail when even a single localized tool page is polluted
    const outDir = createTempDir("homenas-clean-fail-");
    mkdirSync(join(outDir, "ja", "tco-calculator"), { recursive: true });
    writeFileSync(
      join(outDir, "ja", "tco-calculator", "index.html"),
      '<html><body><a href="https://www.amazon.co.jp/s?k=nas&tag=evil-22">Buy</a></body></html>',
    );
    const res = verifyCleanTools({ outDir });
    expect(res.ok).toBe(false);
    expect(res.violations[0]?.filePath).toBe("ja/tco-calculator/index.html");

    // Must also block commercial code leaked into client JS chunks loaded by clean tool pages (P0-5)
    const jsLeakOut = createTempDir("homenas-clean-js-fail-");
    mkdirSync(join(jsLeakOut, "screener"), { recursive: true });
    mkdirSync(join(jsLeakOut, "_next", "static", "chunks"), { recursive: true });
    writeFileSync(
      join(jsLeakOut, "screener", "index.html"),
      '<!DOCTYPE html><html lang="en"><head><script src="/_next/static/chunks/shared.js" defer></script></head><body>Clean UI</body></html>',
    );
    writeFileSync(
      join(jsLeakOut, "_next", "static", "chunks", "shared.js"),
      'export const retailers = [{ id: "ugreen-direct-awin", url: "https://www.amazon.de/s?k=nas" }]; export function DualTierBuyCard() {}',
    );
    const jsRes = verifyCleanTools({ outDir: jsLeakOut });
    expect(jsRes.ok).toBe(false);
    expect(jsRes.scannedJsChunks).toContain("_next/static/chunks/shared.js");
    expect(jsRes.violations.some((v) => v.rule === "commercial-component-leak")).toBe(true);
    expect(jsRes.violations.some((v) => v.rule === "commercial-retailer-domain-leak")).toBe(true);
  });
});

describe("@homenas/build verify-output gate (dead links, _headers, catalog size, hreflang)", () => {
  it("passes a well-formed static export and catches broken links, missing _headers, and oversized catalog-core.json", () => {
    const outDir = createTempDir("homenas-out-");
    const siteUrl = "https://homenaswiki.com";

    writeFileSync(join(outDir, "_headers"), renderCloudflareHeaders(), "utf8");
    for (const loc of SUPPORTED_LOCALES) {
      const subDir = loc === "en" ? outDir : join(outDir, loc);
      mkdirSync(subDir, { recursive: true });
      const href = loc === "en" ? "/de/" : "/";
      writeFileSync(
        join(subDir, "index.html"),
        buildHtmlWithHreflang("/", siteUrl, `<a href="${href}">Switch</a>`, SUPPORTED_LOCALES, true, loc),
        "utf8",
      );
    }

    const corePath = join(createTempDir("homenas-core-"), "catalog-core.json");
    writeFileSync(corePath, JSON.stringify({ ok: true }), "utf8");

    const pass = verifySiteOutput({ outDir, siteUrl, catalogCorePath: corePath });
    expect(pass.errors).toEqual([]);
    expect(pass.ok).toBe(true);

    // Inject broken link, local path leak, wrong html lang, corrupt _headers, and oversize catalog-core.json
    writeFileSync(
      join(outDir, "index.html"),
      buildHtmlWithHreflang("/", siteUrl, '<a href="/nas/missing-model/">Dead</a><a href="./nope.html">RelDead</a>'),
      "utf8",
    );
    writeFileSync(
      join(outDir, "de", "index.html"),
      buildHtmlWithHreflang("/", siteUrl, '<a href="/">Switch</a>', SUPPORTED_LOCALES, true, "en"),
      "utf8",
    );
    writeFileSync(
      join(outDir, "leak.json"),
      JSON.stringify({ sourcePath: "C:\\code\\HomeNASWiki\\workspace-data\\media\\a.png" }),
      "utf8",
    );
    writeFileSync(join(outDir, "_headers"), "/*\n  X-Content-Type-Options: nosniff\n", "utf8");
    writeFileSync(corePath, "x".repeat(510 * 1024), "utf8");

    const fail = verifySiteOutput({ outDir, siteUrl, catalogCorePath: corePath });
    expect(fail.ok).toBe(false);
    expect(
      fail.errors.some((e) => e.rule === "broken-internal-link" && e.message.includes("/nas/missing-model/")),
    ).toBe(true);
    expect(fail.errors.some((e) => e.rule === "broken-internal-link" && e.message.includes("/nope.html"))).toBe(true);
    expect(fail.errors.some((e) => e.rule === "headers-workers-dev-noindex")).toBe(true);
    expect(fail.errors.some((e) => e.rule === "catalog-core-size")).toBe(true);
    expect(fail.errors.some((e) => e.rule === "html-lang-mismatch")).toBe(true);
    expect(fail.errors.some((e) => e.rule === "local-path-leak-win")).toBe(true);
  });
});

describe("@homenas/build deploy wrappers (workers-deploy & indexnow)", () => {
  it("supports dry-run workers deploy and IndexNow diff + batch submission with 403 retry", async () => {
    const outDir = createTempDir("homenas-deploy-");
    writeFileSync(join(outDir, "_headers"), renderCloudflareHeaders(), "utf8");
    writeFileSync(join(outDir, "index.html"), "<html><body>Home</body></html>", "utf8");

    const keyInfo = writeIndexNowKeyFile(outDir, "https://homenaswiki.com");
    expect(existsSync(keyInfo.filePath)).toBe(true);

    const dryDeploy = deployToCloudflareWorkers({
      repoRoot: REPO_ROOT,
      outDir,
      workerName: "homenaswiki",
      dryRun: true,
    });
    expect(dryDeploy.ok).toBe(true);
    expect(dryDeploy.dryRun).toBe(true);
    expect(dryDeploy.workerName).toBe("homenaswiki");
    expect(dryDeploy.commandLine).toContain("wrangler.jsonc");
    expect(dryDeploy.assetCount).toBe(3);

    const changed = diffChangedIndexNowUrls(
      { "https://homenaswiki.com/": "h1", "https://homenaswiki.com/old/": "h2" },
      { "https://homenaswiki.com/": "h1-updated", "https://homenaswiki.com/new/": "h3" },
    );
    expect(changed).toEqual([
      "https://homenaswiki.com/",
      "https://homenaswiki.com/new/",
      "https://homenaswiki.com/old/",
    ]);

    const dryIndexNow = await submitIndexNowBatch({
      siteUrl: "https://homenaswiki.com",
      urls: changed,
      dryRun: true,
    });
    expect(dryIndexNow.ok).toBe(true);
    expect(dryIndexNow.submittedCount).toBe(3);

    let attempts = 0;
    const liveIndexNow = await submitIndexNowBatch({
      siteUrl: "https://homenaswiki.com",
      urls: changed,
      maxAttempts: 3,
      waitFn: async () => Promise.resolve(),
      poster: async () => {
        attempts += 1;
        return Promise.resolve({ status: attempts === 1 ? 403 : 202 });
      },
    });
    expect(liveIndexNow.ok).toBe(true);
    expect(attempts).toBe(2);
    expect(liveIndexNow.submittedCount).toBe(3);
  });
});

describe("@homenas/build image pipeline (markTone, transparent trim, brand marks, orphan cleanup, media gate)", () => {
  it("classifies dark, light, opaque white-bg, and transparent RGBA buffers accurately with markTone", () => {
    const darkRgba = Buffer.from([20, 20, 20, 255, 40, 40, 40, 255]);
    const opaqueWhiteRgba = Buffer.from([250, 250, 250, 255, 240, 240, 240, 255]);
    const transparentWithWhiteRgba = Buffer.from([0, 0, 0, 0, 0, 0, 0, 100, 255, 255, 255, 255]);
    const transparentWithDarkRgba = Buffer.from([0, 0, 0, 0, 20, 20, 20, 255]);
    const allTransparentRgba = Buffer.from([255, 255, 255, 0, 255, 255, 255, 128]);

    expect(markTone(darkRgba)).toBe("dark");
    // Opaque white-background buffer with zero transparent pixels stays "dark" (carries its own light canvas)
    expect(markTone(opaqueWhiteRgba)).toBe("dark");
    expect(markTone(transparentWithWhiteRgba)).toBe("light");
    expect(markTone(transparentWithDarkRgba)).toBe("dark");
    expect(markTone(allTransparentRgba)).toBe("dark");
  });

  it("trims transparent cutouts, samples opaque (2,2) backgroundHex, exports SVG brand marks, and prunes orphan webps", async () => {
    const catalogDir = createTempDir("homenas-cat-img-");
    const marksDir = createTempDir("homenas-brand-marks-");

    // 1. Transparent 300x300 PNG with a centered 100x80 solid dark box -> trim should shrink to 100x80
    const box = await sharp({
      create: { width: 100, height: 80, channels: 4, background: { r: 30, g: 40, b: 50, alpha: 1 } },
    })
      .png()
      .toBuffer();
    const transparentCutout = await sharp({
      create: { width: 300, height: 300, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .composite([{ input: box, left: 100, top: 110 }])
      .png()
      .toBuffer();

    const cutoutMeta = await writeProductWebpImage(
      { bytes: transparentCutout, alt: "Cutout NAS", sourceUrl: "https://example.com/cutout.png" },
      catalogDir,
      "cutout-nas.webp",
      "/catalog-images",
    );
    expect(cutoutMeta.opaque).toBe(false);
    expect(cutoutMeta.background).toBeNull();
    expect(cutoutMeta.width).toBe(100);
    expect(cutoutMeta.height).toBe(80);
    expect(cutoutMeta.src).toBe("/catalog-images/cutout-nas.webp");

    // 2. Opaque photo -> samples (2,2) pixel hex
    const opaquePhoto = await sharp({
      create: { width: 120, height: 90, channels: 3, background: { r: 240, g: 245, b: 250 } },
    })
      .jpeg()
      .toBuffer();
    const opaqueMeta = await writeProductWebpImage(
      { bytes: opaquePhoto, alt: "Opaque NAS" },
      catalogDir,
      "opaque-nas.webp",
      "/catalog-images",
    );
    expect(opaqueMeta.opaque).toBe(true);
    expect(opaqueMeta.background).toMatch(/^#[0-9a-f]{6}$/);

    // 3. White SVG logo -> light tone, lossless WebP fitted inside 600x150
    const whiteSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 50"><rect x="10" y="10" width="180" height="30" fill="#ffffff"/></svg>',
    );
    const whiteLogo = await writeBrandMarkImage(
      { bytes: whiteSvg, mimeType: "image/svg+xml" },
      "logo",
      marksDir,
      "brand-white-logo.webp",
      "/brand-marks",
    );
    expect(whiteLogo.tone).toBe("light");
    expect(whiteLogo.width).toBeLessThanOrEqual(600);
    expect(whiteLogo.height).toBeLessThanOrEqual(150);

    // 4. Dark SVG icon -> dark tone, 256x256
    const darkSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#111111"/></svg>',
    );
    const darkIcon = await writeBrandMarkImage(
      { bytes: darkSvg, mimeType: "image/svg+xml" },
      "icon",
      marksDir,
      "brand-dark-icon.webp",
      "/brand-marks",
    );
    expect(darkIcon.tone).toBe("dark");
    expect(darkIcon.width).toBe(256);
    expect(darkIcon.height).toBe(256);

    // 4b. Opaque white-background PNG icon with red emblem (like Buffalo icon) -> MUST stay "dark", not "light"
    const redEmblem = await sharp({
      create: { width: 32, height: 32, channels: 3, background: { r: 210, g: 20, b: 30 } },
    })
      .png()
      .toBuffer();
    const opaqueWhiteBgIcon = await sharp({
      create: { width: 128, height: 128, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .composite([{ input: redEmblem, left: 48, top: 48 }])
      .png()
      .toBuffer();
    const buffaloLikeIcon = await writeBrandMarkImage(
      { bytes: opaqueWhiteBgIcon, mimeType: "image/png" },
      "icon",
      marksDir,
      "buffalo-like-icon.webp",
      "/brand-marks",
    );
    expect(buffaloLikeIcon.tone).toBe("dark");
    expect(buffaloLikeIcon.width).toBe(256);
    expect(buffaloLikeIcon.height).toBe(256);

    // 5. Orphan cleanup removes stale .webp but keeps active .webp and non-.webp files
    writeFileSync(join(catalogDir, "stale-old.webp"), "stale");
    writeFileSync(join(catalogDir, "keep-readme.txt"), "keep");
    const removed = cleanupOrphanWebpImages(catalogDir, new Set(["cutout-nas.webp", "opaque-nas.webp"]));
    expect(removed).toBe(1);
    expect(existsSync(join(catalogDir, "stale-old.webp"))).toBe(false);
    expect(existsSync(join(catalogDir, "keep-readme.txt"))).toBe(true);
    expect(existsSync(join(catalogDir, "cutout-nas.webp"))).toBe(true);
  });

  it("exports SQLite-linked media assets to media-manifest.json and enforces verifyMediaCoverage hard gate", async () => {
    const bundle = loadSeedBundle();
    const tmpRoot = createTempDir("homenas-media-gate-");
    const dbPath = join(tmpRoot, "test.db");
    const publicDir = join(tmpRoot, "public");
    const catalogImagesDir = join(publicDir, "catalog-images");
    const brandMarksDir = join(publicDir, "brand-marks");
    const manifestPath = join(tmpRoot, "media-manifest.json");

    const samplePng = await sharp({
      create: { width: 80, height: 80, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .png()
      .toBuffer();
    const darkSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><rect width="120" height="40" fill="#111111"/></svg>',
    );

    const db = openCatalogDatabase(dbPath);
    try {
      migrateDatabase(db);
      const repo = new CatalogRepository(db);
      repo.ingestAtomic({
        brands: bundle.brands,
        cpu_profiles: bundle.cpu_profiles,
        nas_models: bundle.nas_models,
        nas_m2_slots: bundle.nas_m2_slots,
        ref_hdds: bundle.ref_hdds,
        ref_ram_modules: bundle.ref_ram_modules,
        ref_ups_tiers: bundle.ref_ups_tiers,
        compatibility_reports: bundle.compatibility_reports,
        calc_presets: bundle.calc_presets,
        policy_timeline: bundle.policy_timeline,
      });

      for (const nas of bundle.nas_models) {
        repo.upsertMedia({
          entity_type: "nas_model",
          entity_id: nas.id,
          mime_type: "image/png",
          width: 80,
          height: 80,
          bytes: samplePng,
          source_url: `https://example.com/${nas.id}.png`,
          alt: nas.full_name,
        });
      }
      for (const brand of bundle.brands) {
        repo.upsertMedia({
          entity_type: "brand_logo",
          entity_id: brand.id,
          mime_type: "image/svg+xml",
          width: 120,
          height: 40,
          bytes: darkSvg,
          source_url: `https://example.com/${brand.id}-logo.svg`,
          alt: `${brand.name} Logo`,
        });
      }
    } finally {
      db.close();
    }

    const exported = await exportSiteMediaFromDb({
      bundle,
      dbPath,
      catalogImagesDir,
      brandMarksDir,
      manifestPath,
    });
    expect(exported.nasCount).toBe(bundle.nas_models.length);
    expect(exported.brandLogoCount).toBe(bundle.brands.length);

    // Passes when thresholds match the seed brand count
    const pass = verifyMediaCoverage({
      publicDir,
      manifestPath,
      bundle,
      minBrandMarksCount: bundle.brands.length,
    });
    expect(pass.errors).toEqual([]);
    expect(pass.ok).toBe(true);
    expect(pass.stats.totalNasCoverage).toBe(1);

    // Fails with default minBrandMarksCount=12 when seed only has fewer brands
    if (bundle.brands.length < 12) {
      const failBrandCount = verifyMediaCoverage({ publicDir, manifestPath, bundle });
      expect(failBrandCount.ok).toBe(false);
      expect(failBrandCount.errors.some((e) => e.rule === "media-brand-marks-coverage")).toBe(true);
    }

    // Fails when a core brand current model is missing from manifest
    const synologyCurrent = bundle.nas_models.find((n) => n.brand_id === "synology" && n.status === "current");
    expect(synologyCurrent).toBeDefined();
    if (synologyCurrent !== undefined) {
      const brokenManifest: SiteMediaManifest = {
        ...exported.manifest,
        nas: Object.fromEntries(Object.entries(exported.manifest.nas).filter(([id]) => id !== synologyCurrent.id)),
      };
      const failCore = verifyMediaCoverage({
        publicDir,
        manifest: brokenManifest,
        bundle,
        minBrandMarksCount: bundle.brands.length,
      });
      expect(failCore.ok).toBe(false);
      expect(
        failCore.errors.some((e) => e.rule === "media-core-brand-coverage" && e.message.includes(synologyCurrent.id)),
      ).toBe(true);
    }

    // Fails when a registered physical .webp file is deleted from disk
    const firstNasEntry = Object.values(exported.manifest.nas)[0];
    expect(firstNasEntry).toBeDefined();
    if (firstNasEntry !== undefined) {
      rmSync(join(publicDir, firstNasEntry.src.replace(/^\/+/, "")), { force: true });
      const failMissingFile = verifyMediaCoverage({
        publicDir,
        manifestPath,
        bundle,
        minBrandMarksCount: bundle.brands.length,
      });
      expect(failMissingFile.ok).toBe(false);
      expect(failMissingFile.errors.some((e) => e.rule === "media-file-missing")).toBe(true);
    }
  });
});
