import type { ConfidenceTier } from "@homenas/catalog";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const badgeVariants = cva(
  "inline-flex max-w-full items-center gap-1 rounded-[var(--radius-pill)] px-2.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "border border-border bg-secondary text-foreground",
        brand: "bg-brand text-brand-foreground",
        outline: "border border-input bg-card text-foreground",
        safe: "border border-safe-accent/40 bg-safe-bg text-safe-fg",
        caution: "border border-dashed border-caution-accent bg-caution-bg text-caution-fg",
        danger: "border border-danger-accent/60 bg-danger-bg text-danger-fg",
        confidence: "border border-conf-accent/30 bg-conf-bg text-conf-fg",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export type TrafficLightTone = "safe" | "caution" | "danger";

export interface StatusBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  readonly status: TrafficLightTone;
  readonly label: ReactNode;
  readonly striped?: boolean;
  readonly showIcon?: boolean;
}

/**
 * Dual-coded hardware pitfall badge (color + icon + border pattern) for colorblind accessibility.
 */
export function StatusBadge({
  status,
  label,
  striped = false,
  showIcon = true,
  className,
  ...props
}: StatusBadgeProps) {
  const Icon = status === "safe" ? CheckCircle2 : status === "caution" ? AlertTriangle : XCircle;

  return (
    <span
      data-slot="status-badge"
      data-status={status}
      className={cn(
        badgeVariants({ variant: status }),
        status === "danger" && striped && "danger-stripe font-semibold",
        className,
      )}
      {...props}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span className="truncate">{label}</span>
    </span>
  );
}

const CONFIDENCE_STYLES: Readonly<Record<ConfidenceTier, string>> = {
  official: "border-conf-official-accent/40 bg-conf-official-bg text-conf-official-fg",
  teardown_verified: "border-conf-teardown-accent/40 bg-conf-teardown-bg text-conf-teardown-fg",
  community_consensus: "border-conf-community-accent/40 bg-conf-community-bg text-conf-community-fg",
  unverified: "border-conf-unverified-accent/40 bg-conf-unverified-bg text-conf-unverified-fg",
};

const DEFAULT_CONFIDENCE_LABELS: Readonly<Record<ConfidenceTier, string>> = {
  official: "Official",
  teardown_verified: "Teardown Verified",
  community_consensus: "Community Consensus",
  unverified: "Unverified",
};

export interface ConfidenceBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  readonly tier: ConfidenceTier;
  readonly label?: string;
}

export function ConfidenceBadge({ tier, label, className, ...props }: ConfidenceBadgeProps) {
  return (
    <span
      data-slot="confidence-badge"
      data-tier={tier}
      className={cn(
        "inline-flex items-center rounded-[var(--radius-pill)] border px-2 py-0.5 text-[11px] leading-[14px] font-medium whitespace-nowrap",
        CONFIDENCE_STYLES[tier],
        className,
      )}
      {...props}
    >
      {label ?? DEFAULT_CONFIDENCE_LABELS[tier]}
    </span>
  );
}
