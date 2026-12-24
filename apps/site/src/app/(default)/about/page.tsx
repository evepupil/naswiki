import type { Metadata } from "next";
import { LegalView, buildLegalMetadata } from "@/views/legal-view";

export function generateMetadata(): Metadata {
  return buildLegalMetadata("en", "about");
}

export default function DefaultAboutPage() {
  return <LegalView locale="en" kind="about" />;
}
