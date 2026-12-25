import type { Locale } from "@/lib/i18n";
import { ToolWorkbenchTabs, type ActiveWorkbenchTool } from "../shared/ToolWorkbenchTabs";

export interface TcoToolTabsProps {
  readonly locale: Locale;
  readonly active: ActiveWorkbenchTool;
  readonly className?: string;
}

export function TcoToolTabs({ locale, active, className }: TcoToolTabsProps) {
  return <ToolWorkbenchTabs locale={locale} activeTool={active} {...(className !== undefined ? { className } : {})} />;
}
