import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  deployToCloudflareWorkers,
  diffChangedIndexNowUrls,
  hashOutputHtmlPages,
  loadIndexNowState,
  saveIndexNowState,
  submitIndexNowBatch,
  verifyCleanTools,
  verifySiteOutput,
} from "@homenas/build";
import { SiteConfigSchema } from "@homenas/catalog";

export interface DeployCommandOptions {
  readonly repoRoot: string;
  readonly siteOutDir?: string;
  readonly environment?: string;
  readonly dryRun?: boolean;
  readonly skipVerify?: boolean;
  readonly skipIndexNow?: boolean;
}

export async function runDeployCommand(options: DeployCommandOptions): Promise<number> {
  const repoRoot = resolve(options.repoRoot);
  const siteOutDir = resolve(options.siteOutDir ?? join(repoRoot, "apps", "site", "out"));
  const catalogCorePath = join(repoRoot, "apps", "site", "src", "data", "catalog-core.json");
  const mediaManifestPath = join(repoRoot, "apps", "site", "src", "data", "media-manifest.json");
  const dryRun = options.dryRun === true;

  const siteJsonPath = join(repoRoot, "content", "site.json");
  if (!existsSync(siteJsonPath)) {
    console.error(`[wiki deploy] Missing ${siteJsonPath}.`);
    return 1;
  }
  const siteConfig = SiteConfigSchema.parse(JSON.parse(readFileSync(siteJsonPath, "utf8")) as unknown);

  if (options.skipVerify !== true) {
    const outGate = verifySiteOutput({
      outDir: siteOutDir,
      siteUrl: siteConfig.siteUrl,
      catalogCorePath,
      mediaManifestPath,
      enforceMedia: true,
    });
    const cleanGate = verifyCleanTools({ outDir: siteOutDir });

    if (!outGate.ok || !cleanGate.ok) {
      console.error("[wiki deploy] Aborted: pre-deploy verification gates failed.");
      for (const err of outGate.errors) {
        console.error(`  - [${err.rule}] ${err.path}: ${err.message}`);
      }
      for (const v of cleanGate.violations) {
        console.error(`  - [${v.rule}] ${v.filePath}: ${v.message} (${v.match})`);
      }
      return 1;
    }
    console.log(
      `[wiki deploy] Pre-deploy gates PASS (${String(outGate.totalFiles)} files, ${String(cleanGate.scannedPages.length)} clean tool pages).`,
    );
  }

  const deployResult = deployToCloudflareWorkers({
    repoRoot,
    outDir: siteOutDir,
    workerName: siteConfig.workerName,
    dryRun,
    ...(options.environment !== undefined ? { environment: options.environment } : {}),
  });

  if (!deployResult.ok) {
    console.error(`[wiki deploy] ${deployResult.message}`);
    return 1;
  }
  console.log(`[wiki deploy] ${deployResult.message}`);
  if (deployResult.output !== undefined) {
    console.log(deployResult.output);
  }

  if (options.skipIndexNow !== true) {
    const statePath = join(repoRoot, "workspace-data", "indexnow-state.json");
    const prevHashes = loadIndexNowState(statePath);
    const currHashes = hashOutputHtmlPages(siteOutDir, siteConfig.siteUrl);
    const changed = diffChangedIndexNowUrls(prevHashes, currHashes);

    const indexNowResult = await submitIndexNowBatch({
      siteUrl: siteConfig.siteUrl,
      urls: changed,
      dryRun,
    });

    if (!indexNowResult.ok) {
      console.error(`[wiki deploy] IndexNow warning: ${indexNowResult.message}`);
      return 1;
    }
    console.log(`[wiki deploy] IndexNow: ${indexNowResult.message}`);

    if (!dryRun && changed.length > 0) {
      saveIndexNowState(statePath, currHashes);
    }
  }

  return 0;
}
