import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { CatalogRepository, openCatalogDatabase } from "@homenas/storage";
import { runExportCommand } from "./commands/export.js";
import { runIngestCommand } from "./commands/ingest.js";
import { ingestMediaManifests } from "./commands/media-ingest.js";
import { loadAndValidateInbox } from "./inbox-loader.js";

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

describe("@homenas/cli inbox validation & media pipeline", () => {
  it("validates content/site.json, content/retailers.json, and all seed inbox batches cleanly", () => {
    const result = loadAndValidateInbox({ repoRoot: REPO_ROOT });
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.filesScanned.length).toBeGreaterThanOrEqual(6);
    expect(result.payload.brands?.length).toBeGreaterThanOrEqual(5);
    expect(result.payload.cpu_profiles?.length).toBeGreaterThanOrEqual(8);
    expect(result.payload.nas_models?.length).toBeGreaterThanOrEqual(8);
    expect(result.payload.nas_m2_slots?.length).toBeGreaterThanOrEqual(16);
    expect(result.payload.ref_hdds?.some((h) => h.model_code === "WD60EFAX" && !h.raid_safe)).toBe(true);
    expect(result.payload.ref_ups_tiers?.length).toBeGreaterThanOrEqual(5);
  });

  it("ingests NAS, HDD, and SVG brand-mark manifests into SQLite and exports media-manifest.json + WebP files", async () => {
    const workDir = createTempDir("homenas-cli-media-");
    const dbPath = join(workDir, "homenas.db");
    const manifestsDir = join(workDir, "manifests");
    const imagesDir = join(workDir, "raw");
    const outDataDir = join(workDir, "site-data");
    const outPublicDir = join(workDir, "site-public");
    mkdirSync(manifestsDir, { recursive: true });
    mkdirSync(imagesDir, { recursive: true });

    // Seed temporary SQLite DB via ingest command
    const ingestExit = runIngestCommand({ repoRoot: REPO_ROOT, dbPath });
    expect(ingestExit).toBe(0);

    // Create a valid 1x1 opaque PNG (verified CRC) and SVG brand mark + invalid HTML payload
    const validPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );
    const validSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><rect width="120" height="40" fill="#1a1a1a"/></svg>',
    );
    const nasPngPath = join(imagesDir, "synology-ds925-plus.png");
    const hddPngPath = join(imagesDir, "wd-red-plus.png");
    const logoSvgPath = join(imagesDir, "synology-logo.svg");
    const iconPngPath = join(imagesDir, "synology-icon.png");
    const badHtmlPath = join(imagesDir, "broken.png");

    writeFileSync(nasPngPath, validPng);
    writeFileSync(hddPngPath, validPng);
    writeFileSync(logoSvgPath, validSvg);
    writeFileSync(iconPngPath, validPng);
    writeFileSync(badHtmlPath, "<html><body>403 Forbidden</body></html>");

    writeFileSync(
      join(manifestsDir, "nas-group1.json"),
      JSON.stringify({
        group: "nas-group1",
        generatedAt: "2026-12-24T00:00:00.000Z",
        items: [
          {
            entityType: "nas_model",
            entityId: "synology-ds925-plus",
            localPath: nasPngPath,
            sourceUrl: "https://www.synology.cn/img/ds925.png",
            pageUrl: "https://www.synology.cn/zh-cn/products/DS925+",
            alt: "Synology DiskStation DS925+",
            mimeType: "image/png",
          },
          {
            entityType: "nas_model",
            entityId: "qnap-ts-464",
            localPath: badHtmlPath,
            sourceUrl: "https://www.qnap.com/img/broken.png",
            alt: "Broken QNAP",
          },
        ],
        failed: [],
      }),
    );

    writeFileSync(
      join(manifestsDir, "hdds.json"),
      JSON.stringify({
        group: "hdds",
        generatedAt: "2026-12-24T00:00:00.000Z",
        items: [
          {
            entityType: "ref_hdd",
            entityId: "wd-red-plus-8tb-wd80efpx",
            localPath: hddPngPath,
            sourceUrl: "https://www.westerndigital.com/img/wd-red-plus.png",
            alt: "WD Red Plus 8TB",
          },
          {
            entityType: "ref_hdd",
            entityId: "wd-red-6tb-wd60efax",
            localPath: hddPngPath,
            sourceUrl: "https://www.westerndigital.com/img/wd-red-6tb.png",
            alt: "WD Red 6TB",
          },
        ],
        failed: [],
      }),
    );

    writeFileSync(
      join(manifestsDir, "brand-marks.json"),
      JSON.stringify({
        generatedAt: "2026-12-24T00:00:00.000Z",
        brands: [
          {
            brandId: "synology",
            logo: {
              localPath: logoSvgPath,
              sourceUrl: "https://www.synology.cn/img/logo.svg",
              pageUrl: "https://www.synology.cn/",
              mimeType: "image/svg+xml",
            },
            icon: {
              localPath: iconPngPath,
              sourceUrl: "https://www.synology.cn/img/icon.png",
              pageUrl: "https://www.synology.cn/",
              mimeType: "image/png",
            },
          },
        ],
      }),
    );

    const summary = await ingestMediaManifests({
      repoRoot: REPO_ROOT,
      dbPath,
      manifestsDir,
    });

    expect(summary.totalIngested).toBe(5);
    expect(summary.ingestedCounts["nas_model"]).toBe(1);
    expect(summary.ingestedCounts["ref_hdd"]).toBe(2);
    expect(summary.ingestedCounts["brand_logo"]).toBe(1);
    expect(summary.ingestedCounts["brand_icon"]).toBe(1);
    // 4 PNG links share the same validPng bytes + 1 SVG -> 2 unique SHA-256 blobs!
    expect(summary.uniqueSha256Count).toBe(2);
    expect(summary.nasImageUrlsUpdated).toBe(1);
    expect(summary.skippedOrFailed).toHaveLength(1);
    expect(summary.skippedOrFailed[0]?.entityId).toBe("qnap-ts-464");

    // Verify nas_models.image_url synced in SQLite
    const db = openCatalogDatabase(dbPath, { readonly: true, fileMustExist: true });
    try {
      const repo = new CatalogRepository(db);
      const bundle = repo.exportCoreBundle("2026-12-24T00:00:00.000Z");
      const ds925 = bundle.nas_models.find((n) => n.id === "synology-ds925-plus");
      expect(ds925?.image_url).toBe("https://www.synology.cn/img/ds925.png");
    } finally {
      db.close();
    }

    // Export from SQLite and verify media-manifest.json + physical WebP files
    const exportExit = await runExportCommand({
      repoRoot: REPO_ROOT,
      dbPath,
      outDataDir,
      outPublicDir,
    });
    expect(exportExit).toBe(0);

    const manifestPath = join(outDataDir, "media-manifest.json");
    expect(existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      readonly schema_version: number;
      readonly nas: Record<string, { readonly src: string; readonly sourceUrl?: string }>;
      readonly hdds: Record<string, { readonly src: string }>;
      readonly brands: Record<
        string,
        {
          readonly logo?: { readonly src: string; readonly tone: string };
          readonly icon?: { readonly src: string; readonly tone: string };
        }
      >;
    };

    expect(manifest.schema_version).toBe(1);
    expect(manifest.nas["synology-ds925-plus"]?.src).toMatch(
      /^\/catalog-images\/synology-ds925-plus-[a-f0-9]{12}\.webp$/,
    );
    expect(manifest.nas["synology-ds925-plus"]?.sourceUrl).toBe("https://www.synology.cn/img/ds925.png");
    expect(existsSync(join(outPublicDir, (manifest.nas["synology-ds925-plus"]?.src ?? "").replace(/^\/+/, "")))).toBe(
      true,
    );
    expect(Object.keys(manifest.hdds)).toHaveLength(2);
    expect(manifest.brands["synology"]?.logo?.tone).toBe("dark");
    expect(manifest.brands["synology"]?.icon?.src).toMatch(/^\/brand-marks\/synology-icon-[a-f0-9]{12}\.webp$/);

    // Re-running with --enforce-media must fail because coverage is < 85%
    const enforcedExit = await runExportCommand({
      repoRoot: REPO_ROOT,
      dbPath,
      outDataDir,
      outPublicDir,
      enforceMedia: true,
    });
    expect(enforcedExit).toBe(1);
  });
});
