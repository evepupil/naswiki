import type { Metadata } from "next";
import { createTranslator } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";
import { ScreenerView } from "@/views/screener-view";

export function generateMetadata(): Metadata {
  const t = createTranslator("en");
  return buildPageMetadata({
    locale: "en",
    pathname: "/screener/",
    title: `${t("screener.title")} — ${t("site.name")}`,
    description: t("screener.subtitle"),
  });
}

export default function DefaultScreenerPage() {
  return <ScreenerView locale="en" />;
}
