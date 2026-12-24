import { loadAndValidateInbox } from "../inbox-loader.js";

export interface CheckCommandOptions {
  readonly repoRoot: string;
  readonly inboxDir?: string;
}

export function runCheckCommand(options: CheckCommandOptions): number {
  const result = loadAndValidateInbox({
    repoRoot: options.repoRoot,
    ...(options.inboxDir !== undefined ? { inboxDir: options.inboxDir } : {}),
  });

  console.log(`[wiki check] Scanned ${String(result.filesScanned.length)} inbox JSON file(s).`);
  if (!result.ok) {
    console.error(`[wiki check] FAILED with ${String(result.errors.length)} error(s):`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    return 1;
  }

  const p = result.payload;
  console.log("[wiki check] OK — All Zod, SMR, drive-lock, M.2, config, and foreign-key checks passed.");
  console.log(
    `  brands=${String(p.brands?.length ?? 0)} cpus=${String(p.cpu_profiles?.length ?? 0)} nas=${String(p.nas_models?.length ?? 0)} m2_slots=${String(p.nas_m2_slots?.length ?? 0)} compat=${String(p.compatibility_reports?.length ?? 0)}`,
  );
  console.log(
    `  hdds=${String(p.ref_hdds?.length ?? 0)} ram=${String(p.ref_ram_modules?.length ?? 0)} ups=${String(p.ref_ups_tiers?.length ?? 0)} presets=${String(p.calc_presets?.length ?? 0)} policy=${String(p.policy_timeline?.length ?? 0)}`,
  );
  return 0;
}
