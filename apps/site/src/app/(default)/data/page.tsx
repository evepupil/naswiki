import type { Metadata } from "next";
import { OpenDataView, buildOpenDataMetadata } from "@/views/open-data-view";

export function generateMetadata(): Metadata {
  return buildOpenDataMetadata("en");
}

export default function DefaultOpenDataPage() {
  return <OpenDataView locale="en" />;
}
