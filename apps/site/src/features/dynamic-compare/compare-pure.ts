import type { CpuProfile, Locale } from "@homenas/catalog";
import { getHardwareTranscodeEngine, type HardwareTranscodeEngine } from "@homenas/nas-core";

const NO_HW_TRANSCODE_LABELS: Readonly<Record<Locale, string>> = {
  en: "No HW transcode",
  de: "Kein HW-Transcoding",
  ja: "HW変換なし",
  fr: "Sans transcodage HW",
  es: "Sin transcod. HW",
  zh: "无硬解",
};

/**
 * Strips any internal parenthetical channel notes (e.g. network labels in parentheses)
 * from user-facing retailer names as a safety guard on top of clean data.
 */
export function cleanRetailerDisplayName(rawName: string): string {
  return rawName
    .replace(/\s*\([^)]*(?:\/|affiliate|network|partner|direct|awin|impact|cj|goaff)[^)]*\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Produces a concise store button label after stripping any affiliate network notes.
 */
export function shortenRetailerDisplayName(rawName: string): string {
  return cleanRetailerDisplayName(rawName)
    .replace(/\s+NAS\s+Official\s+Store$/i, " Store")
    .replace(/\s+Official\s+Store$/i, " Store")
    .replace(/\s+Direct\s+Store$/i, " Store");
}

/**
 * Formats a CPU's hardware video transcode badge using its true architecture engine
 * (Intel QuickSync, AMD VCN, Rockchip RKMPP, or none) so non-Intel chips are never mislabeled.
 */
export function formatTranscodeEngineBadge(
  cpu: Pick<CpuProfile, "has_igpu" | "vendor" | "igpu_name" | "name" | "est_4k_streams">,
  locale: Locale,
  noHwLabel?: string,
): { readonly engine: HardwareTranscodeEngine; readonly label: string } {
  const engine = getHardwareTranscodeEngine(cpu);
  if (engine === "none") {
    return { engine, label: noHwLabel ?? NO_HW_TRANSCODE_LABELS[locale] };
  }

  const streams = Math.max(0, Math.floor(cpu.est_4k_streams));
  const prefix = streams > 0 ? `~${String(streams)}× ` : "";

  switch (engine) {
    case "quicksync":
      return {
        engine,
        label: streams > 0 ? `${prefix}4K QuickSync` : "QuickSync (1080p)",
      };
    case "vcn":
      return {
        engine,
        label: streams > 0 ? `${prefix}4K VCN` : "AMD VCN",
      };
    case "rkmpp":
      return {
        engine,
        label: streams > 0 ? `${prefix}4K RKMPP` : "Rockchip RKMPP",
      };
    case "other_igpu":
      return {
        engine,
        label: streams > 0 ? `${prefix}4K iGPU` : "iGPU",
      };
  }
}
