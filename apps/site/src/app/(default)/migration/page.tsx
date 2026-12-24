import type { Metadata } from "next";
import { createTranslator } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";
import { MigrationView } from "@/views/migration-view";

export function generateMetadata(): Metadata {
  const t = createTranslator("en");
  return buildPageMetadata({
    locale: "en",
    pathname: "/migration/",
    title: `${t("migration.title")} — ${t("site.name")}`,
    description: t("migration.subtitle"),
  });
}

export default function DefaultMigrationPage() {
  return <MigrationView locale="en" />;
}
