"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { SectionHeading } from "./SectionHeading";

export interface DirectoryModelLink {
  readonly id: string;
  readonly name: string;
  readonly meta: string;
  readonly href: string;
}

export interface DirectoryTabGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly DirectoryModelLink[];
}

export interface AllModelsDirectoryProps {
  readonly title: string;
  readonly groups: readonly DirectoryTabGroup[];
  readonly showMoreLabel?: string;
  readonly className?: string;
}

// Collapsed item thresholds matching wiki-tpl (last grid cell reserved for "Show more"):
// 2 cols x 4 rows -> 7, 3 cols x 3 rows -> 8, 4 cols x 3 rows -> 11, 6 cols x 3 rows -> 17.
const SHOWN = { base: 7, sm: 8, md: 11, lg: 17 } as const;

const LIST_CLASS = cn(
  "group grid grid-cols-2 gap-x-2 gap-y-6 pt-8 text-sm leading-[18px] sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6",
  "[&>li]:min-w-0 [&_a]:block [&_a]:rounded-sm [&_span]:block [&_span]:truncate",
  "[&_a>span:first-child]:font-medium [&_a>span:first-child]:text-foreground [&_a>span:last-child]:text-muted-foreground",
  "[&_a:hover>span:first-child]:underline [&_a:hover>span:first-child]:underline-offset-2",
  "data-[state=closed]:max-sm:[&>li:nth-child(n+8):not(:last-child)]:hidden",
  "data-[state=closed]:sm:max-md:[&>li:nth-child(n+9):not(:last-child)]:hidden",
  "data-[state=closed]:md:max-lg:[&>li:nth-child(n+12):not(:last-child)]:hidden",
  "data-[state=closed]:lg:[&>li:nth-child(n+18):not(:last-child)]:hidden",
);

function moreButtonVisibility(count: number): string | null {
  if (count <= SHOWN.base) return null;
  if (count <= SHOWN.sm) return "sm:hidden";
  if (count <= SHOWN.md) return "md:hidden";
  if (count <= SHOWN.lg) return "lg:hidden";
  return "";
}

/**
 * Full-model SEO index directory aligned with wiki-tpl (`ProductDirectory` + `DirectoryTabs`):
 * - Horizontal underlined tab bar + 6-column link grid
 * - Collapses to 17 items on desktop with a final-cell "Show more" trigger
 * - Keeps inactive tab panels in the DOM (`hidden`) so search engines index every model link
 */
export function AllModelsDirectory({ title, groups, showMoreLabel = "Show more", className }: AllModelsDirectoryProps) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);

  if (groups.length === 0) {
    return null;
  }

  const safeActive = Math.min(active, groups.length - 1);
  const tabbed = groups.length > 1;

  const select = (index: number): void => {
    setActive(index);
    setExpanded(false);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
      return;
    }
    event.preventDefault();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + groups.length) % groups.length;
    select(next);
    document.getElementById(`${baseId}-tab-${String(next)}`)?.focus();
  };

  return (
    <section aria-labelledby={headingId} className={cn("w-full", className)}>
      <SectionHeading id={headingId} title={title} className="mb-2" />

      {tabbed ? (
        <div
          role="tablist"
          className="no-scrollbar -mx-5 flex gap-8 overflow-x-auto border-b border-border px-5 md:mx-0 md:px-0"
        >
          {groups.map((group, index) => (
            <button
              key={group.id}
              id={`${baseId}-tab-${String(index)}`}
              type="button"
              role="tab"
              aria-selected={index === safeActive}
              aria-controls={`${baseId}-panel-${String(index)}`}
              tabIndex={index === safeActive ? 0 : -1}
              onClick={() => select(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={cn(
                "relative shrink-0 py-[11px] text-sm leading-[18px] font-medium whitespace-nowrap transition-colors duration-200",
                index === safeActive
                  ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {group.label}
            </button>
          ))}
        </div>
      ) : null}

      {groups.map((group, index) => {
        const moreClass = moreButtonVisibility(group.items.length);
        return (
          <ul
            key={group.id}
            id={`${baseId}-panel-${String(index)}`}
            role={tabbed ? "tabpanel" : undefined}
            aria-labelledby={tabbed ? `${baseId}-tab-${String(index)}` : undefined}
            hidden={index !== safeActive}
            data-state={expanded ? "open" : "closed"}
            className={LIST_CLASS}
          >
            {group.items.map((item) => (
              <li key={item.id}>
                <Link href={item.href}>
                  <span>{item.name}</span>
                  <span>{item.meta}</span>
                </Link>
              </li>
            ))}
            {moreClass !== null && !expanded ? (
              <li className={moreClass}>
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="inline-flex items-center gap-1 rounded-sm text-sm leading-[18px] font-medium text-foreground hover:underline hover:underline-offset-2"
                >
                  <span>{showMoreLabel}</span>
                  <ChevronDown className="size-4" strokeWidth={2.5} aria-hidden="true" />
                </button>
              </li>
            ) : null}
          </ul>
        );
      })}
    </section>
  );
}
