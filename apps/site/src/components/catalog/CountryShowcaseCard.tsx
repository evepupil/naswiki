import Link from "next/link";
import { cn } from "@/lib/cn";
import { ImageStrip, type ImageStripItem } from "./ImageStrip";

export interface CountryShowcaseCardProps {
  readonly countryCode: string;
  readonly countryName: string;
  readonly href: string;
  readonly modelCount: number;
  readonly brandNames: readonly string[];
  readonly showcaseItems: readonly ImageStripItem[];
  /** Optional localized subtitle override (defaults to "{modelCount} models · {brandNames}"). */
  readonly subtitle?: string | undefined;
  readonly headingLevel?: "h2" | "h3" | undefined;
  readonly className?: string | undefined;
}

/**
 * Country showcase card aligned with wiki-tpl:
 * 9:4 multi-brand triptych strip + country name + single-line model count and manufacturer summary.
 */
export function CountryShowcaseCard({
  countryCode,
  countryName,
  href,
  modelCount,
  brandNames,
  showcaseItems,
  subtitle,
  headingLevel = "h3",
  className,
}: CountryShowcaseCardProps) {
  const Heading = headingLevel;
  const fallbackSubtitle = `${String(modelCount)} ${modelCount === 1 ? "model" : "models"} · ${brandNames.join(", ")}`;

  return (
    <article data-country={countryCode} className={cn("group relative", className)}>
      <ImageStrip items={showcaseItems} sizes="(min-width: 1024px) 120px, 30vw" />
      <Heading className="mt-3 text-[15px] leading-5 font-medium text-foreground">
        <Link href={href} className="after:absolute after:inset-0 after:rounded-xl">
          {countryName}
        </Link>
      </Heading>
      <p className="truncate text-sm text-muted-foreground">{subtitle ?? fallbackSubtitle}</p>
    </article>
  );
}
