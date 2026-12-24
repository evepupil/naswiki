import { cn } from "@/lib/cn";
import type { SiteImageMeta } from "@/lib/media";
import { ProductTile } from "./ProductTile";

export interface ImageStripItem {
  readonly id: string;
  readonly image: SiteImageMeta | null | undefined;
  readonly label?: string | undefined;
}

export interface ImageStripProps {
  readonly items: readonly ImageStripItem[];
  readonly sizes: string;
  readonly fallbackKind?: "nas" | "hdd" | "ram" | undefined;
  readonly className?: string | undefined;
}

/**
 * 9:4 triptych image strip aligned with wiki-tpl (3 tiles side-by-side, 2px gap, 12px radius).
 * Automatically splits width evenly when fewer than 3 items exist while maintaining uniform card height.
 */
export function ImageStrip({ items, sizes, fallbackKind = "nas", className }: ImageStripProps) {
  const shown: readonly ImageStripItem[] = items.length > 0 ? items.slice(0, 3) : [{ id: "empty", image: null }];

  return (
    <div
      className={cn("grid aspect-[9/4] overflow-hidden rounded-xl", className)}
      style={{ gridTemplateColumns: `repeat(${String(Math.max(1, shown.length))}, minmax(0, 1fr))`, gap: "2px" }}
    >
      {shown.map((item) => (
        <ProductTile
          key={item.id}
          image={item.image}
          alt=""
          sizes={sizes}
          fit={shown.length === 1 ? "contain" : "card"}
          fallbackLabel={shown.length === 1 ? item.label : undefined}
          fallbackKind={fallbackKind}
          className="h-full"
          imageClassName="transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
        />
      ))}
    </div>
  );
}
