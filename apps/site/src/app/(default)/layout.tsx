import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import "@fontsource/figtree/700.css";
import "@/styles/globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/shell";
import { SITE_NAME, SITE_URL } from "@/lib/metadata";
import { PreferencesProvider, THEME_INIT_SCRIPT } from "@/lib/preferences-context";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
};

export default function DefaultLocaleLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-background font-sans text-foreground antialiased">
        <PreferencesProvider initialLocale="en">
          <SiteShell locale="en">{children}</SiteShell>
        </PreferencesProvider>
      </body>
    </html>
  );
}
