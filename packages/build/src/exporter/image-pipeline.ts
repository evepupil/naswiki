import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

export type OutputImageFormat = "webp" | "png";

export interface ImagePipelineItem {
  readonly entityType: "brand" | "nas_model" | "ref_hdd" | "ref_ram" | "ref_ups";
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

/**
 * Compresses local image assets to WebP or PNG using SHA-256 content-addressed filenames.
 * Missing original files are safely skipped and recorded in the placeholder manifest so builds stay deterministic.
 */
export async function runImagePipeline(options: ImagePipelineOptions): Promise<ImagePipelineResult> {
  const outDir = resolve(options.outDir);
  const publicBasePath = (options.publicBasePath ?? "/images/catalog").replace(/\/+$/, "");
  const maxDimension = options.maxDimension ?? 960;
  const webpQuality = options.webpQuality ?? 82;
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

    const prepared = sharp(rawBytes).resize(maxDimension, maxDimension, {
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
