import type { Brand, Locale, NasModel } from "@homenas/catalog";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref } from "@/lib/i18n";
import { getBrandIcon, getNasImage, type SiteBrandMarkMeta } from "@/lib/media";
import { BrandAvatar } from "./BrandAvatar";
import { ImageStrip, type ImageStripItem } from "./ImageStrip";

export interface BrandShowcaseCardProps {
  readonly brand: Brand;
  readonly locale: Locale;
  readonly products: readonly NasModel[];
  /** Optional pre-resolved square icon mark; falls back to media-manifest lookup. */
  readonly icon?: SiteBrandMarkMeta | null | undefined;
  /** Optional subtitle override (defaults to "{count} models · {host}"). */
  readonly subtitle?: string | undefined;
  readonly headingLevel?: "h2" | "h3" | undefined;
  readonly className?: string | undefined;
}

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Brand showcase card aligned with wiki-tpl:
 * 9:4 product triptych strip + circular BrandAvatar + brand name + single-line model count and official host.
 */
export function BrandShowcaseCard({
  brand,
  locale,
  products,
  icon,
  subtitle,
  headingLevel = "h2",
  className,
}: BrandShowcaseCardProps) {
  const t = createTranslator(locale);
  const Heading = headingLevel;
  const resolvedIcon = icon !== undefined ? icon : getBrandIcon(brand.id);

  // Prefer models that have real photography for the 3-up preview strip
  const orderedForStrip = products
    .slice()
    .sort((a, b) => {
      const aHasImg = getNasImage(a.id) !== null ? 0 : 1;
      const bHasImg = getNasImage(b.id) !== null ? 0 : 1;
      if (aHasImg !== bHasImg) {
        return aHasImg - bHasImg;
      }
      return b.release_year - a.release_year;
    })
    .slice(0, 3);

  const stripItems: readonly ImageStripItem[] = orderedForStrip.map((nas) => ({
    id: nas.id,
    image: getNasImage(nas.id),
    label: nas.model_name,
  }));

  const defaultSubtitle = `${t("brands.modelCount", { count: products.length })} · ${extractHost(brand.official_url)}`;

  return (
    <article className={cn("group relative", className)}>
      <ImageStrip items={stripItems} sizes="(min-width: 1280px) 100px, (min-width: 640px) 15vw, 30vw" />
      <div className="mt-3 flex items-center gap-3">
        <BrandAvatar name={brand.name} icon={resolvedIcon} className="size-8 text-xs" />
        <div className="min-w-0">
          <Heading className="text-[15px] leading-5 font-medium text-foreground">
            <Link
              href={localeHref(locale, `/brands/${brand.id}/`)}
              className="after:absolute after:inset-0 after:rounded-xl"
            >
              {brand.name}
            </Link>
          </Heading>
          <p className="truncate text-sm text-muted-foreground">{subtitle ?? defaultSubtitle}</p>
        </div>
      </div>
    </article>
  );
}
