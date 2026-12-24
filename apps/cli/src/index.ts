import { join, resolve } from "node:path";
import { runBackupCommand } from "./commands/backup.js";
import { runCheckCommand } from "./commands/check.js";
import { runIngestCommand } from "./commands/ingest.js";
import { runStatusCommand } from "./commands/status.js";

function parseFlagValue(args: readonly string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1) {
    return undefined;
  }
  return args[idx + 1];
}

function printUsage(): void {
  console.log("HomeNASWiki Local CLI (pnpm wiki <command>)");
  console.log("");
  console.log("Commands:");
  console.log(
    "  check   [--inbox <dir>]                    Validate content/site.json, retailers.json, and catalog-inbox JSON",
  );
  console.log("  ingest  [--db <file>] [--inbox <dir>]      Atomically ingest validated inbox JSON into SQLite");
  console.log("  status  [--db <file>]                      Print entity coverage and confidence distributions");
  console.log("  backup  [--db <file>] [--out <file>]       Create a verified online SQLite backup");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  const repoRoot = resolve(process.cwd());
  const dbPath = parseFlagValue(args, "--db") ?? join(repoRoot, "workspace-data", "homenas.db");
  const inboxDir = parseFlagValue(args, "--inbox");
  const outPath = parseFlagValue(args, "--out");
  const backupDir = join(repoRoot, "workspace-data", "backups");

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
