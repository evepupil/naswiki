import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export interface SectionHeadingProps {
  readonly title: string;
  readonly href?: string | null;
  readonly id?: string;
  readonly className?: string;
}

/**
 * Restrained wiki-tpl section heading: 20-22px 600 weight, clickable with subtle chevron shift when linked.
 */
export function SectionHeading({ title, href, id, className }: SectionHeadingProps) {
  return (
    <h2 id={id} className={cn("text-xl font-semibold tracking-[-0.01em] text-foreground md:text-[22px]", className)}>
      {href ? (
        <Link href={href} className="group inline-flex items-center gap-1 rounded-md">
          {title}
          <ChevronRight
            className="size-5 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </Link>
      ) : (
        title
      )}
    </h2>
  );
}
