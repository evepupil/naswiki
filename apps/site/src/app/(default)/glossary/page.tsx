import type { Metadata } from "next";
import { GlossaryView, buildGlossaryMetadata } from "@/views/glossary-view";

export function generateMetadata(): Metadata {
  return buildGlossaryMetadata("en");
}

export default function DefaultGlossaryPage() {
  return <GlossaryView locale="en" />;
}
