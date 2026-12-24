import Link from "next/link";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";

export interface TcoToolTabsProps {
  readonly locale: Locale;
  readonly active: "tco" | "screener" | "migration";
  readonly className?: string;
}

/**
 * Top centered 3-tool pill switcher aligned with Direction A visual blueprint.
 */
export function TcoToolTabs({ locale, active, className }: TcoToolTabsProps) {
  const t = createTranslator(locale);

  const items: readonly {
    readonly id: "tco" | "screener" | "migration";
    readonly label: string;
    readonly href: string;
  }[] = [
    { id: "tco", label: t("nav.tco"), href: localeHref(locale, "/tco-calculator/") },
    { id: "screener", label: t("nav.screener"), href: localeHref(locale, "/screener/") },
    { id: "migration", label: t("nav.migration"), href: localeHref(locale, "/migration/") },
  ];

  return (
    <nav aria-label={t("home.toolsHeading")} className={cn("flex justify-center", className)}>
      <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-[var(--radius-panel)] border border-border bg-card p-1.5 shadow-[var(--shadow-pill)]">
        {items.map((item) => {
          const isCurrent = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "rounded-[var(--radius-card)] px-4 py-2 text-sm leading-5 font-medium whitespace-nowrap transition-colors duration-150",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                isCurrent
                  ? "bg-brand font-semibold text-brand-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
