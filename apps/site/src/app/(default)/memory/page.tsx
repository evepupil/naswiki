import type { Metadata } from "next";
import { MemoryDirectoryView, buildMemoryDirectoryMetadata } from "@/views/memory-directory-view";

export function generateMetadata(): Metadata {
  return buildMemoryDirectoryMetadata("en");
}

export default function DefaultMemoryDirectoryPage() {
  return <MemoryDirectoryView locale="en" />;
}
