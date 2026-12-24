import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import sharp from "sharp";
import type { CatalogCoreBundle } from "@homenas/catalog";
import {
  listLinkedMediaAssets,
  openCatalogDatabase,
  type LinkedMediaAsset,
  type MediaMimeType,
} from "@homenas/storage";

export type OutputImageFormat = "webp" | "png";

export interface ImagePipelineItem {
  readonly entityType: "brand" | "brand_logo" | "brand_icon" | "nas_model" | "ref_hdd" | "ref_ram" | "ref_ups";
  readonly entityId: string;
  readonly sourcePath?: string;
  readonly sourceBuffer?: Buffer;
  readonly alt: string;
  readonly format?: OutputImageFormat;
}

export interface ProcessedImageAsset {
  readonly entityType: ImagePipelineItem["entityType"];
  readonly entityId: string;
  readonly sha256: string;
  readonly fileName: string;
  readonly publicPath: string;
  readonly format: OutputImageFormat;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly opaque: boolean;
  readonly backgroundHex: string | null;
  readonly alt: string;
  readonly status: "processed" | "reused";
}

export interface SkippedImagePlaceholder {
  readonly entityType: ImagePipelineItem["entityType"];
  readonly entityId: string;
  readonly alt: string;
  readonly reason: string;
  readonly sourcePath: string | null;
}

export interface ImagePipelineManifest {
  readonly schema_version: 1;
  readonly generated_at: string;
  readonly assets: readonly ProcessedImageAsset[];
  readonly placeholders: readonly SkippedImagePlaceholder[];
}

export interface ImagePipelineOptions {
  readonly items: readonly ImagePipelineItem[];
  readonly outDir: string;
  readonly publicBasePath?: string;
  readonly maxDimension?: number;
  readonly webpQuality?: number;
  readonly overwrite?: boolean;
  readonly generatedAt?: string;
}

export interface ImagePipelineResult {
  readonly manifest: ImagePipelineManifest;
  readonly manifestPath: string;
  readonly processedCount: number;
  readonly reusedCount: number;
  readonly placeholderCount: number;
}

/**
 * Locked frontend media-manifest.json image metadata contract (aligned with wiki-tpl).
 */
export interface SiteImageMeta {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly opaque: boolean;
  readonly background: string | null;
  readonly sourceUrl?: string;
}

/**
 * Locked frontend media-manifest.json brand mark contract (aligned with wiki-tpl).
 */
export interface SiteBrandMarkMeta {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly tone: "dark" | "light";
}

export interface SiteBrandMarksEntry {
  readonly logo?: SiteBrandMarkMeta;
  readonly icon?: SiteBrandMarkMeta;
}

export interface SiteMediaManifest {
  readonly schema_version: 1;
  readonly generated_at: string;
  readonly nas: Record<string, SiteImageMeta>;
  readonly hdds: Record<string, SiteImageMeta>;
  readonly brands: Record<string, SiteBrandMarksEntry>;
}

export interface InspectedMediaBuffer {
  readonly mimeType: MediaMimeType;
  readonly width: number;
  readonly height: number;
  readonly bytes: Buffer;
}

export interface ExportSiteMediaOptions {
  readonly bundle: CatalogCoreBundle;
  readonly dbPath?: string;
  readonly assets?: readonly LinkedMediaAsset[];
  readonly catalogImagesDir: string;
  readonly brandMarksDir: string;
  readonly manifestPath: string;
  readonly catalogPublicPath?: string;
  readonly brandMarksPublicPath?: string;
  readonly maxDimension?: number;
  readonly webpQuality?: number;
  readonly generatedAt?: string;
}

export interface ExportSiteMediaResult {
  readonly manifest: SiteMediaManifest;
  readonly manifestPath: string;
  readonly nasCount: number;
  readonly hddCount: number;
  readonly brandLogoCount: number;
  readonly brandIconCount: number;
  readonly removedOrphanCatalogImages: number;
  readonly removedOrphanBrandMarks: number;
}

const DEFAULT_PRODUCT_IMAGE_SIZE = 960;
const DEFAULT_WEBP_QUALITY = 82;
const LOGO_BOX = { width: 600, height: 150 } as const;
const ICON_SIZE = 256;
const LIGHT_TONE_THRESHOLD = 0.8;

function rgbToHex(bytes: Buffer): string {
  const parts = [...bytes].slice(0, 3).map((value) => value.toString(16).padStart(2, "0"));
  return `#${parts.join("")}`;
}

function sha256Hex(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function sanitizeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function looksLikeSvg(bytes: Buffer): boolean {
  const head = bytes
    .subarray(0, 1024)
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .trimStart();
  if (head.startsWith("<svg")) {
    return true;
  }
  return head.startsWith("<?xml") && /<svg[\s>]/i.test(head);
}

/**
 * Determines whether a brand mark is predominantly dark or light based on average
 * Rec.709 luminance of opaque pixels (alpha > 128).
 *
 * Opaque images with no transparent pixels (e.g., white-background square icons with dark/colored
 * graphics inside) already carry their own light background and always return `"dark"`.
 * Only transparent-background marks whose opaque foreground pixels average luminance > 0.8 return `"light"`.
 * Fully transparent images default to `"dark"`.
 */
export function markTone(rgba: Uint8Array | Buffer, width?: number, height?: number): "dark" | "light" {
  let sum = 0;
  let opaqueCount = 0;
  let transparentCount = 0;
  for (let index = 0; index + 3 < rgba.length; index += 4) {
    if ((rgba[index + 3] ?? 0) <= 128) {
      transparentCount += 1;
      continue;
    }
    sum += 0.2126 * (rgba[index] ?? 0) + 0.7152 * (rgba[index + 1] ?? 0) + 0.0722 * (rgba[index + 2] ?? 0);
    opaqueCount += 1;
  }

  // Opaque image with zero transparent pixels (such as a white-background PNG icon) must not be
  // framed on a dark inverse tile; only transparent-background white/light marks return "light".
  if (transparentCount === 0) {
    return "dark";
  }

  // Defensive check: if explicit dimensions are supplied and all 4 corners are opaque light pixels,
  // treat as having a light canvas already even if a stray semi-transparent pixel exists inside.
  if (width !== undefined && height !== undefined && width > 0 && height > 0) {
    const corners: readonly [number, number][] = [
      [0, 0],
      [width - 1, 0],
      [0, height - 1],
      [width - 1, height - 1],
    ];
    const allCornersLightOpaque = corners.every(([x, y]) => {
      const idx = (y * width + x) * 4;
      if ((rgba[idx + 3] ?? 0) <= 128) {
        return false;
      }
      const lum = (0.2126 * (rgba[idx] ?? 0) + 0.7152 * (rgba[idx + 1] ?? 0) + 0.0722 * (rgba[idx + 2] ?? 0)) / 255;
      return lum > LIGHT_TONE_THRESHOLD;
    });
    if (allCornersLightOpaque) {
      return "dark";
    }
  }

  return opaqueCount > 0 && sum / opaqueCount / 255 > LIGHT_TONE_THRESHOLD ? "light" : "dark";
}

/**
 * Validates and inspects an original image buffer with Sharp (supporting SVG via density=300).
 * Rejects non-image payloads (e.g., HTML error pages) and normalizes rare raster formats (e.g. GIF/TIFF) to PNG.
 */
export async function inspectMediaBuffer(bytes: Buffer, hintMimeType?: string): Promise<InspectedMediaBuffer> {
  if (bytes.byteLength === 0) {
    throw new Error("Image buffer is empty");
  }

  const isSvg = hintMimeType === "image/svg+xml" || looksLikeSvg(bytes);
  if (isSvg) {
    const instance = sharp(bytes, { density: 300 });
    const meta = await instance.metadata();
    // Force full raster decode so broken SVGs fail fast during ingestion rather than during export
    await instance.stats();
    const width = meta.width;
    const height = meta.height;
    if (width <= 0 || height <= 0) {
      throw new Error("SVG image could not be rasterized to positive dimensions");
    }
    return {
      mimeType: "image/svg+xml",
      width,
      height,
      bytes,
    };
  }

  const meta = await sharp(bytes).metadata();
  // Force full pixel decode so truncated or CRC-corrupt files are caught during ingestion
  await sharp(bytes).stats();
  const width = meta.width;
  const height = meta.height;
  if (width <= 0 || height <= 0) {
    throw new Error("Image decoded with non-positive dimensions");
  }

  const format = meta.format;
  if (format === "jpeg") {
    return { mimeType: "image/jpeg", width, height, bytes };
  }
  if (format === "png") {
    return { mimeType: "image/png", width, height, bytes };
  }
  if (format === "webp") {
    return { mimeType: "image/webp", width, height, bytes };
  }
  if (format === "heif" || (format as string) === "avif") {
    return { mimeType: "image/avif", width, height, bytes };
  }
  if (format === "svg") {
    return { mimeType: "image/svg+xml", width, height, bytes };
  }

  // Convert other valid raster formats (e.g., gif, tiff) to lossless PNG so SQLite CHECK stays satisfied.
  const converted = await sharp(bytes).png().toBuffer({ resolveWithObject: true });
  return {
    mimeType: "image/png",
    width: converted.info.width,
    height: converted.info.height,
    bytes: converted.data,
  };
}

interface EncodedProductBuffer {
  readonly data: Buffer;
  readonly width: number;
  readonly height: number;
  readonly opaque: boolean;
  readonly background: string | null;
}

async function encodeProductWebpBuffer(
  rawBytes: Buffer,
  maxDimension: number,
  webpQuality: number,
): Promise<EncodedProductBuffer> {
  const { isOpaque } = await sharp(rawBytes).stats();
  let background: string | null = null;
  let sourceBytes = rawBytes;

  if (isOpaque) {
    const meta = await sharp(rawBytes).metadata();
    const left = Math.min(2, Math.max(0, meta.width - 1));
    const top = Math.min(2, Math.max(0, meta.height - 1));
    const pixel = await sharp(rawBytes).removeAlpha().extract({ left, top, width: 1, height: 1 }).raw().toBuffer();
    background = rgbToHex(pixel);
  } else {
    try {
      sourceBytes = await sharp(rawBytes).trim().toBuffer();
    } catch {
      sourceBytes = rawBytes;
    }
  }

  const { data, info } = await sharp(sourceBytes)
    .resize(maxDimension, maxDimension, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: webpQuality })
    .toBuffer({ resolveWithObject: true });

  return {
    data,
    width: info.width,
    height: info.height,
    opaque: isOpaque,
    background,
  };
}

/**
 * Processes and writes a single product image (NAS / HDD) aligned with wiki-tpl's `images.ts`:
 * - Opaque photos sample top-left `(2, 2)` pixel for seamless tile background matching.
 * - Transparent product cutouts are trimmed first so the hardware fills its frame cleanly.
 */
export async function writeProductWebpImage(
  image: { readonly bytes: Buffer; readonly alt: string; readonly sourceUrl?: string },
  directory: string,
  fileName: string,
  publicPath: string,
  options?: { readonly maxDimension?: number; readonly webpQuality?: number },
): Promise<SiteImageMeta> {
  const maxDimension = options?.maxDimension ?? DEFAULT_PRODUCT_IMAGE_SIZE;
  const webpQuality = options?.webpQuality ?? DEFAULT_WEBP_QUALITY;
  mkdirSync(directory, { recursive: true });

  const encoded = await encodeProductWebpBuffer(image.bytes, maxDimension, webpQuality);
  writeFileSync(join(directory, fileName), encoded.data);

  const normalizedPublicPath = publicPath.replace(/\/+$/, "");
  return {
    src: `${normalizedPublicPath}/${fileName}`,
    width: encoded.width,
    height: encoded.height,
    alt: image.alt,
    opaque: encoded.opaque,
    background: encoded.background,
    ...(image.sourceUrl !== undefined ? { sourceUrl: image.sourceUrl } : {}),
  };
}

/**
 * Processes and writes a brand logo or icon aligned with wiki-tpl's `brand-marks.ts`:
 * - Vector SVGs rasterize at 300 DPI.
 * - Logos are trimmed and fitted inside 600x150; icons are contained in 256x256 with transparent fill.
 * - Exports lossless WebP and computes `tone: "dark" | "light"` via `markTone()`.
 */
export async function writeBrandMarkImage(
  image: { readonly bytes: Buffer; readonly mimeType: string },
  role: "logo" | "icon",
  directory: string,
  fileName: string,
  publicPath: string,
): Promise<SiteBrandMarkMeta> {
  mkdirSync(directory, { recursive: true });

  const vector = image.mimeType === "image/svg+xml" || looksLikeSvg(image.bytes);
  const base = sharp(image.bytes, vector ? { density: 300 } : {}).ensureAlpha();
  // Measure tone on the original rasterized RGBA buffer BEFORE `.trim()` or `contain` padding
  // so opaque white-background icons aren't mistaken for transparent white marks (and trimmed white SVGs stay "light").
  const baseRaw = await base.clone().raw().toBuffer({ resolveWithObject: true });
  const tone = markTone(baseRaw.data, baseRaw.info.width, baseRaw.info.height);

  let shaped: ReturnType<typeof sharp>;
  if (role === "logo") {
    let trimmedPng: Buffer;
    try {
      trimmedPng = await base.trim().png().toBuffer();
    } catch {
      trimmedPng = await base.png().toBuffer();
    }
    shaped = sharp(trimmedPng).resize(LOGO_BOX.width, LOGO_BOX.height, {
      fit: "inside",
      withoutEnlargement: !vector,
    });
  } else {
    shaped = base.resize(ICON_SIZE, ICON_SIZE, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  }

  const png = await shaped.png().toBuffer();
  const info = await sharp(png).webp({ lossless: true }).toFile(join(directory, fileName));

  const normalizedPublicPath = publicPath.replace(/\/+$/, "");
  return {
    src: `${normalizedPublicPath}/${fileName}`,
    width: info.width,
    height: info.height,
    tone,
  };
}

/**
 * Deletes stale `.webp` files in `directory` that are not referenced by `activeFileNames`.
 * Non-`.webp` files are left untouched.
 */
export function cleanupOrphanWebpImages(directory: string, activeFileNames: ReadonlySet<string>): number {
  if (!existsSync(directory)) {
    return 0;
  }
  const activeLower = new Set([...activeFileNames].map((name) => name.toLowerCase()));
  const entries = readdirSync(directory, { withFileTypes: true });
  let removed = 0;

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".webp")) {
      continue;
    }
    if (!activeLower.has(entry.name.toLowerCase())) {
      rmSync(join(directory, entry.name), { force: true });
      removed += 1;
    }
  }

  return removed;
}

/**
 * Exports all SQLite-stored NAS, HDD, and Brand Logo/Icon media assets to static WebP files
 * under `apps/site/public/catalog-images/` and `apps/site/public/brand-marks/`, removes stale
 * orphan `.webp` files, and writes the locked `apps/site/src/data/media-manifest.json`.
 */
export async function exportSiteMediaFromDb(options: ExportSiteMediaOptions): Promise<ExportSiteMediaResult> {
  const catalogImagesDir = resolve(options.catalogImagesDir);
  const brandMarksDir = resolve(options.brandMarksDir);
  const manifestPath = resolve(options.manifestPath);
  const catalogPublicPath = (options.catalogPublicPath ?? "/catalog-images").replace(/\/+$/, "");
  const brandMarksPublicPath = (options.brandMarksPublicPath ?? "/brand-marks").replace(/\/+$/, "");
  const maxDimension = options.maxDimension ?? DEFAULT_PRODUCT_IMAGE_SIZE;
  const webpQuality = options.webpQuality ?? DEFAULT_WEBP_QUALITY;
  const generatedAt = options.generatedAt ?? new Date().toISOString();

  let linkedAssets: readonly LinkedMediaAsset[];
  if (options.assets !== undefined) {
    linkedAssets = options.assets;
  } else if (options.dbPath !== undefined) {
    const db = openCatalogDatabase(resolve(options.dbPath), { readonly: true, fileMustExist: true });
    try {
      linkedAssets = listLinkedMediaAssets(db);
    } finally {
      db.close();
    }
  } else {
    linkedAssets = [];
  }

  const nasById = new Map(options.bundle.nas_models.map((n) => [n.id, n]));
  const hddById = new Map(options.bundle.ref_hdds.map((h) => [h.id, h]));
  const brandIds = new Set(options.bundle.brands.map((b) => b.id));

  const nasEntries: [string, SiteImageMeta][] = [];
  const hddEntries: [string, SiteImageMeta][] = [];
  const brandMap = new Map<string, { logo?: SiteBrandMarkMeta; icon?: SiteBrandMarkMeta }>();

  const activeCatalogFiles = new Set<string>();
  const activeBrandMarkFiles = new Set<string>();
  const encodedProductCache = new Map<string, EncodedProductBuffer>();

  let brandLogoCount = 0;
  let brandIconCount = 0;

  for (const asset of linkedAssets) {
    const shortHash = asset.sha256.slice(0, 12);

    if (asset.entity_type === "nas_model") {
      const nas = nasById.get(asset.entity_id);
      if (nas === undefined) {
        continue;
      }
      mkdirSync(catalogImagesDir, { recursive: true });
      const fileName = `${sanitizeSlug(asset.entity_id)}-${shortHash}.webp`;
      activeCatalogFiles.add(fileName);

      let encoded = encodedProductCache.get(asset.sha256);
      if (encoded === undefined) {
        encoded = await encodeProductWebpBuffer(asset.bytes, maxDimension, webpQuality);
        encodedProductCache.set(asset.sha256, encoded);
      }
      writeFileSync(join(catalogImagesDir, fileName), encoded.data);

      const alt = asset.alt !== null && asset.alt.trim().length > 0 ? asset.alt.trim() : nas.full_name;
      nasEntries.push([
        asset.entity_id,
        {
          src: `${catalogPublicPath}/${fileName}`,
          width: encoded.width,
          height: encoded.height,
          alt,
          opaque: encoded.opaque,
          background: encoded.background,
          sourceUrl: asset.source_url,
        },
      ]);
      continue;
    }

    if (asset.entity_type === "ref_hdd") {
      const hdd = hddById.get(asset.entity_id);
      if (hdd === undefined) {
        continue;
      }
      mkdirSync(catalogImagesDir, { recursive: true });
      const fileName = `${sanitizeSlug(asset.entity_id)}-${shortHash}.webp`;
      activeCatalogFiles.add(fileName);

      let encoded = encodedProductCache.get(asset.sha256);
      if (encoded === undefined) {
        encoded = await encodeProductWebpBuffer(asset.bytes, maxDimension, webpQuality);
        encodedProductCache.set(asset.sha256, encoded);
      }
      writeFileSync(join(catalogImagesDir, fileName), encoded.data);

      const fallbackAlt = `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB (${hdd.model_code})`;
      const alt = asset.alt !== null && asset.alt.trim().length > 0 ? asset.alt.trim() : fallbackAlt;
      hddEntries.push([
        asset.entity_id,
        {
          src: `${catalogPublicPath}/${fileName}`,
          width: encoded.width,
          height: encoded.height,
          alt,
          opaque: encoded.opaque,
          background: encoded.background,
          sourceUrl: asset.source_url,
        },
      ]);
      continue;
    }

    if (asset.entity_type === "brand_logo" || asset.entity_type === "brand_icon") {
      if (!brandIds.has(asset.entity_id)) {
        continue;
      }
      const role = asset.entity_type === "brand_logo" ? "logo" : "icon";
      const fileName = `${sanitizeSlug(asset.entity_id)}-${role}-${shortHash}.webp`;
      activeBrandMarkFiles.add(fileName);

      const meta = await writeBrandMarkImage(
        { bytes: asset.bytes, mimeType: asset.mime_type },
        role,
        brandMarksDir,
        fileName,
        brandMarksPublicPath,
      );

      const existing = brandMap.get(asset.entity_id) ?? {};
      if (role === "logo") {
        existing.logo = meta;
        brandLogoCount += 1;
      } else {
        existing.icon = meta;
        brandIconCount += 1;
      }
      brandMap.set(asset.entity_id, existing);
    }
  }

  const removedOrphanCatalogImages = cleanupOrphanWebpImages(catalogImagesDir, activeCatalogFiles);
  const removedOrphanBrandMarks = cleanupOrphanWebpImages(brandMarksDir, activeBrandMarkFiles);

  nasEntries.sort(([a], [b]) => a.localeCompare(b));
  hddEntries.sort(([a], [b]) => a.localeCompare(b));
  const brandEntries = [...brandMap.entries()].sort(([a], [b]) => a.localeCompare(b));

  const manifest: SiteMediaManifest = {
    schema_version: 1,
    generated_at: generatedAt,
    nas: Object.fromEntries(nasEntries),
    hdds: Object.fromEntries(hddEntries),
    brands: Object.fromEntries(brandEntries),
  };

  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  return {
    manifest,
    manifestPath,
    nasCount: nasEntries.length,
    hddCount: hddEntries.length,
    brandLogoCount,
    brandIconCount,
    removedOrphanCatalogImages,
    removedOrphanBrandMarks,
  };
}

/**
 * Compresses local image assets to WebP or PNG using SHA-256 content-addressed filenames.
 * Missing original files are safely skipped and recorded in the placeholder manifest so builds stay deterministic.
 */
export async function runImagePipeline(options: ImagePipelineOptions): Promise<ImagePipelineResult> {
  const outDir = resolve(options.outDir);
  const publicBasePath = (options.publicBasePath ?? "/images/catalog").replace(/\/+$/, "");
  const maxDimension = options.maxDimension ?? DEFAULT_PRODUCT_IMAGE_SIZE;
  const webpQuality = options.webpQuality ?? DEFAULT_WEBP_QUALITY;
  const overwrite = options.overwrite === true;
  const generatedAt = options.generatedAt ?? new Date().toISOString();

  mkdirSync(outDir, { recursive: true });

  const assets: ProcessedImageAsset[] = [];
  const placeholders: SkippedImagePlaceholder[] = [];
  let processedCount = 0;
  let reusedCount = 0;

  for (const item of options.items) {
    let rawBytes: Buffer | null = null;
    if (item.sourceBuffer !== undefined) {
      rawBytes = item.sourceBuffer;
    } else if (item.sourcePath !== undefined) {
      const resolvedSource = resolve(item.sourcePath);
      if (existsSync(resolvedSource) && statSync(resolvedSource).isFile()) {
        rawBytes = readFileSync(resolvedSource);
      } else {
        placeholders.push({
          entityType: item.entityType,
          entityId: item.entityId,
          alt: item.alt,
          reason: "source_file_missing",
          sourcePath: item.sourcePath,
        });
        continue;
      }
    } else {
      placeholders.push({
        entityType: item.entityType,
        entityId: item.entityId,
        alt: item.alt,
        reason: "no_source_provided",
        sourcePath: null,
      });
      continue;
    }

    const hash = sha256Hex(rawBytes);
    const shortHash = hash.slice(0, 12);
    const format: OutputImageFormat = item.format ?? "webp";
    const fileName = `${sanitizeSlug(item.entityId)}-${shortHash}.${format}`;
    const destPath = join(outDir, fileName);
    const publicPath = `${publicBasePath}/${fileName}`;

    const stats = await sharp(rawBytes).stats();
    const isOpaque = stats.isOpaque;
    let backgroundHex: string | null = null;
    if (isOpaque) {
      const meta = await sharp(rawBytes).metadata();
      const left = Math.min(2, Math.max(0, meta.width - 1));
      const top = Math.min(2, Math.max(0, meta.height - 1));
      const pixel = await sharp(rawBytes).removeAlpha().extract({ left, top, width: 1, height: 1 }).raw().toBuffer();
      backgroundHex = rgbToHex(pixel);
    }

    if (!overwrite && existsSync(destPath)) {
      const existingBytesBuf = readFileSync(destPath);
      const existingMeta = await sharp(existingBytesBuf).metadata();
      reusedCount += 1;
      assets.push({
        entityType: item.entityType,
        entityId: item.entityId,
        sha256: hash,
        fileName,
        publicPath,
        format,
        width: existingMeta.width,
        height: existingMeta.height,
        bytes: existingBytesBuf.byteLength,
        opaque: isOpaque,
        backgroundHex,
        alt: item.alt,
        status: "reused",
      });
      continue;
    }

    let sourceForResize = rawBytes;
    if (!isOpaque) {
      try {
        sourceForResize = await sharp(rawBytes).trim().toBuffer();
      } catch {
        sourceForResize = rawBytes;
      }
    }

    const prepared = sharp(sourceForResize).resize(maxDimension, maxDimension, {
      fit: "inside",
      withoutEnlargement: true,
    });

    const info =
      format === "png"
        ? await prepared.png({ compressionLevel: 9, palette: true }).toFile(destPath)
        : await prepared.webp({ quality: webpQuality }).toFile(destPath);

    processedCount += 1;
    assets.push({
      entityType: item.entityType,
      entityId: item.entityId,
      sha256: hash,
      fileName,
      publicPath,
      format,
      width: info.width,
      height: info.height,
      bytes: info.size,
      opaque: isOpaque,
      backgroundHex,
      alt: item.alt,
      status: "processed",
    });
  }

  const manifest: ImagePipelineManifest = {
    schema_version: 1,
    generated_at: generatedAt,
    assets,
    placeholders,
  };

  const manifestPath = join(outDir, "manifest.json");
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  return {
    manifest,
    manifestPath,
    processedCount,
    reusedCount,
    placeholderCount: placeholders.length,
  };
}
