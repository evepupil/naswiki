import type { Metadata } from "next";
import { DrivesDirectoryView, buildDrivesDirectoryMetadata } from "@/views/drives-directory-view";

export function generateMetadata(): Metadata {
  return buildDrivesDirectoryMetadata("en");
}

export default function DefaultDrivesDirectoryPage() {
  return <DrivesDirectoryView locale="en" />;
}
