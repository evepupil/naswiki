import type { Metadata } from "next";
import { CountriesView, buildCountriesMetadata } from "@/views/countries-view";

export function generateMetadata(): Metadata {
  return buildCountriesMetadata("en");
}

export default function DefaultCountriesPage() {
  return <CountriesView locale="en" />;
}
