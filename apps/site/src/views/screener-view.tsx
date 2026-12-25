import { ScreenerWorkbench } from "@/features/screener";
import { ToolWorkbenchTabs } from "@/features/shared/ToolWorkbenchTabs";
import { createTranslator, type Locale } from "@/lib/i18n";

export interface ScreenerViewProps {
  readonly locale: Locale;
}

export function ScreenerView({ locale }: ScreenerViewProps) {
  const t = createTranslator(locale);

  return (
    <div className="flex flex-col gap-6">
      <ToolWorkbenchTabs locale={locale} activeTool="screener" />
      <header className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-foreground">{t("screener.title")}</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">{t("screener.subtitle")}</p>
      </header>

      <ScreenerWorkbench locale={locale} />
    </div>
  );
}
