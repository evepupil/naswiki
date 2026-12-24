import Image from "next/image";
import { cn } from "@/lib/cn";
import type { SiteBrandMarkMeta } from "@/lib/media";

export interface BrandLogoProps {
  readonly logo: SiteBrandMarkMeta;
  readonly name: string;
  readonly alt?: string;
  readonly className?: string;
}

/**
 * Horizontal brand wordmark badge aligned with wiki-tpl:
 * - Light/white logos automatically sit on `bg-tile-inverse` (`#222222`).
 * - Dark logos sit on `bg-tile` with `dark:mix-blend-multiply`.
 */
export function BrandLogo({ logo, name, alt, className }: BrandLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex h-16 max-w-60 shrink-0 items-center rounded-xl px-4 ring-1 ring-border",
        logo.tone === "light" ? "bg-tile-inverse" : "bg-tile",
        className,
      )}
    >
      <Image
        src={logo.src}
        alt={alt ?? `${name} logo`}
        width={logo.width}
        height={logo.height}
        className={cn("max-h-9 w-auto max-w-full object-contain", logo.tone === "dark" && "dark:mix-blend-multiply")}
      />
    </span>
  );
}
