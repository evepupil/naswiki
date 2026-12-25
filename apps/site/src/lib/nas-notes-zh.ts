import type { Locale, NasModel } from "@homenas/catalog";
import nasNotesZhRaw from "@/data/nas-notes-zh.json";

export interface LocalizedNasNotesEntry {
  readonly notes?: string;
  readonly pcie_expansion_notes?: string;
  readonly drive_lock_notes?: string;
}

const nasNotesZh = nasNotesZhRaw as unknown as Readonly<Record<string, LocalizedNasNotesEntry | undefined>>;

export function getLocalizedNasNote(nas: Pick<NasModel, "id" | "notes">, locale: Locale): string | null {
  if (locale === "zh") {
    const localized = nasNotesZh[nas.id]?.notes;
    if (localized !== undefined && localized.trim().length > 0) {
      return localized;
    }
  }
  return nas.notes;
}

export function getLocalizedPcieExpansionNote(
  nas: Pick<NasModel, "id" | "pcie_expansion_notes">,
  locale: Locale,
): string | null {
  if (locale === "zh") {
    const localized = nasNotesZh[nas.id]?.pcie_expansion_notes;
    if (localized !== undefined && localized.trim().length > 0) {
      return localized;
    }
  }
  return nas.pcie_expansion_notes;
}
