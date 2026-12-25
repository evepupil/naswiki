import Link from "next/link";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { FooterLanguage } from "./LanguageMenu";

export interface SiteFooterProps {
  readonly locale: Locale;
}

/**
 * Minimalist restrained footer aligned with wiki-tpl:
 * - Page-background `#F5F5F5` (dark `#121212`) with crisp top border.
 * - Row 1: Legal & compliance routes (About · Data · Disclosure · Disclaimer · Privacy · Contact) + Language switcher.
 * - Row 2: Copyright + concise FTC affiliate & 3-2-1 RAID safety notice.
 */
export function SiteFooter({ locale }: SiteFooterProps) {
  const t = createTranslator(locale);

  const primaryLinks = [
    { href: "/about/", label: t("shell.footerAbout") },
    { href: "/data/", label: t("nav.openData") },
    { href: "/disclosure/", label: t("shell.footerDisclosure") },
    { href: "/disclaimer/", label: t("shell.footerDisclaimer") },
    { href: "/privacy/", label: t("shell.footerPrivacy") },
    { href: "/contact/", label: t("shell.footerContact") },
  ] as const;

  const secondaryLinks = [
    { href: "/migration/", label: t("nav.migration") },
    { href: "/brands/", label: t("nav.brands") },
    { href: "/countries/", label: t("nav.countries") },
    { href: "/memory/", label: t("nav.memory") },
    { href: "/guides/", label: t("nav.guides") },
    { href: "/glossary/", label: t("nav.glossary") },
  ] as const;

  return (
    <footer className="mt-12 border-t border-border bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-[var(--container-max)] flex-col gap-3 px-5 py-6 md:px-6">
        <div className="flex flex-col gap-3 text-sm md:flex-row md:items-center md:justify-between">
          <p className="text-muted-foreground">
            {primaryLinks.map((item, idx) => (
              <span key={item.href}>
                {idx > 0 ? " · " : null}
                <Link
                  href={localeHref(locale, item.href)}
                  className="underline underline-offset-2 transition-colors hover:text-foreground"
                >
                  {item.label}
                </Link>
              </span>
            ))}
            {" · "}
            <span>{t("site.copyright", { year: 2026 })}</span>
          </p>
          <FooterLanguage locale={locale} ariaLabel={t("shell.localeLabel")} />
        </div>

        <div className="flex flex-col gap-1.5 border-t border-border/70 pt-3 text-xs leading-5 text-muted-foreground md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-1">
            <p>
              {t("shell.footerFtcNotice")} {t("shell.footerSafetyNotice")}
            </p>
            <p className="font-medium text-foreground/80">{t("shell.footerAmazonDisclosure")}</p>
          </div>
          <p className="shrink-0">
            {secondaryLinks.map((item, idx) => (
              <span key={item.href}>
                {idx > 0 ? " · " : null}
                <Link href={localeHref(locale, item.href)} className="transition-colors hover:text-foreground">
                  {item.label}
                </Link>
              </span>
            ))}
          </p>
        </div>
      </div>
    </footer>
  );
}
