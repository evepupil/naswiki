// Generates visual contact sheets for human / coordinator visual QA:
//   - nas-0.png, nas-1.png, nas-2.png (48 NAS models per sheet, 8x6 grid; missing images flagged in red)
//   - hdds-0.png (deduplicated HDD series images + any missing HDDs; pass --all-hdds for every SKU)
//   - brand-marks.png (all brands' logo + icon pairs; light marks auto-placed on #222222 dark tile)
//
// Usage:
//   node scripts/image-sheet.mjs [--out artifacts/image-sheets] [--all-hdds]
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sharp = createRequire(join(PROJECT_ROOT, "packages", "build", "package.json"))("sharp");
const DATA_DIR = join(PROJECT_ROOT, "apps", "site", "src", "data");
const PUBLIC_DIR = join(PROJECT_ROOT, "apps", "site", "public");

const CELL = 160;
const LABEL = 30;
const COLUMNS = 8;
const PER_SHEET = 48;

function option(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
}

function escapeXml(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function loadJson(filePath, hint) {
  if (!existsSync(filePath)) {
    throw new Error(`Missing required file: ${filePath}. ${hint}`);
  }
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function resolvePublicAsset(src) {
  if (typeof src !== "string" || src.trim().length === 0) {
    return null;
  }
  const abs = join(PUBLIC_DIR, src.replace(/^\/+/, ""));
  return existsSync(abs) ? abs : null;
}

async function renderImageTile(absPath, width, height, bgColor) {
  const pad = 6;
  const innerW = Math.max(16, width - pad * 2);
  const innerH = Math.max(16, height - pad * 2);
  const resized = await sharp(absPath)
    .resize(innerW, innerH, { fit: "contain", background: bgColor })
    .flatten({ background: bgColor })
    .png()
    .toBuffer();

  return sharp({
    create: { width, height, channels: 3, background: bgColor },
  })
    .composite([{ input: resized, gravity: "center" }])
    .png()
    .toBuffer();
}

function renderMissingTile(width, height, subtitle = "") {
  const sub = subtitle
    ? `<text x="50%" y="66%" text-anchor="middle" font-size="10" font-family="Arial" fill="#991b1b">${escapeXml(subtitle.slice(0, 22))}</text>`
    : "";
  return Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">` +
      `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" fill="#fff5f5" stroke="#dc2626" stroke-width="2" rx="4"/>` +
      `<text x="50%" y="48%" text-anchor="middle" font-size="15" font-weight="bold" font-family="Arial" fill="#dc2626">MISSING</text>` +
      sub +
      `</svg>`,
  );
}

function renderLabel(text, width, height, left, top, isMissing = false) {
  const fill = isMissing ? "#b91c1c" : "#1f2937";
  const weight = isMissing ? "bold" : "normal";
  const maxChars = Math.max(12, Math.floor(width / 6.2));
  const clipped = text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
  return {
    input: Buffer.from(
      `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">` +
        `<text x="4" y="${Math.min(height - 8, 19)}" font-size="11" font-weight="${weight}" font-family="Arial" fill="${fill}">${escapeXml(clipped)}</text>` +
        `</svg>`,
    ),
    left,
    top,
  };
}

async function writeGridSheet(filePath, columns, rows, cellW, cellH, labelH, parts) {
  const totalW = columns * cellW;
  const totalH = Math.max(1, rows) * (cellH + labelH);
  await sharp({
    create: { width: totalW, height: totalH, channels: 3, background: "#eeeeee" },
  })
    .composite(parts)
    .png()
    .toFile(filePath);
  process.stdout.write(`${filePath}\n`);
}

async function generateNasSheets(nasModels, nasMediaMap, outDir) {
  for (let start = 0; start < nasModels.length; start += PER_SHEET) {
    const chunk = nasModels.slice(start, start + PER_SHEET);
    const parts = [];
    for (const [offset, nas] of chunk.entries()) {
      const left = (offset % COLUMNS) * CELL;
      const top = Math.floor(offset / COLUMNS) * (CELL + LABEL);
      const entry = nasMediaMap[nas.id];
      const absPath = entry ? resolvePublicAsset(entry.src) : null;

      if (absPath) {
        const bg = entry.background || "#ffffff";
        const tile = await renderImageTile(absPath, CELL - 8, CELL - 8, bg);
        parts.push({ input: tile, left: left + 4, top: top + 4 });
        parts.push(renderLabel(`${String(start + offset + 1)}. ${nas.id}`, CELL, LABEL, left, top + CELL, false));
      } else {
        parts.push({
          input: renderMissingTile(CELL - 8, CELL - 8, nas.status === "current" ? "CURRENT" : nas.status),
          left: left + 4,
          top: top + 4,
        });
        parts.push(renderLabel(`${String(start + offset + 1)}. ${nas.id}`, CELL, LABEL, left, top + CELL, true));
      }
    }
    const rows = Math.ceil(chunk.length / COLUMNS);
    const sheetIndex = Math.floor(start / PER_SHEET);
    await writeGridSheet(join(outDir, `nas-${String(sheetIndex)}.png`), COLUMNS, rows, CELL, CELL, LABEL, parts);
  }
}

async function generateHddSheets(hdds, hddMediaMap, outDir, allHdds) {
  /** @type {{ label: string; absPath: string | null; bg: string; missingSub: string }[]} */
  const tiles = [];

  if (allHdds) {
    for (const hdd of hdds) {
      const entry = hddMediaMap[hdd.id];
      const absPath = entry ? resolvePublicAsset(entry.src) : null;
      tiles.push({
        label: hdd.id,
        absPath,
        bg: entry?.background || "#ffffff",
        missingSub: hdd.series,
      });
    }
  } else {
    // Deduplicate covered HDDs by image src (or hash suffix), while keeping missing series visible
    const bySrc = new Map();
    const missingBySeries = new Map();

    for (const hdd of hdds) {
      const entry = hddMediaMap[hdd.id];
      const absPath = entry ? resolvePublicAsset(entry.src) : null;
      if (absPath) {
        // Dedupe by file content hash suffix if present (`-<12hex>.webp`), otherwise by src
        const hashMatch = /-([0-9a-f]{12})\.webp$/i.exec(entry.src);
        const dedupeKey = hashMatch ? hashMatch[1].toLowerCase() : entry.src;
        const existing = bySrc.get(dedupeKey);
        if (existing) {
          existing.count += 1;
        } else {
          bySrc.set(dedupeKey, {
            series: `${hdd.brand} ${hdd.series}`,
            absPath,
            bg: entry.background || "#ffffff",
            count: 1,
          });
        }
      } else {
        const key = `${hdd.brand} ${hdd.series}`;
        missingBySeries.set(key, (missingBySeries.get(key) ?? 0) + 1);
      }
    }

    for (const item of bySrc.values()) {
      tiles.push({
        label: `${item.series} (x${String(item.count)})`,
        absPath: item.absPath,
        bg: item.bg,
        missingSub: "",
      });
    }
    for (const [series, count] of missingBySeries.entries()) {
      tiles.push({
        label: `${series} (x${String(count)})`,
        absPath: null,
        bg: "#ffffff",
        missingSub: `x${String(count)} MISSING`,
      });
    }
  }

  for (let start = 0; start < tiles.length; start += PER_SHEET) {
    const chunk = tiles.slice(start, start + PER_SHEET);
    const parts = [];
    for (const [offset, item] of chunk.entries()) {
      const left = (offset % COLUMNS) * CELL;
      const top = Math.floor(offset / COLUMNS) * (CELL + LABEL);
      if (item.absPath) {
        const tile = await renderImageTile(item.absPath, CELL - 8, CELL - 8, item.bg);
        parts.push({ input: tile, left: left + 4, top: top + 4 });
        parts.push(renderLabel(`${String(start + offset + 1)}. ${item.label}`, CELL, LABEL, left, top + CELL, false));
      } else {
        parts.push({
          input: renderMissingTile(CELL - 8, CELL - 8, item.missingSub),
          left: left + 4,
          top: top + 4,
        });
        parts.push(renderLabel(`${String(start + offset + 1)}. ${item.label}`, CELL, LABEL, left, top + CELL, true));
      }
    }
    const rows = Math.ceil(chunk.length / COLUMNS);
    const sheetIndex = Math.floor(start / PER_SHEET);
    await writeGridSheet(join(outDir, `hdds-${String(sheetIndex)}.png`), COLUMNS, rows, CELL, CELL, LABEL, parts);
  }
}

async function generateBrandMarksSheet(brands, brandMediaMap, outDir) {
  const cols = 3;
  const logoW = 220;
  const iconW = 84;
  const slotH = 84;
  const gap = 8;
  const pad = 8;
  const cellW = pad + logoW + gap + iconW + pad;
  const cellH = pad + slotH + pad;
  const labelH = 28;
  const rows = Math.ceil(brands.length / cols);

  const parts = [];
  for (const [index, brand] of brands.entries()) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const left = col * cellW;
    const top = row * (cellH + labelH);
    const entry = brandMediaMap[brand.id] ?? {};

    // Logo slot
    const logoAbs = entry.logo ? resolvePublicAsset(entry.logo.src) : null;
    if (logoAbs) {
      const bg = entry.logo.tone === "light" ? "#222222" : "#ffffff";
      const tile = await renderImageTile(logoAbs, logoW, slotH, bg);
      parts.push({ input: tile, left: left + pad, top: top + pad });
    } else {
      parts.push({ input: renderMissingTile(logoW, slotH, "NO LOGO"), left: left + pad, top: top + pad });
    }

    // Icon slot
    const iconAbs = entry.icon ? resolvePublicAsset(entry.icon.src) : null;
    if (iconAbs) {
      const bg = entry.icon.tone === "light" ? "#222222" : "#ffffff";
      const tile = await renderImageTile(iconAbs, iconW, slotH, bg);
      parts.push({ input: tile, left: left + pad + logoW + gap, top: top + pad });
    } else {
      parts.push({
        input: renderMissingTile(iconW, slotH, "NO ICON"),
        left: left + pad + logoW + gap,
        top: top + pad,
      });
    }

    const logoTag = logoAbs ? entry.logo.tone : "missing";
    const iconTag = iconAbs ? entry.icon.tone : "missing";
    const missingBoth = !logoAbs && !iconAbs;
    parts.push(
      renderLabel(
        `${String(index + 1)}. ${brand.id} (${brand.name}) [L:${logoTag} I:${iconTag}]`,
        cellW,
        labelH,
        left,
        top + cellH,
        missingBoth,
      ),
    );
  }

  await writeGridSheet(join(outDir, "brand-marks.png"), cols, rows, cellW, cellH, labelH, parts);
}

async function main() {
  const outArg = option("out", join(PROJECT_ROOT, "artifacts", "image-sheets"));
  const outDir = isAbsolute(outArg) ? outArg : resolve(PROJECT_ROOT, outArg);
  const allHdds = process.argv.includes("--all-hdds");

  mkdirSync(outDir, { recursive: true });

  const catalog = loadJson(join(DATA_DIR, "catalog-core.json"), "Run 'pnpm wiki export' first.");
  const mediaManifest = loadJson(join(DATA_DIR, "media-manifest.json"), "Run 'pnpm wiki export' first.");

  const nasModels = Array.isArray(catalog.nas_models) ? catalog.nas_models : [];
  const refHdds = Array.isArray(catalog.ref_hdds) ? catalog.ref_hdds : [];
  const brands = Array.isArray(catalog.brands) ? catalog.brands : [];

  await generateNasSheets(nasModels, mediaManifest.nas ?? {}, outDir);
  if (refHdds.length > 0) {
    await generateHddSheets(refHdds, mediaManifest.hdds ?? {}, outDir, allHdds);
  }
  if (brands.length > 0) {
    await generateBrandMarksSheet(brands, mediaManifest.brands ?? {}, outDir);
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
