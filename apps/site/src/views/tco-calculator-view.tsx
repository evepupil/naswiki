import { TcoCalculatorWorkbench } from "@/features/tco-calculator";
import type { Locale } from "@/lib/i18n";

export interface TcoCalculatorViewProps {
  readonly locale: Locale;
}

export function TcoCalculatorView({ locale }: TcoCalculatorViewProps) {
  return (
    <section aria-label="3-Year NAS TCO Calculator">
      <TcoCalculatorWorkbench locale={locale} />
    </section>
  );
}
