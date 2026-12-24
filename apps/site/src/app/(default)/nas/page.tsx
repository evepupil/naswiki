import type { Metadata } from "next";
import { NasDirectoryView, buildNasDirectoryMetadata } from "@/views/nas-directory-view";

export function generateMetadata(): Metadata {
  return buildNasDirectoryMetadata("en");
}

export default function DefaultNasDirectoryPage() {
  return <NasDirectoryView locale="en" />;
}
