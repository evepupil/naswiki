import Link from "next/link";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";

export interface SiteFooterProps {
  readonly locale: Locale;
}

export function SiteFooter({ locale }: SiteFooterProps) {
  const t = createTranslator(locale);

  const toolLinks = [
    { href: "/screener/", label: t("nav.screener") },
    { href: "/tco-calculator/", label: t("nav.tco") },
    { href: "/migration/", label: t("nav.migration") },
    { href: "/compare/", label: t("nav.compare") },
  ] as const;

  const catalogLinks = [
    { href: "/nas/", label: t("nav.catalog") },
    { href: "/drives/", label: t("nav.drives") },
    { href: "/memory/", label: t("nav.memory") },
    { href: "/brands/", label: t("nav.brands") },
    { href: "/countries/", label: t("nav.countries") },
    { href: "/guides/", label: t("nav.guides") },
    { href: "/glossary/", label: t("nav.glossary") },
    { href: "/data/", label: t("nav.openData") },
  ] as const;

  const legalLinks = [
    { href: "/about/", label: t("shell.footerAbout") },
    { href: "/contact/", label: t("shell.footerContact") },
    { href: "/disclosure/", label: t("shell.footerDisclosure") },
    { href: "/disclaimer/", label: t("shell.footerDisclaimer") },
    { href: "/privacy/", label: t("shell.footerPrivacy") },
  ] as const;

  return (
    <footer className="mt-12 border-t border-border bg-card text-foreground">
      <div className="mx-auto w-full max-w-[var(--container-max)] px-5 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand & Restrained Disclosures */}
          <div className="flex flex-col gap-3 md:col-span-5">
            <Link href={localeHref(locale, "/")} className="text-base font-bold tracking-tight text-foreground">
              {t("site.name")}
            </Link>
            <p className="text-sm leading-5 text-muted-foreground">{t("site.tagline")}</p>
            <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-background p-3.5 text-xs leading-5 text-muted-foreground">
              <p>{t("shell.footerFtcNotice")}</p>
              <p>{t("shell.footerSafetyNotice")}</p>
            </div>
          </div>

          {/* Tools Column */}
          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
              {t("shell.footerTools")}
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {toolLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={localeHref(locale, item.href)}
                    className="text-muted-foreground transition-colors hover:text-brand"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Database Column */}
          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
              {t("shell.footerCatalog")}
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {catalogLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={localeHref(locale, item.href)}
                    className="text-muted-foreground transition-colors hover:text-brand"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies Column */}
          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
              {t("shell.footerLegal")}
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={localeHref(locale, item.href)}
                    className="text-muted-foreground transition-colors hover:text-brand"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-5 text-xs text-muted-foreground">
          {t("site.copyright", { year: 2026 })}
        </div>
      </div>
    </footer>
  );
}
