import type { Metadata } from "next";
import { GuidesView, buildGuidesMetadata } from "@/views/guides-view";

export function generateMetadata(): Metadata {
  return buildGuidesMetadata("en");
}

export default function DefaultGuidesPage() {
  return <GuidesView locale="en" />;
}
