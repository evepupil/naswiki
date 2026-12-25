// Ensures `apps/site/src/data/catalog-core.json`, `site-content.json`, and `media-manifest.json`
// exist before running Next.js dev, lint, typecheck, or build.
// When `--enforce-media` is passed (production `apps/site` build), also enforces the build-time
// real-image coverage hard gate unless `HOMENAS_SKIP_MEDIA_GATE=1` is explicitly set.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dbPath = join(root, "workspace-data", "homenas.db");
const catalogCorePath = join(root, "apps", "site", "src", "data", "catalog-core.json");
const siteContentPath = join(root, "apps", "site", "src", "data", "site-content.json");
const retailersConfigPath = join(root, "apps", "site", "src", "data", "retailers-config.json");
const nasNotesZhPath = join(root, "apps", "site", "src", "data", "nas-notes-zh.json");
const mediaManifestPath = join(root, "apps", "site", "src", "data", "media-manifest.json");
const searchIndexPath = join(root, "apps", "site", "public", "search-index.json");

const enforceMedia = process.argv.includes("--enforce-media") && process.env["HOMENAS_SKIP_MEDIA_GATE"] !== "1";

function runPnpmWiki(args) {
  const result = spawnSync(`pnpm --silent wiki ${args}`, {
    cwd: root,
    stdio: "inherit",
    shell: true,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const dataMissing =
  !existsSync(catalogCorePath) ||
  !existsSync(siteContentPath) ||
  !existsSync(retailersConfigPath) ||
  !existsSync(nasNotesZhPath) ||
  !existsSync(mediaManifestPath) ||
  !existsSync(searchIndexPath);

if (dataMissing) {
  if (!existsSync(dbPath)) {
    console.log("workspace-data/homenas.db not found; running `pnpm wiki ingest`...");
    runPnpmWiki("ingest");
  }
  console.log("Static site data missing; running `pnpm wiki export`...");
  runPnpmWiki(enforceMedia ? "export --enforce-media" : "export");
} else if (enforceMedia) {
  runPnpmWiki("media-check");
}
