// Ensures `apps/site/src/data/catalog-core.json` and `site-content.json` exist before running Next.js dev or build.
// If the local SQLite database is not yet initialized, runs `pnpm wiki ingest` first, then `pnpm wiki export`.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dbPath = join(root, "workspace-data", "homenas.db");
const catalogCorePath = join(root, "apps", "site", "src", "data", "catalog-core.json");
const siteContentPath = join(root, "apps", "site", "src", "data", "site-content.json");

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

if (!existsSync(catalogCorePath) || !existsSync(siteContentPath)) {
  if (!existsSync(dbPath)) {
    console.log("workspace-data/homenas.db not found; running `pnpm wiki ingest`...");
    runPnpmWiki("ingest");
  }
  console.log("Static site data missing; running `pnpm wiki export`...");
  runPnpmWiki("export");
}
