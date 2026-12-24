import type { Metadata } from "next";
import { createTranslator } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";
import { HomeView } from "@/views/home-view";

export function generateMetadata(): Metadata {
  const t = createTranslator("en");
  return buildPageMetadata({
    locale: "en",
    pathname: "/",
    title: `${t("site.name")} — ${t("site.tagline")}`,
    description: t("site.description"),
  });
}

export default function DefaultHomePage() {
  return <HomeView locale="en" />;
}
