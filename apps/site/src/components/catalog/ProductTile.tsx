import { HardDrive, MemoryStick, Server } from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import type { SiteImageMeta } from "@/lib/media";

export interface ProductTileProps {
  readonly image: SiteImageMeta | null | undefined;
  readonly sizes: string;
  readonly priority?: boolean | undefined;
  /** `card`: opaque photos fill square tiles; `contain`: full image centered with padding for hero/thumbnails. */
  readonly fit?: "card" | "contain" | undefined;
  /** Override image alt text; pass empty string for decorative thumbnails. */
  readonly alt?: string | undefined;
  /** Subtle fallback model label shown cleanly when no product photo exists yet. */
  readonly fallbackLabel?: string | undefined;
  /** Icon family for the subtle fallback state. */
  readonly fallbackKind?: "nas" | "hdd" | "ram" | undefined;
  readonly className?: string | undefined;
  readonly imageClassName?: string | undefined;
}

/**
 * Product image tile aligned with wiki-tpl:
 * - Light mode: opaque photos adopt their sampled background color so edges blend seamlessly.
 * - Dark mode: unified `#ECECEC` tile surface with `dark:mix-blend-multiply` to prevent harsh white glare.
 * - Transparent cutouts and `fit="contain"` images keep 8% breathing padding.
 * - Missing images degrade to a quiet centered icon and optional label rather than a wireframe drawing.
 */
export function ProductTile({
  image,
  sizes,
  priority = false,
  fit = "card",
  alt,
  fallbackLabel,
  fallbackKind = "nas",
  className,
  imageClassName,
}: ProductTileProps) {
  const style = image?.background ? ({ "--tile-bg": image.background } as CSSProperties) : undefined;
  const FallbackIcon = fallbackKind === "hdd" ? HardDrive : fallbackKind === "ram" ? MemoryStick : Server;

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[var(--tile-bg,var(--tile))] dark:bg-tile",
        image == null && "flex flex-col items-center justify-center gap-2 p-3 text-center select-none",
        className,
      )}
      style={style}
    >
      {image != null ? (
        <Image
          src={image.src}
          alt={alt ?? image.alt}
          width={image.width}
          height={image.height}
          sizes={sizes}
          priority={priority}
          className={cn(
            "size-full dark:mix-blend-multiply",
            fit === "card" && image.opaque ? "object-cover" : "object-contain p-[8%]",
            imageClassName,
          )}
        />
      ) : (
        <>
          <FallbackIcon
            className="size-7 shrink-0 text-neutral-400 dark:text-neutral-500"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          {fallbackLabel ? (
            <span className="max-w-full truncate px-1 text-xs font-medium text-neutral-500 dark:text-neutral-600">
              {fallbackLabel}
            </span>
          ) : null}
        </>
      )}
    </div>
  );
}
