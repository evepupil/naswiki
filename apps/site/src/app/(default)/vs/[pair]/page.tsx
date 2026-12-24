import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { curatedVsItems, getCuratedVsBySlug } from "@/lib/catalog-data";
import { VsPairView, buildVsPairMetadata } from "@/views/vs-pair-view";

export const dynamicParams = false;

export function generateStaticParams(): { pair: string }[] {
  return curatedVsItems.map((item) => ({ pair: item.slug }));
}

interface DefaultVsPairPageProps {
  readonly params: Promise<{ readonly pair: string }>;
}

export async function generateMetadata({ params }: DefaultVsPairPageProps): Promise<Metadata> {
  const { pair } = await params;
  const item = getCuratedVsBySlug(pair);
  if (item === undefined) {
    notFound();
  }
  return buildVsPairMetadata("en", item);
}

export default async function DefaultVsPairPage({ params }: DefaultVsPairPageProps) {
  const { pair } = await params;
  const item = getCuratedVsBySlug(pair);
  if (item === undefined) {
    notFound();
  }
  return <VsPairView locale="en" item={item} />;
}
