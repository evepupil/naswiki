import { join, resolve } from "node:path";
import { runBackupCommand } from "./commands/backup.js";
import { runCheckCommand } from "./commands/check.js";
import { runDeployCommand } from "./commands/deploy.js";
import { runExportCommand } from "./commands/export.js";
import { HTML_FETCH_SOURCES, runHtmlFetchCommand, type HtmlFetchSource } from "./commands/html-fetch.js";
import { runIngestCommand } from "./commands/ingest.js";
import { runMediaCheckCommand } from "./commands/media-check.js";
import { runMediaIngestCommand } from "./commands/media-ingest.js";
import { runQnapFetchCommand } from "./commands/qnap-fetch.js";
import { runShopifyFetchCommand, type ShopifyBrandKey } from "./commands/shopify-fetch.js";
import { runStatusCommand } from "./commands/status.js";
import { runWpFetchCommand } from "./commands/wp-fetch.js";

function parseFlagValue(args: readonly string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1) {
    return undefined;
  }
  return args[idx + 1];
}

function hasFlag(args: readonly string[], flag: string): boolean {
  return args.includes(flag);
}

function isHtmlFetchSource(value: string): value is HtmlFetchSource {
  return value in HTML_FETCH_SOURCES;
}

function isShopifyBrandChoice(value: string): value is ShopifyBrandKey | "all" {
  return value === "terramaster" || value === "aoostar" || value === "all";
}

function printUsage(): void {
  console.log("HomeNASWiki Local CLI (pnpm wiki <command>)");
  console.log("");
  console.log("Storage & Validation Commands:");
  console.log(
    "  check          [--inbox <dir>]                       Validate content/site.json, retailers.json, and catalog-inbox JSON",
  );
  console.log(
    "  ingest         [--db <file>] [--inbox <dir>]         Atomically ingest validated inbox JSON into SQLite",
  );
  console.log(
    "  media-ingest   [--db <file>] [--manifests-dir <dir>] Ingest verified product & brand-mark images into SQLite",
  );
  console.log("  media-check    [--out-data <dir>] [--out-public <d>] Verify real-image coverage hard gate");
  console.log(
    "  status         [--db <file>]                         Print entity coverage and confidence distributions",
  );
  console.log("  backup         [--db <file>] [--out <file>]          Create a verified online SQLite backup");
  console.log("");
  console.log("Polite Read-Only Fetchers (L3):");
  console.log("  qnap-fetch     [--model <slug>] [--out <file>] [--dry-run]");
  console.log("  shopify-fetch  [--brand terramaster|aoostar|all] [--out <file>] [--dry-run]");
  console.log("  wp-fetch       [--url <endpoint>] [--out <file>] [--dry-run]");
  console.log(
    "  html-fetch     --source synology|ugnas|buffalo|asustor|unas [--url <url>] [--sitemap] [--out <file>] [--dry-run]",
  );
  console.log("");
  console.log("Static Export, Gates & Deployment (L4):");
  console.log("  export         [--db <file>] [--enforce-media] [--verify-out] [--strict-curated] [--skip-images]");
  console.log("  deploy         [--dry-run] [--env <name>] [--skip-verify] [--skip-indexnow]");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  const repoRoot = resolve(process.cwd());
  const dbPath = parseFlagValue(args, "--db") ?? join(repoRoot, "workspace-data", "homenas.db");
  const inboxDir = parseFlagValue(args, "--inbox");
  const outPath = parseFlagValue(args, "--out");
  const backupDir = join(repoRoot, "workspace-data", "backups");
  const dryRun = hasFlag(args, "--dry-run");

  let exitCode = 0;

  switch (command) {
    case "check":
      exitCode = runCheckCommand({
        repoRoot,
        ...(inboxDir !== undefined ? { inboxDir } : {}),
      });
      break;
    case "ingest":
      exitCode = runIngestCommand({
        repoRoot,
        dbPath,
        ...(inboxDir !== undefined ? { inboxDir } : {}),
      });
      break;
    case "media-ingest": {
      const manifestsDir = parseFlagValue(args, "--manifests-dir");
      exitCode = await runMediaIngestCommand({
        repoRoot,
        dbPath,
        ...(manifestsDir !== undefined ? { manifestsDir } : {}),
      });
      break;
    }
    case "media-check": {
      const outDataDir = parseFlagValue(args, "--out-data");
      const outPublicDir = parseFlagValue(args, "--out-public");
      exitCode = runMediaCheckCommand({
        repoRoot,
        ...(outDataDir !== undefined ? { outDataDir } : {}),
        ...(outPublicDir !== undefined ? { outPublicDir } : {}),
      });
      break;
    }
    case "status":
      exitCode = runStatusCommand({ dbPath });
      break;
    case "backup":
      exitCode = await runBackupCommand({
        dbPath,
        backupDir,
        ...(outPath !== undefined ? { outPath } : {}),
      });
      break;
    case "qnap-fetch": {
      const modelSlug = parseFlagValue(args, "--model");
      const cacheDir = parseFlagValue(args, "--cache-dir");
      exitCode = await runQnapFetchCommand({
        repoRoot,
        dryRun,
        ...(modelSlug !== undefined ? { modelSlug } : {}),
        ...(outPath !== undefined ? { outPath } : {}),
        ...(cacheDir !== undefined ? { cacheDir } : {}),
      });
      break;
    }
    case "shopify-fetch": {
      const brandArg = parseFlagValue(args, "--brand") ?? "all";
      if (!isShopifyBrandChoice(brandArg)) {
        console.error(`Invalid --brand '${brandArg}'. Expected: terramaster, aoostar, or all.`);
        exitCode = 1;
        break;
      }
      const cacheDir = parseFlagValue(args, "--cache-dir");
      exitCode = await runShopifyFetchCommand({
        repoRoot,
        brand: brandArg,
        dryRun,
        ...(outPath !== undefined ? { outPath } : {}),
        ...(cacheDir !== undefined ? { cacheDir } : {}),
      });
      break;
    }
    case "wp-fetch": {
      const endpointUrl = parseFlagValue(args, "--url");
      const cacheDir = parseFlagValue(args, "--cache-dir");
      exitCode = await runWpFetchCommand({
        repoRoot,
        dryRun,
        ...(endpointUrl !== undefined ? { endpointUrl } : {}),
        ...(outPath !== undefined ? { outPath } : {}),
        ...(cacheDir !== undefined ? { cacheDir } : {}),
      });
      break;
    }
    case "html-fetch": {
      const sourceArg = parseFlagValue(args, "--source") ?? "synology";
      if (!isHtmlFetchSource(sourceArg)) {
        console.error(
          `Invalid --source '${sourceArg}'. Expected one of: ${Object.keys(HTML_FETCH_SOURCES).join(", ")}.`,
        );
        exitCode = 1;
        break;
      }
      const url = parseFlagValue(args, "--url");
      const cacheDir = parseFlagValue(args, "--cache-dir");
      exitCode = await runHtmlFetchCommand({
        repoRoot,
        source: sourceArg,
        sitemap: hasFlag(args, "--sitemap"),
        dryRun,
        ...(url !== undefined ? { url } : {}),
        ...(outPath !== undefined ? { outPath } : {}),
        ...(cacheDir !== undefined ? { cacheDir } : {}),
      });
      break;
    }
    case "export": {
      const outDataDir = parseFlagValue(args, "--out-data");
      const outPublicDir = parseFlagValue(args, "--out-public");
      const siteOutDir = parseFlagValue(args, "--site-out");
      exitCode = await runExportCommand({
        repoRoot,
        dbPath,
        verifyOut: hasFlag(args, "--verify-out"),
        enforceMedia: hasFlag(args, "--enforce-media"),
        strictCurated: hasFlag(args, "--strict-curated"),
        skipImages: hasFlag(args, "--skip-images"),
        ...(outDataDir !== undefined ? { outDataDir } : {}),
        ...(outPublicDir !== undefined ? { outPublicDir } : {}),
        ...(siteOutDir !== undefined ? { siteOutDir } : {}),
      });
      break;
    }
    case "deploy": {
      const siteOutDir = parseFlagValue(args, "--site-out");
      const environment = parseFlagValue(args, "--env");
      exitCode = await runDeployCommand({
        repoRoot,
        dryRun,
        skipVerify: hasFlag(args, "--skip-verify"),
        skipIndexNow: hasFlag(args, "--skip-indexnow"),
        ...(siteOutDir !== undefined ? { siteOutDir } : {}),
        ...(environment !== undefined ? { environment } : {}),
      });
      break;
    }
    case undefined:
    case "-h":
    case "--help":
    case "help":
      printUsage();
      exitCode = 0;
      break;
    default:
      console.error(`Unknown command: '${command}'`);
      printUsage();
      exitCode = 1;
      break;
  }

  process.exitCode = exitCode;
}

main().catch((error: unknown) => {
  console.error("[wiki] Fatal error:", error);
  process.exitCode = 1;
});
