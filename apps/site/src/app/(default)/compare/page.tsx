import type { Metadata } from "next";
import { CompareView, buildCompareMetadata } from "@/views/compare-view";

export function generateMetadata(): Metadata {
  return buildCompareMetadata("en");
}

export default function DefaultComparePage() {
  return <CompareView locale="en" />;
}
