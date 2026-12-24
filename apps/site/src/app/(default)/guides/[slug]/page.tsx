import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGuideBySlug, guides } from "@/lib/catalog-data";
import { GuideDetailView, buildGuideDetailMetadata } from "@/views/guide-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return guides.map((guide) => ({ slug: guide.slug }));
}

interface DefaultGuideDetailPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export async function generateMetadata({ params }: DefaultGuideDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (guide === undefined) {
    notFound();
  }
  return buildGuideDetailMetadata("en", guide);
}

export default async function DefaultGuideDetailPage({ params }: DefaultGuideDetailPageProps) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (guide === undefined) {
    notFound();
  }
  return <GuideDetailView locale="en" guide={guide} />;
}
