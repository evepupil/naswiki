"use client";

import type { Brand, CpuProfile, CurrencyCode, Locale, NasModel } from "@homenas/catalog";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getBrandById, getCpuProfileById } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { localeHref } from "@/lib/i18n";
import { getNasImage, type SiteImageMeta } from "@/lib/media";
import { usePreferences } from "@/lib/preferences-context";
import { formatBaysBadge, formatCatalogPrice } from "./format-helpers";
import { ProductTile } from "./ProductTile";

export interface NasProductCardProps {
  readonly nas: NasModel;
  readonly locale: Locale;
  /** Optional pre-resolved brand; falls back to catalog lookup if omitted. */
  readonly brand?: Brand | null | undefined;
  /** Optional pre-resolved CPU profile; falls back to catalog lookup if omitted. */
  readonly cpu?: CpuProfile | null | undefined;
  /** Optional pre-resolved product photo; falls back to media-manifest lookup if undefined. */
  readonly image?: SiteImageMeta | null | undefined;
  /** Optional top-left white pill badge (e.g. "4K QuickSync", "All-Flash"). */
  readonly badge?: string | null | undefined;
  /** Optional custom top-right action slot. */
  readonly action?: ReactNode | undefined;
  /** Built-in compare button state (used when `onToggleCompare` is provided and `action` is omitted). */
  readonly isCompared?: boolean | undefined;
  readonly compareDisabled?: boolean | undefined;
  readonly onToggleCompare?: ((nasId: string) => void) | undefined;
  readonly compareAriaLabel?: string | undefined;
  /** Optional currency override; defaults to active user preference currency. */
  readonly currency?: CurrencyCode | undefined;
  /** Optional destination href; defaults to localized `/nas/${nas.id}/`. */
  readonly href?: string | undefined;
  /** Prioritize image loading for above-the-fold cards. */
  readonly priority?: boolean | undefined;
  readonly className?: string | undefined;
}

/**
 * Square NAS product card strictly aligned with wiki-tpl / grinderwiki:
 * - Square photo tile (`aspect-square rounded-xl`) with optional top-left white pill badge & top-right `+` compare toggle.
 * - Restrained 3-line typography below:
 *   1. Model name left + bay/LAN readout right
 *   2. Brand · CPU in muted gray
 *   3. RAM ceiling · regional MSRP
 */
export function NasProductCard({
  nas,
  locale,
  brand,
  cpu,
  image,
  badge,
  action,
  isCompared = false,
  compareDisabled = false,
  onToggleCompare,
  compareAriaLabel,
  currency: currencyOverride,
  href,
  priority = false,
  className,
}: NasProductCardProps) {
  const { currency: prefCurrency } = usePreferences();
  const activeCurrency = currencyOverride ?? prefCurrency;

  const resolvedBrand = brand !== undefined ? brand : (getBrandById(nas.brand_id) ?? null);
  const resolvedCpu = cpu !== undefined ? cpu : (getCpuProfileById(nas.cpu_id) ?? null);
  const resolvedImage = image !== undefined ? image : getNasImage(nas.id);

  const targetHref = href ?? localeHref(locale, `/nas/${nas.id}/`);
  const baysLabel = formatBaysBadge(nas, locale);
  const lanLabel = `${String(nas.max_native_lan_gbps)}GbE`;
  const headlineMeta = `${baysLabel} · ${lanLabel}`;

  const brandName = resolvedBrand?.name ?? nas.brand_id;
  const cpuName = resolvedCpu?.name ?? nas.os_name;
  const maxRamGb = nas.ram_community_max_gb ?? nas.ram_official_max_gb;
  const formattedPrice = formatCatalogPrice(nas, activeCurrency, locale);

  const compareButton =
    action !== undefined ? (
      action
    ) : onToggleCompare !== undefined ? (
      <button
        type="button"
        disabled={!isCompared && compareDisabled}
        aria-pressed={isCompared}
        aria-label={
          compareAriaLabel ?? (isCompared ? `Remove ${nas.full_name} from compare` : `Compare ${nas.full_name}`)
        }
        onClick={() => onToggleCompare(nas.id)}
        className={cn(
          "grid size-8 place-items-center rounded-full shadow-[0_1px_4px_rgb(0_0_0/0.18)] transition duration-150",
          isCompared
            ? "bg-foreground text-background"
            : "bg-card text-card-foreground hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100",
        )}
      >
        {isCompared ? (
          <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
        )}
      </button>
    ) : null;

  return (
    <article className={cn("group relative", className)}>
      <div className="relative">
        <ProductTile
          image={resolvedImage}
          sizes="(min-width: 1280px) 216px, (min-width: 1024px) 23vw, (min-width: 640px) 31vw, 46vw"
          priority={priority}
          alt={nas.full_name}
          fallbackLabel={nas.model_name}
          fallbackKind="nas"
          className="aspect-square rounded-xl"
          imageClassName="transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
        />
        {badge ? (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-card-foreground shadow-[0_1px_4px_rgb(0_0_0/0.18)]">
            {badge}
          </span>
        ) : null}
        {compareButton ? <div className="absolute top-3 right-3 z-10">{compareButton}</div> : null}
      </div>

      <div className="mt-3 text-[15px] leading-5">
        {/* Line 1: Model left + Bays/LAN right */}
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="min-w-0 truncate font-medium text-foreground">
            <Link
              href={targetHref}
              aria-label={nas.full_name}
              className="after:absolute after:inset-0 after:rounded-xl"
            >
              {nas.model_name}
            </Link>
          </h3>
          <span className="shrink-0 text-[13px] font-medium text-foreground tabular-nums">{headlineMeta}</span>
        </div>

        {/* Line 2: Brand · CPU */}
        <p className="truncate text-sm text-muted-foreground">
          {brandName} · {cpuName}
        </p>

        {/* Line 3: RAM ceiling · MSRP */}
        <p className="mt-1 truncate text-sm tabular-nums">
          <span className="text-muted-foreground">{`Up to ${String(maxRamGb)} GB RAM`}</span>
          {formattedPrice !== null ? (
            <>
              <span className="text-muted-foreground">{" · "}</span>
              <span className="font-semibold text-foreground">{formattedPrice}</span>
            </>
          ) : null}
        </p>
      </div>
    </article>
  );
}
