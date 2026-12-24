import mediaManifestRaw from "@/data/media-manifest.json";

export interface SiteImageMeta {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly opaque: boolean;
  readonly background: string | null;
  readonly sourceUrl?: string | null;
}

export interface SiteBrandMarkMeta {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly tone: "dark" | "light";
}

export interface SiteBrandMediaEntry {
  readonly logo?: SiteBrandMarkMeta | null;
  readonly icon?: SiteBrandMarkMeta | null;
}

export interface SiteMediaManifest {
  readonly schema_version: number;
  readonly generated_at: string;
  readonly nas: Readonly<Record<string, SiteImageMeta>>;
  readonly hdds: Readonly<Record<string, SiteImageMeta>>;
  readonly brands: Readonly<Record<string, SiteBrandMediaEntry>>;
}

export const mediaManifest: SiteMediaManifest = mediaManifestRaw as unknown as SiteMediaManifest;

/**
 * Looks up exported real product photography metadata for a NAS chassis by its slug/id.
 */
export function getNasImage(id: string): SiteImageMeta | null {
  return mediaManifest.nas[id] ?? null;
}

/**
 * Looks up exported real product photography metadata for a reference HDD by its slug/id.
 */
export function getHddImage(id: string): SiteImageMeta | null {
  return mediaManifest.hdds[id] ?? null;
}

/**
 * Looks up the exported horizontal brand logo mark for a manufacturer.
 */
export function getBrandLogo(brandId: string): SiteBrandMarkMeta | null {
  return mediaManifest.brands[brandId]?.logo ?? null;
}

/**
 * Looks up the exported square brand icon mark for a manufacturer.
 */
export function getBrandIcon(brandId: string): SiteBrandMarkMeta | null {
  return mediaManifest.brands[brandId]?.icon ?? null;
}

/**
 * Returns both logo and icon brand mark metadata for a manufacturer, if present.
 */
export function getBrandMedia(brandId: string): SiteBrandMediaEntry | null {
  return mediaManifest.brands[brandId] ?? null;
}
