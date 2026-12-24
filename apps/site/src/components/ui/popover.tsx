"use client";

import type { ConfidenceTier } from "@homenas/catalog";
import { ExternalLink, Info } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Badge, ConfidenceBadge } from "./badge";

export interface PopoverProps {
  readonly trigger: ReactNode;
  readonly triggerAriaLabel?: string;
  readonly triggerClassName?: string;
  readonly contentClassName?: string;
  readonly align?: "start" | "end";
  readonly children: ReactNode;
}

export function Popover({
  trigger,
  triggerAriaLabel,
  triggerClassName,
  contentClassName,
  align = "end",
  children,
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const contentId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent): void => {
      if (containerRef.current !== null && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} data-slot="popover" className="relative inline-flex items-center">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        aria-label={triggerAriaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex items-center justify-center transition-colors duration-150",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          triggerClassName,
        )}
      >
        {trigger}
      </button>

      {open && (
        <div
          id={contentId}
          role="dialog"
          data-slot="popover-content"
          className={cn(
            "absolute top-full z-50 mt-2 w-[280px] max-w-[calc(100vw-2rem)] rounded-[var(--radius-panel)] border border-border bg-popover p-3.5 text-left text-xs text-popover-foreground shadow-[var(--shadow-float)]",
            align === "end" ? "right-0" : "left-0",
            contentClassName,
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export interface SourceCitationPopoverProps {
  readonly sourceUrl: string;
  readonly verifiedDate: string;
  readonly confidence: ConfidenceTier;
  readonly confidenceLabel?: string;
  readonly policyVersion?: string | null;
  readonly note?: string | null;
  readonly titleLabel?: string;
  readonly verifiedLabel?: string;
  readonly openSourceLabel?: string;
  readonly align?: "start" | "end";
}

function displayHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Clickable source superscript badge opening a 280px citation popover
 * with verification date, confidence tier, optional policy version, and source URL.
 */
export function SourceCitationPopover({
  sourceUrl,
  verifiedDate,
  confidence,
  confidenceLabel,
  policyVersion,
  note,
  titleLabel = "Source & Verification",
  verifiedLabel,
  openSourceLabel = "Open source link",
  align = "end",
}: SourceCitationPopoverProps) {
  return (
    <Popover
      align={align}
      triggerAriaLabel={titleLabel}
      triggerClassName="h-4 w-4 rounded-full bg-conf-bg text-conf-fg hover:bg-primary hover:text-primary-foreground"
      trigger={<Info className="h-3 w-3" aria-hidden="true" />}
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">{titleLabel}</span>
          <ConfidenceBadge tier={confidence} {...(confidenceLabel !== undefined ? { label: confidenceLabel } : {})} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="spec-mono">{verifiedLabel ?? `Verified ${verifiedDate}`}</span>
          {policyVersion !== undefined && policyVersion !== null && policyVersion.trim().length > 0 && (
            <Badge variant="caution" className="text-[11px] leading-[14px]">
              {policyVersion}
            </Badge>
          )}
        </div>

        {note !== undefined && note !== null && note.trim().length > 0 && (
          <p className="break-long-word text-xs leading-4 text-muted-foreground">{note}</p>
        )}

        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline"
        >
          <span className="truncate">
            {openSourceLabel} ({displayHostname(sourceUrl)})
          </span>
          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </Popover>
  );
}
