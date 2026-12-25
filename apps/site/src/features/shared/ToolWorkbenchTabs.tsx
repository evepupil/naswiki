import Link from "next/link";
import { cn } from "@/lib/cn";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { tWithFallback, type LocalizedFallbackMap } from "./t-fallback";

export type ActiveWorkbenchTool = "screener" | "tco" | "migration";

const TAB_FALLBACKS: Readonly<Record<ActiveWorkbenchTool, LocalizedFallbackMap>> = {
  screener: {
    en: "Finder",
    de: "NAS-Finder",
    ja: "選び方",
    fr: "Sélecteur",
    es: "Selector",
    zh: "选机",
  },
  tco: {
    en: "Cost Calculator",
    de: "Kostenrechner",
    ja: "費用計算",
    fr: "Coût 3 ans",
    es: "Coste 3 años",
    zh: "费用计算",
  },
  migration: {
    en: "Upgrade & Switch",
    de: "Wechsel-Check",
    ja: "買い替え比較",
    fr: "Migration",
    es: "Cambio de NAS",
    zh: "换机对比",
  },
};

const ARIA_LABELS: LocalizedFallbackMap = {
  en: "Interactive tools",
  de: "Werkzeuge",
  ja: "ツール切替",
  fr: "Outils interactifs",
  es: "Herramientas",
  zh: "工具切换",
};

export interface ToolWorkbenchTabsProps {
  readonly locale: Locale;
  readonly activeTool: ActiveWorkbenchTool;
  readonly className?: string;
}

/**
 * Unified 3-tool top switcher bar shared by /screener/, /tco-calculator/, and /migration/.
 */
export function ToolWorkbenchTabs({ locale, activeTool, className }: ToolWorkbenchTabsProps) {
  const t = createTranslator(locale);

  const items: readonly {
    readonly id: ActiveWorkbenchTool;
    readonly href: string;
    readonly label: string;
  }[] = [
    {
      id: "screener",
      href: "/screener/",
      label: tWithFallback(t, locale, "nav.screener", TAB_FALLBACKS.screener),
    },
    {
      id: "tco",
      href: "/tco-calculator/",
      label: tWithFallback(t, locale, "nav.tco", TAB_FALLBACKS.tco),
    },
    {
      id: "migration",
      href: "/migration/",
      label: tWithFallback(t, locale, "nav.migration", TAB_FALLBACKS.migration),
    },
  ];

  return (
    <nav aria-label={ARIA_LABELS[locale]} className={cn("flex justify-center", className)}>
      <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-[var(--radius-panel)] border border-border bg-card p-1.5 shadow-[var(--shadow-pill)]">
        {items.map((item) => {
          const isCurrent = item.id === activeTool;
          return (
            <Link
              key={item.id}
              href={localeHref(locale, item.href)}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "rounded-[var(--radius-card)] px-3.5 py-2 text-xs leading-4 whitespace-nowrap transition-colors duration-150 sm:px-4 sm:text-sm sm:leading-5",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                isCurrent
                  ? "bg-brand font-semibold text-brand-foreground shadow-[var(--shadow-pill)]"
                  : "font-medium text-muted-foreground hover:bg-secondary hover:text-foreground",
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
