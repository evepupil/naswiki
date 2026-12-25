import type { Metadata } from "next";
import { AlertTriangle, Database, Info, Lock, Mail, Scale } from "lucide-react";
import Link from "next/link";
import { Badge, Card, CardContent, CardHeader, CardTitle, StatusBadge } from "@/components/ui";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export type LegalPageKind = "about" | "contact" | "disclosure" | "disclaimer" | "privacy";

const LEGAL_PATHS: Readonly<Record<LegalPageKind, string>> = {
  about: "/about/",
  contact: "/contact/",
  disclosure: "/disclosure/",
  disclaimer: "/disclaimer/",
  privacy: "/privacy/",
};

const ALL_LEGAL_KINDS: readonly LegalPageKind[] = ["about", "contact", "disclosure", "disclaimer", "privacy"];

function getNavLabelForKind(kind: LegalPageKind, t: ReturnType<typeof createTranslator>): string {
  switch (kind) {
    case "about":
      return t("shell.footerAbout");
    case "contact":
      return t("shell.footerContact");
    case "disclosure":
      return t("shell.footerDisclosure");
    case "disclaimer":
      return t("shell.footerDisclaimer");
    case "privacy":
      return t("shell.footerPrivacy");
  }
}

export function buildLegalMetadata(locale: Locale, kind: LegalPageKind): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: LEGAL_PATHS[kind],
    title: `${t(`legal.${kind}.title`)} — ${t("site.name")}`,
    description: t(`legal.${kind}.lead`),
  });
}

export interface LegalViewProps {
  readonly locale: Locale;
  readonly kind: LegalPageKind;
}

interface LegalSection {
  readonly heading: string;
  readonly body: string;
  readonly tone?: "safe" | "caution";
}

function getSectionsForKind(kind: LegalPageKind, t: ReturnType<typeof createTranslator>): readonly LegalSection[] {
  switch (kind) {
    case "about":
      return [
        {
          heading: t("legal.about.methodologyTitle"),
          body: t("legal.about.methodologyBody"),
        },
        {
          heading: t("legal.about.independenceTitle"),
          body: t("legal.about.independenceBody"),
          tone: "safe",
        },
      ];
    case "contact":
      return [
        {
          heading: t("legal.contact.correctionsTitle"),
          body: t("legal.contact.correctionsBody"),
        },
        {
          heading: t("legal.contact.emailLabel"),
          body: t("legal.contact.dataNote"),
        },
      ];
    case "disclosure":
      return [
        {
          heading: "Amazon Associates",
          body: t("shell.footerAmazonDisclosure"),
          tone: "safe",
        },
        {
          heading: t("legal.disclosure.programsTitle"),
          body: t("legal.disclosure.programsBody"),
        },
        {
          heading: t("legal.disclosure.cleanToolsTitle"),
          body: t("legal.disclosure.cleanToolsBody"),
          tone: "safe",
        },
      ];
    case "disclaimer":
      return [
        {
          heading: t("legal.disclaimer.modificationsTitle"),
          body: t("legal.disclaimer.modificationsBody"),
          tone: "caution",
        },
        {
          heading: t("legal.disclaimer.backupTitle"),
          body: t("legal.disclaimer.backupBody"),
          tone: "caution",
        },
        {
          heading: t("legal.disclaimer.pricingTitle"),
          body: t("legal.disclaimer.pricingBody"),
        },
      ];
    case "privacy":
      return [
        {
          heading: t("legal.privacy.cookiesTitle"),
          body: t("legal.privacy.cookiesBody"),
          tone: "safe",
        },
        {
          heading: t("legal.privacy.stateTitle"),
          body: t("legal.privacy.stateBody"),
        },
        {
          heading: t("legal.privacy.externalTitle"),
          body: t("legal.privacy.externalBody"),
        },
      ];
  }
}

export function LegalView({ locale, kind }: LegalViewProps) {
  const t = createTranslator(locale);
  const sections = getSectionsForKind(kind, t);

  const Icon =
    kind === "about"
      ? Info
      : kind === "contact"
        ? Mail
        : kind === "disclosure"
          ? Scale
          : kind === "disclaimer"
            ? AlertTriangle
            : Lock;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      {/* Legal Sub-navigation */}
      <nav aria-label={t("shell.footerLegal")} className="flex flex-wrap items-center gap-2">
        {ALL_LEGAL_KINDS.map((itemKind) => {
          const isActive = itemKind === kind;
          return (
            <Link
              key={itemKind}
              href={localeHref(locale, LEGAL_PATHS[itemKind])}
              aria-current={isActive ? "page" : undefined}
              className={
                isActive
                  ? "rounded-[var(--radius-pill)] bg-brand px-3.5 py-1.5 text-xs font-semibold text-brand-foreground"
                  : "rounded-[var(--radius-pill)] border border-input bg-card px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand hover:text-brand"
              }
            >
              {getNavLabelForKind(itemKind, t)}
            </Link>
          );
        })}
      </nav>

      {/* Main Header Card */}
      <Card variant="panel">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">
              <Icon className="h-3 w-3" aria-hidden="true" />
              <span>{t("shell.footerLegal")}</span>
            </Badge>
            {kind === "privacy" && <StatusBadge status="safe" label={t("legal.privacy.cookiesTitle")} />}
            {kind === "disclosure" && <StatusBadge status="safe" label={t("legal.disclosure.cleanToolsTitle")} />}
            {kind === "disclaimer" && <StatusBadge status="caution" label={t("legal.disclaimer.backupTitle")} />}
          </div>
          <h1 className="break-long-word mt-1 text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
            {t(`legal.${kind}.title`)}
          </h1>
          <p className="text-base leading-6 text-muted-foreground">{t(`legal.${kind}.lead`)}</p>
        </CardHeader>
      </Card>

      {/* Content Sections */}
      <div className="flex flex-col gap-4">
        {sections.map((section) => (
          <Card key={section.heading}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg">{section.heading}</CardTitle>
                {section.tone === "safe" && <StatusBadge status="safe" label={t("status.safe")} />}
                {section.tone === "caution" && <StatusBadge status="caution" label={t("status.caution")} />}
              </div>
            </CardHeader>
            <CardContent>
              <p className="break-long-word text-[15px] leading-6 text-muted-foreground">{section.body}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Helpful Contextual Links */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <Link
              href={localeHref(locale, "/data/")}
              className="inline-flex items-center gap-1.5 text-brand hover:underline"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("nav.openData")}</span>
            </Link>
            <Link href={localeHref(locale, "/screener/")} className="text-brand hover:underline">
              {t("nav.screener")}
            </Link>
            <Link href={localeHref(locale, "/tco-calculator/")} className="text-brand hover:underline">
              {t("nav.tco")}
            </Link>
            <Link href={localeHref(locale, "/migration/")} className="text-brand hover:underline">
              {t("nav.migration")}
            </Link>
          </div>
          <span className="text-xs text-muted-foreground">{t("legal.contact.emailLabel")}</span>
        </CardContent>
      </Card>
    </div>
  );
}
