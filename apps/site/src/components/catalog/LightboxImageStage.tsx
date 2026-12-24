"use client";

import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import type { SiteImageMeta } from "@/lib/media";
import { ProductTile } from "./ProductTile";

export interface LightboxImageStageProps {
  readonly image: SiteImageMeta | null | undefined;
  /** Optional multi-image gallery; falls back to `[image]` when omitted. */
  readonly gallery?: readonly SiteImageMeta[] | undefined;
  readonly name: string;
  readonly fallbackKind?: "nas" | "hdd" | "ram" | undefined;
  readonly viewPhotoLabel?: string | undefined;
  readonly closeLabel?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * Wide centered high-res product stage with bottom-right white outlined "View photo" button
 * that opens a full-screen lightbox (Esc / backdrop / close button dismissible).
 */
export function LightboxImageStage({
  image,
  gallery,
  name,
  fallbackKind = "nas",
  viewPhotoLabel = "View photo",
  closeLabel = "Close",
  className,
}: LightboxImageStageProps) {
  const images = useMemo<readonly SiteImageMeta[]>(() => {
    if (gallery && gallery.length > 0) {
      return gallery;
    }
    return image != null ? [image] : [];
  }, [gallery, image]);

  const count = images.length;
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  const safeIndex = count > 0 ? Math.min(index, count - 1) : 0;
  const current = images[safeIndex] ?? null;

  const step = useCallback(
    (delta: 1 | -1) => {
      if (count < 2) {
        return;
      }
      setIndex((prev) => (prev + delta + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
      } else if (event.key === "ArrowRight") {
        step(1);
      } else if (event.key === "ArrowLeft") {
        step(-1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, step]);

  if (current === null) {
    return (
      <div className={cn("overflow-hidden rounded-xl border border-border", className)}>
        <ProductTile
          image={null}
          sizes="(min-width: 1168px) 1120px, 100vw"
          fit="contain"
          fallbackLabel={name}
          fallbackKind={fallbackKind}
          className="h-[220px] w-full sm:h-[280px]"
        />
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="relative">
        <button
          type="button"
          aria-label={`${viewPhotoLabel}: ${name}`}
          onClick={() => setOpen(true)}
          className="group relative block w-full overflow-hidden rounded-xl border border-border"
        >
          <ProductTile
            image={current}
            alt={current.alt || name}
            fit="contain"
            priority={safeIndex === 0}
            sizes="(min-width: 1168px) 1120px, 100vw"
            className="h-[min(76vw,420px)] w-full"
            imageClassName="p-[6%] transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.02]"
          />
          <span className="absolute right-4 bottom-4 flex items-center gap-2 rounded-lg border border-foreground/80 bg-card px-3 py-1.5 text-sm font-semibold text-card-foreground shadow-sm transition-colors group-hover:bg-secondary">
            <Expand className="size-4" strokeWidth={2.25} aria-hidden="true" />
            <span>{viewPhotoLabel}</span>
          </span>
        </button>

        {count > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => step(-1)}
              className="absolute top-1/2 left-3 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-foreground/10 bg-card text-card-foreground shadow-[0_1px_4px_rgb(0_0_0/0.18)] transition hover:scale-105"
            >
              <ChevronLeft className="size-5" strokeWidth={2.25} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => step(1)}
              className="absolute top-1/2 right-3 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-foreground/10 bg-card text-card-foreground shadow-[0_1px_4px_rgb(0_0_0/0.18)] transition hover:scale-105"
            >
              <ChevronRight className="size-5" strokeWidth={2.25} aria-hidden="true" />
            </button>
            <span className="pointer-events-none absolute bottom-4 left-4 rounded-lg bg-card/90 px-2.5 py-1 text-sm font-semibold text-card-foreground tabular-nums">
              {safeIndex + 1} / {count}
            </span>
          </>
        ) : null}
      </div>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={name}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-6 pt-16 backdrop-blur-xs"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={closeLabel}
            className="absolute top-4 left-4 z-10 flex items-center gap-2 rounded-full border border-input bg-card px-3.5 py-2 text-sm font-semibold text-card-foreground shadow-sm transition-colors hover:bg-muted"
          >
            <X className="size-4" strokeWidth={2.5} aria-hidden="true" />
            <span>{closeLabel}</span>
          </button>

          {count > 1 ? (
            <span className="pointer-events-none absolute top-5 right-5 rounded-lg bg-card/90 px-2.5 py-1 text-sm font-semibold text-card-foreground tabular-nums">
              {safeIndex + 1} / {count}
            </span>
          ) : null}

          <div
            className="relative flex max-h-full w-full max-w-[min(92vw,84dvh)] items-center justify-center"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <ProductTile
              image={current}
              alt={current.alt || name}
              fit="contain"
              sizes="100vw"
              className="aspect-square h-auto max-h-[82dvh] w-full rounded-xl shadow-float"
            />

            {count > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => step(-1)}
                  className="absolute top-1/2 left-3 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-foreground/10 bg-card text-card-foreground shadow-float transition hover:scale-105"
                >
                  <ChevronLeft className="size-5" strokeWidth={2.25} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => step(1)}
                  className="absolute top-1/2 right-3 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-foreground/10 bg-card text-card-foreground shadow-float transition hover:scale-105"
                >
                  <ChevronRight className="size-5" strokeWidth={2.25} aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
