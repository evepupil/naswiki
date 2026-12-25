"use client";

import type { Locale, NasModel } from "@homenas/catalog";
import { X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { NasProductCard } from "@/components/catalog/NasProductCard";
import { ProductCarousel } from "@/components/catalog/ProductCarousel";
import { ProductTile } from "@/components/catalog/ProductTile";
import { getCpuProfileById, getNasModelById } from "@/lib/catalog-data";
import { createTranslator, localeHref } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";

export interface HomeCarouselGroup {
  readonly id: string;
  readonly title: string;
  readonly seeAllHref: string;
  readonly items: readonly NasModel[];
  readonly badgeMode: "lan10g" | "av1" | "allFlash";
}

export interface HomeCarouselsProps {
  readonly locale: Locale;
  readonly groups: readonly HomeCarouselGroup[];
}

const MAX_COMPARE = 4;

function resolveCardBadge(nas: NasModel, mode: HomeCarouselGroup["badgeMode"]): string | null {
  if (mode === "allFlash" && (nas.form_factor === "all_flash" || nas.bays_35_sata === 0)) {
    return "All-Flash";
  }
  if (mode === "av1") {
    const cpu = getCpuProfileById(nas.cpu_id);
    if (cpu?.codec_av1_decode) {
      return "AV1";
    }
  }
  if (mode === "lan10g" && nas.max_native_lan_gbps >= 10) {
    return "10GbE";
  }
  return null;
}

export function HomeCarousels({ locale, groups }: HomeCarouselsProps) {
  const t = createTranslator(locale);
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);

  function toggleCompare(nasId: string): void {
    setSelectedIds((prev) => {
      if (prev.includes(nasId)) {
        return prev.filter((id) => id !== nasId);
      }
      if (prev.length >= MAX_COMPARE) {
        return prev;
      }
      return [...prev, nasId];
    });
  }

  const selectedModels = selectedIds.map((id) => getNasModelById(id)).filter((m): m is NasModel => m !== undefined);

  const compareHref = localeHref(locale, `/compare/?models=${encodeURIComponent(selectedIds.join(","))}`);

  return (
    <>
      <div className="flex flex-col gap-10">
        {groups.map((group, groupIndex) => (
          <ProductCarousel
            key={group.id}
            title={group.title}
            seeAllHref={group.seeAllHref}
            items={group.items}
            getKey={(nas) => nas.id}
            renderItem={(nas, itemIndex) => (
              <NasProductCard
                nas={nas}
                locale={locale}
                badge={resolveCardBadge(nas, group.badgeMode)}
                priority={groupIndex === 0 && itemIndex < 5}
                isCompared={selectedIds.includes(nas.id)}
                compareDisabled={selectedIds.length >= MAX_COMPARE}
                onToggleCompare={toggleCompare}
              />
            )}
          />
        ))}
      </div>

      {/* Floating Compare Pill Bar (aligned with wiki-tpl CompareBar) */}
      {selectedModels.length > 0 ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 md:bottom-6">
          <div
            role="region"
            aria-label={t("nav.compare")}
            className="pointer-events-auto flex items-center gap-3 rounded-full border border-border bg-card p-2 shadow-[var(--shadow-float)]"
          >
            <ul className="flex -space-x-2">
              {selectedModels.map((nas) => (
                <li key={nas.id}>
                  <button
                    type="button"
                    onClick={() => toggleCompare(nas.id)}
                    aria-label={`${t("compare.removeModel")} ${nas.full_name}`}
                    className="group/thumb relative grid size-10 place-items-center overflow-hidden rounded-full border-2 border-card bg-tile"
                  >
                    <ProductTile
                      image={getNasImage(nas.id)}
                      fit="contain"
                      alt=""
                      sizes="40px"
                      fallbackKind="nas"
                      className="size-full"
                    />
                    <span className="absolute inset-0 hidden place-items-center bg-foreground/75 text-background group-hover/thumb:grid">
                      <X className="size-4" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <span className="hidden text-sm font-medium text-foreground tabular-nums sm:inline">
              {selectedModels.length}/{MAX_COMPARE}
            </span>

            {selectedModels.length >= 2 ? (
              <Link
                href={compareHref}
                className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                {t("nav.compare")}
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="inline-flex h-10 items-center rounded-full bg-muted px-5 text-sm font-semibold text-muted-foreground"
              >
                {t("nav.compare")}
              </span>
            )}

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              aria-label={t("compare.clearAll")}
              className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
