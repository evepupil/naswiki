import type { Metadata } from "next";
import { LegalView, buildLegalMetadata } from "@/views/legal-view";

export function generateMetadata(): Metadata {
  return buildLegalMetadata("en", "privacy");
}

export default function DefaultPrivacyPage() {
  return <LegalView locale="en" kind="privacy" />;
}
