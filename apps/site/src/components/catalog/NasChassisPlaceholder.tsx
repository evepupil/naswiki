import type { NasFormFactor } from "@homenas/catalog";
import { cn } from "@/lib/cn";

export interface NasChassisPlaceholderProps {
  readonly bays35Sata: number;
  readonly bays25Dedicated?: number;
  readonly m2SlotCount?: number;
  readonly formFactor?: NasFormFactor;
  readonly modelName: string;
  readonly brandName?: string;
  readonly size?: "sm" | "md" | "lg";
  readonly className?: string;
}

const SIZE_CLASSES = {
  sm: "h-24 p-2.5",
  md: "h-36 p-3.5",
  lg: "h-48 p-5",
} as const;

/**
 * Geometric linear SVG NAS chassis silhouette rendered on the neutral `--tile` surface.
 * Scales dynamically to match `bays_35_sata`, all-flash M.2 bays, or rackmount footprints
 * so product cards and detail pages never show broken images.
 */
export function NasChassisPlaceholder({
  bays35Sata,
  bays25Dedicated = 0,
  m2SlotCount = 0,
  formFactor = "desktop",
  modelName,
  brandName,
  size = "md",
  className,
}: NasChassisPlaceholderProps) {
  const isAllFlash = formFactor === "all_flash" || (bays35Sata === 0 && bays25Dedicated === 0);
  const isRackmount = formFactor === "rackmount_1u" || formFactor === "rackmount_2u";
  const totalSataBays = bays35Sata + bays25Dedicated;
  const visibleBays = isAllFlash ? Math.min(Math.max(m2SlotCount, 4), 8) : Math.min(Math.max(totalSataBays, 1), 12);
  const ariaLabel = `${brandName !== undefined ? `${brandName} ` : ""}${modelName} (${
    isAllFlash ? `${String(Math.max(m2SlotCount, 1))} M.2 NVMe` : `${String(totalSataBays)}-bay`
  } chassis diagram)`;

  return (
    <div
      data-slot="nas-chassis-placeholder"
      role="img"
      aria-label={ariaLabel}
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden rounded-[var(--radius-card)] border border-border bg-tile select-none",
        SIZE_CLASSES[size],
        className,
      )}
    >
      <svg
        viewBox="0 0 240 128"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full max-w-[240px] text-foreground dark:text-primary-foreground"
        aria-hidden="true"
      >
        {isAllFlash ? (
          <g>
            {/* Compact low-profile all-flash NVMe appliance */}
            <rect
              x="24"
              y="34"
              width="192"
              height="60"
              rx="8"
              stroke="currentColor"
              strokeWidth="2"
              strokeOpacity="0.85"
            />
            <rect
              x="34"
              y="44"
              width="172"
              height="40"
              rx="4"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeOpacity="0.3"
            />
            {Array.from({ length: Math.min(visibleBays, 6) }).map((_, idx) => {
              const cols = Math.min(visibleBays, 6);
              const innerW = 156;
              const gap = 6;
              const slotW = (innerW - gap * (cols - 1)) / cols;
              const x = 42 + idx * (slotW + gap);
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y="52"
                    width={slotW}
                    height="24"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeOpacity="0.65"
                  />
                  <line
                    x1={x + 4}
                    y1="64"
                    x2={x + slotW - 4}
                    y2="64"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeOpacity="0.35"
                  />
                </g>
              );
            })}
            {/* Status LED in brand teal */}
            <circle cx="40" cy="88" r="2.5" className="fill-brand dark:fill-brand-foreground" />
            <circle cx="50" cy="88" r="2" fill="currentColor" fillOpacity="0.4" />
            <text
              x="204"
              y="89"
              textAnchor="end"
              fill="currentColor"
              fillOpacity="0.6"
              fontSize="8.5"
              fontFamily="var(--font-mono-stack)"
            >
              {`${String(Math.max(m2SlotCount, 1))}× M.2`}
            </text>
          </g>
        ) : isRackmount ? (
          <g>
            {/* 1U / 2U Rackmount chassis with mounting ears */}
            <rect
              x="12"
              y="36"
              width="12"
              height="56"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeOpacity="0.7"
            />
            <rect
              x="216"
              y="36"
              width="12"
              height="56"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeOpacity="0.7"
            />
            <circle cx="18" cy="46" r="2" fill="currentColor" fillOpacity="0.45" />
            <circle cx="18" cy="82" r="2" fill="currentColor" fillOpacity="0.45" />
            <circle cx="222" cy="46" r="2" fill="currentColor" fillOpacity="0.45" />
            <circle cx="222" cy="82" r="2" fill="currentColor" fillOpacity="0.45" />

            <rect
              x="24"
              y="32"
              width="192"
              height="64"
              rx="4"
              stroke="currentColor"
              strokeWidth="2"
              strokeOpacity="0.85"
            />
            {(() => {
              const rows = formFactor === "rackmount_2u" || visibleBays > 4 ? 2 : 1;
              const cols = Math.ceil(visibleBays / rows);
              const padX = 32;
              const padY = 40;
              const availW = 164;
              const availH = 48;
              const gapX = 5;
              const gapY = 5;
              const cellW = (availW - gapX * (cols - 1)) / cols;
              const cellH = (availH - gapY * (rows - 1)) / rows;

              return Array.from({ length: visibleBays }).map((_, idx) => {
                const row = Math.floor(idx / cols);
                const col = idx % cols;
                const x = padX + col * (cellW + gapX);
                const y = padY + row * (cellH + gapY);
                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y={y}
                      width={cellW}
                      height={cellH}
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      strokeOpacity="0.65"
                    />
                    <rect
                      x={x + 4}
                      y={y + cellH / 2 - 1.5}
                      width={Math.max(cellW - 14, 6)}
                      height="3"
                      rx="1"
                      fill="currentColor"
                      fillOpacity="0.22"
                    />
                    <circle
                      cx={x + cellW - 5}
                      cy={y + cellH / 2}
                      r="1.5"
                      className="fill-brand dark:fill-brand-foreground"
                    />
                  </g>
                );
              });
            })()}
            {/* Right status strip */}
            <circle cx="205" cy="44" r="2.2" className="fill-brand dark:fill-brand-foreground" />
            <circle cx="205" cy="54" r="1.8" fill="currentColor" fillOpacity="0.4" />
            <circle cx="205" cy="64" r="1.8" fill="currentColor" fillOpacity="0.4" />
          </g>
        ) : (
          <g>
            {/* Desktop tower NAS chassis scaled to bay count */}
            {(() => {
              const useTwoRows = visibleBays > 8;
              const cols = useTwoRows ? Math.ceil(visibleBays / 2) : visibleBays;
              const rows = useTwoRows ? 2 : 1;
              const chassisW = Math.min(206, Math.max(96, cols * 22 + 44));
              const chassisH = useTwoRows ? 96 : 88;
              const startX = (240 - chassisW) / 2;
              const startY = (128 - chassisH) / 2;
              const bayAreaX = startX + 12;
              const bayAreaW = chassisW - 38;
              const bayAreaY = startY + 12;
              const bayAreaH = chassisH - 24;
              const gapX = cols >= 6 ? 4 : 6;
              const gapY = 6;
              const bayW = (bayAreaW - gapX * (cols - 1)) / cols;
              const bayH = (bayAreaH - gapY * (rows - 1)) / rows;
              const controlX = startX + chassisW - 16;

              return (
                <>
                  {/* Outer shell */}
                  <rect
                    x={startX}
                    y={startY}
                    width={chassisW}
                    height={chassisH}
                    rx="7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeOpacity="0.88"
                  />
                  {/* Rubber feet */}
                  <rect
                    x={startX + 12}
                    y={startY + chassisH}
                    width="14"
                    height="3.5"
                    rx="1.5"
                    fill="currentColor"
                    fillOpacity="0.45"
                  />
                  <rect
                    x={startX + chassisW - 26}
                    y={startY + chassisH}
                    width="14"
                    height="3.5"
                    rx="1.5"
                    fill="currentColor"
                    fillOpacity="0.45"
                  />
                  {/* Drive bays */}
                  {Array.from({ length: visibleBays }).map((_, idx) => {
                    const row = useTwoRows ? Math.floor(idx / cols) : 0;
                    const col = useTwoRows ? idx % cols : idx;
                    const x = bayAreaX + col * (bayW + gapX);
                    const y = bayAreaY + row * (bayH + gapY);
                    return (
                      <g key={idx}>
                        <rect
                          x={x}
                          y={y}
                          width={bayW}
                          height={bayH}
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="1.35"
                          strokeOpacity="0.7"
                        />
                        {/* Bay latch handle */}
                        <rect
                          x={x + bayW * 0.22}
                          y={y + bayH * 0.16}
                          width={bayW * 0.56}
                          height={Math.max(4, bayH * 0.12)}
                          rx="1"
                          fill="currentColor"
                          fillOpacity="0.24"
                        />
                        {/* Vent slot lines */}
                        <line
                          x1={x + bayW * 0.25}
                          y1={y + bayH * 0.72}
                          x2={x + bayW * 0.75}
                          y2={y + bayH * 0.72}
                          stroke="currentColor"
                          strokeWidth="1"
                          strokeOpacity="0.35"
                        />
                        <line
                          x1={x + bayW * 0.25}
                          y1={y + bayH * 0.82}
                          x2={x + bayW * 0.75}
                          y2={y + bayH * 0.82}
                          stroke="currentColor"
                          strokeWidth="1"
                          strokeOpacity="0.35"
                        />
                        {/* Bay drive activity LED */}
                        <circle
                          cx={x + bayW / 2}
                          cy={y + bayH * 0.45}
                          r="1.4"
                          className="fill-brand dark:fill-brand-foreground"
                        />
                      </g>
                    );
                  })}
                  {/* Right front control column: power + status LEDs + front USB */}
                  <line
                    x1={controlX - 6}
                    y1={startY + 10}
                    x2={controlX - 6}
                    y2={startY + chassisH - 10}
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeOpacity="0.2"
                  />
                  <circle
                    cx={controlX + 2}
                    cy={startY + 20}
                    r="2.6"
                    className="fill-brand dark:fill-brand-foreground"
                  />
                  <circle cx={controlX + 2} cy={startY + 31} r="1.8" fill="currentColor" fillOpacity="0.45" />
                  <circle cx={controlX + 2} cy={startY + 40} r="1.8" fill="currentColor" fillOpacity="0.45" />
                  <rect
                    x={controlX - 1}
                    y={startY + chassisH - 28}
                    width="6"
                    height="12"
                    rx="1"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeOpacity="0.55"
                  />
                </>
              );
            })()}
          </g>
        )}
      </svg>

      {/* Corner spec indicator pill */}
      <span className="spec-mono pointer-events-none absolute right-2 bottom-2 rounded-[var(--radius-pill)] border border-border bg-card/90 px-2 py-0.5 text-[11px] leading-[14px] font-medium text-foreground">
        {isAllFlash
          ? `${String(Math.max(m2SlotCount, 1))}× M.2`
          : `${String(totalSataBays)}× SATA${m2SlotCount > 0 ? ` · ${String(m2SlotCount)}× M.2` : ""}`}
      </span>
    </div>
  );
}
