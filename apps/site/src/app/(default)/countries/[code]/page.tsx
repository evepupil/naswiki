import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBrandsByCountry, getCountryCodes } from "@/lib/catalog-data";
import { CountryDetailView, buildCountryDetailMetadata } from "@/views/country-detail-view";

export const dynamicParams = false;

export function generateStaticParams(): { code: string }[] {
  return getCountryCodes().map((code) => ({ code: code.toLowerCase() }));
}

interface DefaultCountryDetailPageProps {
  readonly params: Promise<{ readonly code: string }>;
}

export async function generateMetadata({ params }: DefaultCountryDetailPageProps): Promise<Metadata> {
  const { code } = await params;
  if (getBrandsByCountry(code).length === 0) {
    notFound();
  }
  return buildCountryDetailMetadata("en", code);
}

export default async function DefaultCountryDetailPage({ params }: DefaultCountryDetailPageProps) {
  const { code } = await params;
  if (getBrandsByCountry(code).length === 0) {
    notFound();
  }
  return <CountryDetailView locale="en" countryCode={code} />;
}
