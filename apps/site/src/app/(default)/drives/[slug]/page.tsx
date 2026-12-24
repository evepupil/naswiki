import type { Metadata } from "next";
import { refHdds } from "@/lib/catalog-data";
import { DriveDetailView, buildDriveDetailMetadata } from "@/views/drive-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return refHdds.map((hdd) => ({ slug: hdd.id }));
}

interface DefaultDriveDetailPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export async function generateMetadata({ params }: DefaultDriveDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildDriveDetailMetadata("en", slug);
}

export default async function DefaultDriveDetailPage({ params }: DefaultDriveDetailPageProps) {
  const { slug } = await params;
  return <DriveDetailView locale="en" slug={slug} />;
}
