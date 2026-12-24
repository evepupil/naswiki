import type { ReactNode } from "react";
import { SiteShell } from "@/components/shell";

export default function DefaultLocaleLayout({ children }: { readonly children: ReactNode }) {
  return <SiteShell locale="en">{children}</SiteShell>;
}
