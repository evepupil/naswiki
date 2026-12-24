import type { Metadata } from "next";
import { createTranslator } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";
import { TcoCalculatorView } from "@/views/tco-calculator-view";

export function generateMetadata(): Metadata {
  const t = createTranslator("en");
  return buildPageMetadata({
    locale: "en",
    pathname: "/tco-calculator/",
    title: `${t("tco.title")} | ${t("site.name")}`,
    description: t("tco.subtitle"),
  });
}

export default function DefaultTcoCalculatorPage() {
  return <TcoCalculatorView locale="en" />;
}
