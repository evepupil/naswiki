import { join, resolve } from "node:path";
import { verifyMediaCoverage } from "@homenas/build";

export interface MediaCheckCommandOptions {
  readonly repoRoot: string;
  readonly outDataDir?: string;
  readonly outPublicDir?: string;
}

export function runMediaCheckCommand(options: MediaCheckCommandOptions): number {
  const repoRoot = resolve(options.repoRoot);
  const outDataDir = resolve(options.outDataDir ?? join(repoRoot, "apps", "site", "src", "data"));
  const outPublicDir = resolve(options.outPublicDir ?? join(repoRoot, "apps", "site", "public"));

  const result = verifyMediaCoverage({
    publicDir: outPublicDir,
    catalogCorePath: join(outDataDir, "catalog-core.json"),
    manifestPath: join(outDataDir, "media-manifest.json"),
  });

  const s = result.stats;
  for (const warn of result.warnings) {
    console.warn(`[wiki media-check] WARN [${warn.rule}] ${warn.path}: ${warn.message}`);
  }

  if (!result.ok) {
    console.error(`[wiki media-check] FAILED media coverage gate with ${String(result.errors.length)} error(s):`);
    for (const err of result.errors) {
      console.error(`  - [${err.rule}] ${err.path}: ${err.message}`);
    }
    return 1;
  }

  console.log(
    `[wiki media-check] PASS — NAS ${String(s.coveredNas)}/${String(s.totalNas)} (${(s.totalNasCoverage * 100).toFixed(1)}%), current ${String(s.coveredCurrentNas)}/${String(s.currentNas)} (${(s.currentNasCoverage * 100).toFixed(1)}%), brands ${String(s.brandsWithMarks)}/${String(s.totalBrands)}, HDDs ${String(s.coveredHdds)}/${String(s.totalHdds)}, files checked=${String(s.checkedFiles)}.`,
  );
  return 0;
}
