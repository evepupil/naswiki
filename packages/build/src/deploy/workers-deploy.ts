import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

export interface WranglerRunInput {
  readonly command: string;
  readonly args: readonly string[];
  readonly cwd: string;
}

export interface WranglerRunOutput {
  readonly status: number;
  readonly stdout: string;
  readonly stderr: string;
}

export type CommandExecutor = (input: WranglerRunInput) => WranglerRunOutput;

export interface WorkersDeployOptions {
  readonly repoRoot: string;
  readonly outDir?: string;
  readonly workerName?: string;
  readonly wranglerConfigPath?: string;
  readonly environment?: string;
  readonly dryRun?: boolean;
  readonly executor?: CommandExecutor;
}

export interface WorkersDeployResult {
  readonly ok: boolean;
  readonly dryRun: boolean;
  readonly workerName: string;
  readonly outDir: string;
  readonly assetCount: number;
  readonly commandLine: string;
  readonly message: string;
  readonly output?: string;
}

function countFilesRecursive(dir: string): number {
  let count = 0;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      count += countFilesRecursive(full);
    } else if (stats.isFile()) {
      count += 1;
    }
  }
  return count;
}

function defaultExecutor(input: WranglerRunInput): WranglerRunOutput {
  const result = spawnSync(input.command, [...input.args], {
    cwd: input.cwd,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

/**
 * Wraps Cloudflare Workers static-asset deployment via Wrangler with `--dry-run` support
 * and pre-flight validation of the output directory and `_headers` file.
 */
export function deployToCloudflareWorkers(options: WorkersDeployOptions): WorkersDeployResult {
  const repoRoot = resolve(options.repoRoot);
  const defaultOutDir = resolve(join(repoRoot, "apps", "site", "out"));
  const outDir = resolve(options.outDir ?? defaultOutDir);
  const workerName = options.workerName ?? "naswiki";
  const dryRun = options.dryRun === true;
  const defaultWranglerConfig = join(repoRoot, "wrangler.jsonc");
  const resolvedWranglerConfig =
    options.wranglerConfigPath !== undefined
      ? resolve(options.wranglerConfigPath)
      : existsSync(defaultWranglerConfig)
        ? defaultWranglerConfig
        : undefined;

  const args: string[] = ["exec", "wrangler", "deploy"];
  if (resolvedWranglerConfig !== undefined) {
    args.push("--config", resolvedWranglerConfig);
    if (outDir !== defaultOutDir) {
      args.push("--assets", outDir);
    }
  } else {
    args.push("--assets", outDir, "--name", workerName);
  }
  if (options.environment !== undefined) {
    args.push("--env", options.environment);
  }
  if (dryRun) {
    args.push("--dry-run");
  }

  const commandLine = `pnpm ${args.join(" ")}`;

  if (!existsSync(outDir)) {
    return {
      ok: false,
      dryRun,
      workerName,
      outDir,
      assetCount: 0,
      commandLine,
      message: `Static output directory not found at ${outDir}. Run 'pnpm build' first.`,
    };
  }

  const headersPath = join(outDir, "_headers");
  if (!existsSync(headersPath)) {
    return {
      ok: false,
      dryRun,
      workerName,
      outDir,
      assetCount: countFilesRecursive(outDir),
      commandLine,
      message: `Missing required _headers file in ${outDir}. Run 'pnpm wiki export' and rebuild before deploying.`,
    };
  }

  const assetCount = countFilesRecursive(outDir);

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      workerName,
      outDir,
      assetCount,
      commandLine,
      message: `[dry-run] Verified ${String(assetCount)} static asset(s) ready for worker '${workerName}'. Planned command: ${commandLine}`,
    };
  }

  const executor = options.executor ?? defaultExecutor;
  const run = executor({
    command: "pnpm",
    args,
    cwd: repoRoot,
  });

  if (run.status !== 0) {
    const detail = run.stderr.trim() || run.stdout.trim() || `exit code ${String(run.status)}`;
    return {
      ok: false,
      dryRun: false,
      workerName,
      outDir,
      assetCount,
      commandLine,
      message: `Wrangler deploy failed: ${detail}`,
    };
  }

  const trimmedOutput = [run.stdout.trim(), run.stderr.trim()].filter((part) => part.length > 0).join("\n");
  return {
    ok: true,
    dryRun: false,
    workerName,
    outDir,
    assetCount,
    commandLine,
    message: `Deployed ${String(assetCount)} static asset(s) to Cloudflare Worker '${workerName}'.`,
    ...(trimmedOutput.length > 0 ? { output: trimmedOutput } : {}),
  };
}
