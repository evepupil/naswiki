import type { Metadata } from "next";
import { BrandsView, buildBrandsMetadata } from "@/views/brands-view";

export function generateMetadata(): Metadata {
  return buildBrandsMetadata("en");
}

export default function DefaultBrandsPage() {
  return <BrandsView locale="en" />;
}
