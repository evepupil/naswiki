import type { Metadata } from "next";
import { LegalView, buildLegalMetadata } from "@/views/legal-view";

export function generateMetadata(): Metadata {
  return buildLegalMetadata("en", "disclosure");
}

export default function DefaultDisclosurePage() {
  return <LegalView locale="en" kind="disclosure" />;
}
