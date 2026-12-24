import Link from "next/link";
import { cn } from "@/lib/cn";
import { localeHref, type Locale } from "@/lib/i18n";

export type ActiveWorkbenchTool = "tco" | "screener" | "migration";

interface WorkbenchSwitcherLabels {
  readonly tco: string;
  readonly screener: string;
  readonly migration: string;
  readonly ariaLabel: string;
}

const SWITCHER_LABELS: Readonly<Record<Locale, WorkbenchSwitcherLabels>> = {
  en: {
    tco: "3-Year TCO & Power",
    screener: "4K Transcode & Drive Lock",
    migration: "Synology Migration",
    ariaLabel: "Interactive tool switcher",
  },
  de: {
    tco: "3-Jahres-TCO & Strom",
    screener: "4K-Transcoding & HDD-Sperre",
    migration: "Synology-Migration",
    ariaLabel: "Werkzeug-Umschalter",
  },
  ja: {
    tco: "3年間 TCO・電気代",
    screener: "4K 変換・HDD ロック診断",
    migration: "Synology 移行比較",
    ariaLabel: "インタラクティブツール切替",
  },
  fr: {
    tco: "TCO 3 ans & Électricité",
    screener: "Transcodage 4K & Verrouillage",
    migration: "Migration Synology",
    ariaLabel: "Sélecteur d'outils interactifs",
  },
  es: {
    tco: "TCO 3 años y Electricidad",
    screener: "Transcodificación 4K y Bloqueo",
    migration: "Migración Synology",
    ariaLabel: "Selector de herramientas interactivas",
  },
  zh: {
    tco: "3 年 TCO 与电费",
    screener: "4K 转码与盘锁红绿灯",
    migration: "群晖老机迁徙",
    ariaLabel: "交互工作台切换",
  },
};

export interface WorkbenchSwitcherBarProps {
  readonly locale: Locale;
  readonly activeTool: ActiveWorkbenchTool;
  readonly className?: string;
}

export function WorkbenchSwitcherBar({ locale, activeTool, className }: WorkbenchSwitcherBarProps) {
  const labels = SWITCHER_LABELS[locale];

  const items: readonly {
    readonly id: ActiveWorkbenchTool;
    readonly href: string;
    readonly label: string;
  }[] = [
    { id: "tco", href: "/tco-calculator/", label: labels.tco },
    { id: "screener", href: "/screener/", label: labels.screener },
    { id: "migration", href: "/migration/", label: labels.migration },
  ];

  return (
    <nav aria-label={labels.ariaLabel} className={cn("flex justify-center", className)}>
      <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-[var(--radius-panel)] border border-border bg-card p-1.5 shadow-[var(--shadow-pill)]">
        {items.map((item) => {
          const isActive = item.id === activeTool;
          return (
            <Link
              key={item.id}
              href={localeHref(locale, item.href)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "rounded-[var(--radius-card)] px-3.5 py-2 text-xs leading-4 whitespace-nowrap transition-colors duration-150 sm:px-4 sm:text-sm sm:leading-5",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                isActive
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
