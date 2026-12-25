import { MigrationWorkbench } from "@/features/migration";
import { ToolWorkbenchTabs } from "@/features/shared/ToolWorkbenchTabs";
import { createTranslator, type Locale } from "@/lib/i18n";

export interface MigrationViewProps {
  readonly locale: Locale;
}

export function MigrationView({ locale }: MigrationViewProps) {
  const t = createTranslator(locale);

  return (
    <div className="flex flex-col gap-6">
      <ToolWorkbenchTabs locale={locale} activeTool="migration" />
      <header className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-foreground">{t("migration.title")}</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">{t("migration.subtitle")}</p>
      </header>

      <MigrationWorkbench locale={locale} />
    </div>
  );
}
