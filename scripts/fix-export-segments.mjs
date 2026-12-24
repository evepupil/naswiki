// Next.js 16 on Windows static export (`output: "export"`) can emit nested RSC prefetch segment files
// inside directories such as `screener/__next.screener/__PAGE__.txt`, whereas the client router requests
// flattened dot-separated filenames like `screener/__next.screener.__PAGE__.txt`.
// Flattening `__next.*` directories post-build prevents 404s during client-side prefetching.
// On platforms where Next.js already emits flattened files, this script is a safe no-op.
import { existsSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const outDir = process.argv[2] ?? join("apps", "site", "out");

if (!existsSync(outDir)) {
  console.log(`fix-export-segments: skipped (directory not found: ${outDir})`);
  process.exit(0);
}

function listFilesRecursive(dir) {
  return readdirSync(dir).flatMap((name) => {
    const fullPath = join(dir, name);
    return statSync(fullPath).isDirectory() ? listFilesRecursive(fullPath) : [fullPath];
  });
}

let flattenedCount = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const fullPath = join(dir, name);
    if (!statSync(fullPath).isDirectory()) {
      continue;
    }
    if (name.startsWith("__next.")) {
      for (const file of listFilesRecursive(fullPath)) {
        const flatName = `${name}.${relative(fullPath, file).split(sep).join(".")}`;
        renameSync(file, join(dir, flatName));
        flattenedCount += 1;
      }
      rmSync(fullPath, { recursive: true, force: true });
    } else {
      walk(fullPath);
    }
  }
}

walk(outDir);
console.log(`fix-export-segments: ${String(flattenedCount)} segment file(s) flattened in ${outDir}`);
