"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface ProductCarouselProps<T> {
  readonly title: string;
  readonly items: readonly T[];
  readonly getKey: (item: T, index: number) => string;
  readonly renderItem: (item: T, index: number) => ReactNode;
  /** Optional link destination when clicking the section title. */
  readonly seeAllHref?: string | undefined;
  /** Optional button callback when clicking the section title (used if `seeAllHref` is not set). */
  readonly onSeeAll?: (() => void) | undefined;
  readonly previousLabel?: string | undefined;
  readonly nextLabel?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * Horizontal 5-column product carousel aligned with wiki-tpl:
 * - Clickable heading + `>` chevron on the left; circular `<` `>` paging controls on the right.
 * - Desktop (`xl`) shows exactly 5 cards per row (`xl:w-[calc((100%-4*1.25rem)/5)]`).
 */
export function ProductCarousel<T>({
  title,
  items,
  getKey,
  renderItem,
  seeAllHref,
  onSeeAll,
  previousLabel,
  nextLabel,
  className,
}: ProductCarouselProps<T>) {
  const headingId = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ atStart: true, atEnd: false });

  useEffect(() => {
    const track = trackRef.current;
    if (track === null) {
      return;
    }
    const update = (): void => {
      setEdges({
        atStart: track.scrollLeft <= 4,
        atEnd: track.scrollLeft + track.clientWidth >= track.scrollWidth - 4,
      });
    };
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, [items.length]);

  function page(direction: 1 | -1): void {
    const track = trackRef.current;
    if (track === null) {
      return;
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({
      left: direction * track.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  return (
    <section aria-labelledby={headingId} className={cn("w-full", className)}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id={headingId} className="text-xl font-semibold tracking-[-0.01em] text-foreground md:text-[22px]">
          {seeAllHref ? (
            <Link href={seeAllHref} className="group inline-flex items-center gap-1 rounded-md">
              {title}
              <ChevronRight
                className="size-5 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </Link>
          ) : onSeeAll ? (
            <button type="button" onClick={onSeeAll} className="group inline-flex items-center gap-1 rounded-md">
              {title}
              <ChevronRight
                className="size-5 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </button>
          ) : (
            title
          )}
        </h2>
        <div className="hidden items-center gap-2 md:flex">
          <PageButton label={previousLabel ?? `Previous ${title}`} disabled={edges.atStart} onClick={() => page(-1)}>
            <ChevronLeft className="size-4" strokeWidth={2.5} aria-hidden="true" />
          </PageButton>
          <PageButton label={nextLabel ?? `Next ${title}`} disabled={edges.atEnd} onClick={() => page(1)}>
            <ChevronRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
          </PageButton>
        </div>
      </div>

      <div
        ref={trackRef}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-1 md:mx-0 md:scroll-px-0 md:gap-5 md:px-0"
      >
        {items.map((item, index) => (
          <div
            key={getKey(item, index)}
            className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc((100%-3*1.25rem)/4)] xl:w-[calc((100%-4*1.25rem)/5)]"
          >
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    </section>
  );
}

function PageButton({
  label,
  disabled,
  onClick,
  children,
}: {
  readonly label: string;
  readonly disabled: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-full border border-input bg-card text-foreground transition-shadow hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
    >
      {children}
    </button>
  );
}
