import type { Metadata } from "next";
import { nasModels } from "@/lib/catalog-data";
import { NasDetailView, buildNasDetailMetadata } from "@/views/nas-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return nasModels.map((nas) => ({ slug: nas.id }));
}

interface DefaultNasDetailPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export async function generateMetadata({ params }: DefaultNasDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildNasDetailMetadata("en", slug);
}

export default async function DefaultNasDetailPage({ params }: DefaultNasDetailPageProps) {
  const { slug } = await params;
  return <NasDetailView locale="en" slug={slug} />;
}
