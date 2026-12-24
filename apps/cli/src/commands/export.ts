import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  buildSeoFiles,
  exportCatalogData,
  exportLlmsFiles,
  exportOpenNasSpecs,
  runImagePipeline,
  validateCuratedVsFile,
  verifyCleanTools,
  verifySiteOutput,
  writeIndexNowKeyFile,
  type ImagePipelineItem,
} from "@homenas/build";

export interface ExportCommandOptions {
  readonly repoRoot: string;
  readonly dbPath?: string;
  readonly outDataDir?: string;
  readonly outPublicDir?: string;
  readonly siteOutDir?: string;
  readonly verifyOut?: boolean;
  readonly strictCurated?: boolean;
  readonly skipImages?: boolean;
}

function extractGuideSlugs(guides: readonly unknown[]): string[] {
  const slugs: string[] = [];
  for (const item of guides) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const slug = (item as Record<string, unknown>)["slug"] ?? (item as Record<string, unknown>)["id"];
    if (typeof slug === "string" && slug.trim().length > 0) {
      slugs.push(slug.trim());
    }
  }
  return slugs;
}

export async function runExportCommand(options: ExportCommandOptions): Promise<number> {
  const repoRoot = resolve(options.repoRoot);
  const dbPath = resolve(options.dbPath ?? join(repoRoot, "workspace-data", "homenas.db"));
  const outDataDir = resolve(options.outDataDir ?? join(repoRoot, "apps", "site", "src", "data"));
  const outPublicDir = resolve(options.outPublicDir ?? join(repoRoot, "apps", "site", "public"));
  const siteOutDir = resolve(options.siteOutDir ?? join(repoRoot, "apps", "site", "out"));

  if (!existsSync(dbPath)) {
    console.error(`[wiki export] Database not found at ${dbPath}. Run 'pnpm wiki ingest' first.`);
    return 1;
  }

  // 1. Export catalog-core.json + 6x i18n-<locale>.json + site-content.json
  const catalogResult = exportCatalogData({
    repoRoot,
    dbPath,
    outDataDir,
  });

  for (const warning of catalogResult.warnings) {
    console.warn(`[wiki export] WARN: ${warning}`);
  }

  // 2. Validate curated A vs B pairs (if content/curated-vs.json exists)
  const curatedVsPath = join(repoRoot, "content", "curated-vs.json");
  const curatedCheck = validateCuratedVsFile(curatedVsPath, catalogResult.bundle);
  if (!curatedCheck.ok) {
    for (const err of curatedCheck.errors) {
      console.error(`[wiki export] curated-vs error: ${err}`);
    }
    if (options.strictCurated === true) {
      return 1;
    }
  }

  // 3. Export commercial-free open-nas-specs dataset under apps/site/public/data/
  const openDataResult = exportOpenNasSpecs({
    bundle: catalogResult.bundle,
    outDir: join(outPublicDir, "data"),
    siteConfig: catalogResult.siteConfig,
  });

  // 4. Export llms.txt, llms-full.txt, and per-model Markdown sheets under apps/site/public/
  const llmsResult = exportLlmsFiles({
    bundle: catalogResult.bundle,
    publicDir: outPublicDir,
    siteConfig: catalogResult.siteConfig,
  });

  // 5. Build 6-locale sharded sitemaps, robots.txt, _headers, and IndexNow verification key file
  const seoResult = buildSeoFiles({
    bundle: catalogResult.bundle,
    publicDir: outPublicDir,
    siteConfig: catalogResult.siteConfig,
    curatedVsSlugs: curatedCheck.validPairs.map((pair) => pair.slug),
    guideSlugs: extractGuideSlugs(catalogResult.siteContent.guides),
  });
  const indexNowKeyFile = writeIndexNowKeyFile(outPublicDir, catalogResult.siteConfig.siteUrl);

  // 6. Process local media assets (safely skipping missing originals and emitting a clean manifest)
  let imageSummary = "skipped";
  if (options.skipImages !== true) {
    const rawMediaDir = join(repoRoot, "workspace-data", "media");
    const items: ImagePipelineItem[] = catalogResult.bundle.nas_models.map((nas) => ({
      entityType: "nas_model",
      entityId: nas.id,
      sourcePath: join(rawMediaDir, `${nas.id}.png`),
      alt: nas.full_name,
      format: "webp",
    }));
    const imgResult = await runImagePipeline({
      items,
      outDir: join(outPublicDir, "catalog-images"),
      publicBasePath: "/catalog-images",
    });
    imageSummary = `processed=${String(imgResult.processedCount)} reused=${String(imgResult.reusedCount)} placeholders=${String(imgResult.placeholderCount)}`;
  }

  console.log(
    `[wiki export] OK — catalog-core.json (${(catalogResult.catalogCoreBytes / 1024).toFixed(1)} KB), ${String(catalogResult.i18nAudits.length)} i18n packs, site-content.json`,
  );
  console.log(
    `  open-nas-specs : ${String(openDataResult.writtenFiles.length)} files in ${openDataResult.outDir} (commercial_tracking_free=true)`,
  );
  console.log(
    `  llms/markdown  : llms.txt + llms-full.txt + ${String(llmsResult.modelMarkdownPaths.length)} model sheet(s)`,
  );
  console.log(
    `  seo/headers    : sitemap.xml + ${String(seoResult.shards.length)} locale shards (${String(seoResult.canonicalPaths.length)} routes/locale), robots.txt, _headers, ${indexNowKeyFile.key}.txt`,
  );
  console.log(`  images         : ${imageSummary}`);

  // 7. Optional static export gate verification (--verify-out)
  if (options.verifyOut === true) {
    const outputGate = verifySiteOutput({
      outDir: siteOutDir,
      siteUrl: catalogResult.siteConfig.siteUrl,
      catalogCorePath: catalogResult.catalogCorePath,
    });
    const cleanToolsGate = verifyCleanTools({
      outDir: siteOutDir,
    });

    for (const warn of outputGate.warnings) {
      console.warn(`[wiki export --verify-out] WARN [${warn.rule}] ${warn.path}: ${warn.message}`);
    }

    if (!outputGate.ok) {
      console.error(`[wiki export --verify-out] FAILED output gate with ${String(outputGate.errors.length)} error(s):`);
      for (const err of outputGate.errors) {
        console.error(`  - [${err.rule}] ${err.path}: ${err.message}`);
      }
    }

    if (!cleanToolsGate.ok) {
      console.error(
        `[wiki export --verify-out] FAILED clean-tools gate with ${String(cleanToolsGate.violations.length)} violation(s):`,
      );
      for (const v of cleanToolsGate.violations) {
        console.error(`  - [${v.rule}] ${v.filePath}: ${v.message} (match: ${v.match})`);
      }
    }

    if (!outputGate.ok || !cleanToolsGate.ok) {
      return 1;
    }

    console.log(
      `[wiki export --verify-out] PASS — ${String(outputGate.totalFiles)} files, ${String(outputGate.totalHtmlPages)} HTML pages, ${String(cleanToolsGate.scannedPages.length)} clean tool page(s) verified.`,
    );
  }

  return 0;
}
