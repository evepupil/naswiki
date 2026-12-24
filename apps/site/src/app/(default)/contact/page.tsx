import type { Metadata } from "next";
import { LegalView, buildLegalMetadata } from "@/views/legal-view";

export function generateMetadata(): Metadata {
  return buildLegalMetadata("en", "contact");
}

export default function DefaultContactPage() {
  return <LegalView locale="en" kind="contact" />;
}
