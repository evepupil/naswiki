import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brands, getBrandById } from "@/lib/catalog-data";
import { BrandDetailView, buildBrandDetailMetadata } from "@/views/brand-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return brands.map((brand) => ({ slug: brand.id }));
}

interface DefaultBrandDetailPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export async function generateMetadata({ params }: DefaultBrandDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const brand = getBrandById(slug);
  if (brand === undefined) {
    notFound();
  }
  return buildBrandDetailMetadata("en", brand);
}

export default async function DefaultBrandDetailPage({ params }: DefaultBrandDetailPageProps) {
  const { slug } = await params;
  const brand = getBrandById(slug);
  if (brand === undefined) {
    notFound();
  }
  return <BrandDetailView locale="en" brand={brand} />;
}
