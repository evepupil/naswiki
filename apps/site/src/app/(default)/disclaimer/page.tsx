import type { Metadata } from "next";
import { LegalView, buildLegalMetadata } from "@/views/legal-view";

export function generateMetadata(): Metadata {
  return buildLegalMetadata("en", "disclaimer");
}

export default function DefaultDisclaimerPage() {
  return <LegalView locale="en" kind="disclaimer" />;
}
