import Image from "next/image";
import { cn } from "@/lib/cn";
import type { SiteBrandMarkMeta } from "@/lib/media";

/**
 * Brand initials for circular fallback avatars (brands starting with a digit keep first 2 characters).
 */
export function brandInitials(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return "?";
  }
  return /^\d/.test(trimmed) ? trimmed.slice(0, 2).toUpperCase() : trimmed.slice(0, 1).toUpperCase();
}

export interface BrandAvatarProps {
  readonly name: string;
  readonly icon?: SiteBrandMarkMeta | null;
  readonly className?: string;
}

/**
 * Circular brand avatar aligned with wiki-tpl:
 * - Light/white icons render on `bg-tile-inverse` (`#222222`).
 * - Dark icons render on `bg-tile` with `dark:mix-blend-multiply` so white-backed marks blend cleanly in dark mode.
 * - Falls back to a high-contrast circular monogram when no square icon is present.
 */
export function BrandAvatar({ name, icon, className }: BrandAvatarProps) {
  if (icon != null) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "relative block size-10 shrink-0 overflow-hidden rounded-full ring-1 ring-border",
          icon.tone === "light" ? "bg-tile-inverse" : "bg-tile",
          className,
        )}
      >
        <Image
          src={icon.src}
          alt=""
          width={icon.width}
          height={icon.height}
          className={cn("size-full object-cover", icon.tone === "dark" && "dark:mix-blend-multiply")}
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-sm font-semibold text-background",
        className,
      )}
    >
      {brandInitials(name)}
    </span>
  );
}
