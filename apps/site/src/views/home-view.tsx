import {
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  BookOpen,
  Cpu,
  Database,
  HardDrive,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  StatusBadge,
} from "@/components/ui";
import {
  brands,
  curatedVsItems,
  getNasModelById,
  getNasModelsByBrand,
  guides,
  nasModels,
  refHdds,
} from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";

export interface HomeViewProps {
  readonly locale: Locale;
}

export function HomeView({ locale }: HomeViewProps) {
  const t = createTranslator(locale);

  const featuredVs = curatedVsItems.slice(0, 8);
  const sortedBrands = brands
    .slice()
    .sort((a, b) => getNasModelsByBrand(b.id).length - getNasModelsByBrand(a.id).length);

  const coreTools = [
    {
      id: "screener",
      href: localeHref(locale, "/screener/"),
      title: t("home.toolScreenerTitle"),
      desc: t("home.toolScreenerDesc"),
      cta: t("home.toolScreenerCta"),
      icon: SlidersHorizontal,
      featured: false,
    },
    {
      id: "tco",
      href: localeHref(locale, "/tco-calculator/"),
      title: t("home.toolTcoTitle"),
      desc: t("home.toolTcoDesc"),
      cta: t("home.toolTcoCta"),
      icon: BarChart3,
      featured: true,
    },
    {
      id: "migration",
      href: localeHref(locale, "/migration/"),
      title: t("home.toolMigrationTitle"),
      desc: t("home.toolMigrationDesc"),
      cta: t("home.toolMigrationCta"),
      icon: ArrowRightLeft,
      featured: false,
    },
  ] as const;

  const quickRequirements = [
    { label: t("home.quickBay2"), href: localeHref(locale, "/nas/?bays=2") },
    { label: t("home.quickBay4"), href: localeHref(locale, "/nas/?bays=4") },
    { label: t("home.quickBay6Plus"), href: localeHref(locale, "/nas/?bays=6") },
    { label: t("home.quickAllFlash"), href: localeHref(locale, "/nas/?bays=all_flash") },
    { label: t("home.quick4k"), href: localeHref(locale, "/screener/?s4k=2") },
    { label: t("home.quickNoLock"), href: localeHref(locale, "/screener/?dl=om") },
    { label: t("home.quick10g"), href: localeHref(locale, "/screener/?net=10g") },
    { label: t("home.quickEcc"), href: localeHref(locale, "/screener/?ecc=1") },
  ] as const;

  return (
    <div className="flex flex-col gap-8">
      {/* 1. Above-the-Fold Hero + Telemetry Strip */}
      <section aria-labelledby="home-hero-heading" className="flex flex-col gap-5">
        <Card variant="panel">
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">{t("home.eyebrow")}</Badge>
              <StatusBadge status="safe" label={t("home.statZeroAds")} />
              <Badge variant="caution" className="spec-mono">
                DSM 7.3+
              </Badge>
            </div>

            <h1
              id="home-hero-heading"
              className="mt-2 max-w-4xl text-[26px] leading-[32px] font-bold tracking-tight text-foreground sm:text-[32px] sm:leading-[38px]"
            >
              {t("home.title")}
            </h1>

            <p className="max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              {t("home.subtitle")}
            </p>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            {/* Core Stats Strip */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Link
                href={localeHref(locale, "/nas/")}
                className="group flex flex-col gap-1 rounded-[var(--radius-card)] border border-border bg-background/70 px-4 py-3 transition-colors duration-150 hover:border-brand"
              >
                <div className="flex items-center justify-between">
                  <span className="spec-mono text-2xl font-bold text-foreground">{nasModels.length}</span>
                  <Cpu
                    className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-brand"
                    aria-hidden="true"
                  />
                </div>
                <span className="text-xs text-muted-foreground">
                  {t("home.statModels", { count: nasModels.length })}
                </span>
              </Link>

              <Link
                href={localeHref(locale, "/brands/")}
                className="group flex flex-col gap-1 rounded-[var(--radius-card)] border border-border bg-background/70 px-4 py-3 transition-colors duration-150 hover:border-brand"
              >
                <div className="flex items-center justify-between">
                  <span className="spec-mono text-2xl font-bold text-foreground">{brands.length}</span>
                  <Scale
                    className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-brand"
                    aria-hidden="true"
                  />
                </div>
                <span className="text-xs text-muted-foreground">{t("nav.brands")}</span>
              </Link>

              <Link
                href={localeHref(locale, "/drives/")}
                className="group flex flex-col gap-1 rounded-[var(--radius-card)] border border-border bg-background/70 px-4 py-3 transition-colors duration-150 hover:border-brand"
              >
                <div className="flex items-center justify-between">
                  <span className="spec-mono text-2xl font-bold text-foreground">{refHdds.length}</span>
                  <HardDrive
                    className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-brand"
                    aria-hidden="true"
                  />
                </div>
                <span className="text-xs text-muted-foreground">{t("home.statDrives", { count: refHdds.length })}</span>
              </Link>

              <Link
                href={localeHref(locale, "/data/")}
                className="group flex flex-col gap-1 rounded-[var(--radius-card)] border border-border bg-background/70 px-4 py-3 transition-colors duration-150 hover:border-brand"
              >
                <div className="flex items-center justify-between">
                  <span className="spec-mono text-2xl font-bold text-foreground">6</span>
                  <Database
                    className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-brand"
                    aria-hidden="true"
                  />
                </div>
                <span className="text-xs text-muted-foreground">
                  {t("home.statLocales")} · {t("nav.openData")}
                </span>
              </Link>
            </div>

            {/* 3 Core Interactive Workbenches */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[18px] leading-[24px] font-semibold text-foreground">{t("home.toolsHeading")}</h2>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-safe-fg" aria-hidden="true" />
                  <span>{t("home.toolsSubheading")}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {coreTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <Link
                      key={tool.id}
                      href={tool.href}
                      className="group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <Card
                        variant="interactive"
                        className={
                          tool.featured
                            ? "flex h-full flex-col justify-between border-brand/70 bg-brand/[0.03]"
                            : "flex h-full flex-col justify-between"
                        }
                      >
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={
                                tool.featured
                                  ? "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground"
                                  : "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-brand"
                              }
                            >
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <Badge variant={tool.featured ? "brand" : "neutral"}>0ms</Badge>
                          </div>
                          <CardTitle className="mt-2 text-[16px] leading-[22px] group-hover:text-brand">
                            {tool.title}
                          </CardTitle>
                          <CardDescription className="text-xs leading-5">{tool.desc}</CardDescription>
                        </CardHeader>
                        <CardFooter className="border-t-0 pt-2 pb-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
                            <span>{tool.cta}</span>
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </CardFooter>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 2. Jump by Requirement + 15 Brands Quick Entry */}
      <section aria-labelledby="home-quick-heading" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle id="home-quick-heading" className="text-[16px] leading-[22px]">
              {t("home.quickFiltersHeading")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {quickRequirements.map((req) => (
              <Link
                key={req.label}
                href={req.href}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:border-brand hover:text-brand"
              >
                <span>{req.label}</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-[16px] leading-[22px]">
                {t("home.quickBrandsLabel")} ({brands.length})
              </CardTitle>
              <Link href={localeHref(locale, "/brands/")} className="text-xs font-medium text-brand hover:underline">
                {t("nav.brands")} →
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {sortedBrands.map((brand) => {
              const count = getNasModelsByBrand(brand.id).length;
              return (
                <Link
                  key={brand.id}
                  href={localeHref(locale, `/brands/${brand.id}/`)}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:border-brand hover:text-brand"
                >
                  <span>{brand.name}</span>
                  <span className="spec-mono rounded-full bg-secondary px-1.5 py-0.2 text-[11px] text-muted-foreground">
                    {count}
                  </span>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </section>

      {/* 3. Featured Pitfall Matchups (A vs B) */}
      <section aria-labelledby="home-matchups-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="home-matchups-heading"
              className="text-[20px] leading-[26px] font-bold tracking-tight text-foreground"
            >
              {t("home.matchupsHeading")}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{t("home.matchupsSubheading")}</p>
          </div>
          <Link
            href={localeHref(locale, "/compare/")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
          >
            <span>{t("home.matchupsViewAll")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featuredVs.map((item) => {
            const nasA = getNasModelById(item.nas_a_id);
            const nasB = getNasModelById(item.nas_b_id);
            const title = pickLocalizedText(item.titles, locale);
            const summary = pickLocalizedText(item.summaries, locale);

            return (
              <Card key={item.slug} variant="interactive" className="flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="neutral" className="text-[11px]">
                      VS
                    </Badge>
                    {nasA !== undefined && nasB !== undefined && (
                      <span className="spec-mono text-[11px] text-muted-foreground">
                        {nasA.bays_35_sata}-Bay / {nasB.bays_35_sata}-Bay
                      </span>
                    )}
                  </div>
                  <CardTitle className="mt-1 line-clamp-2 text-[15px] leading-[21px]">
                    <Link href={localeHref(locale, `/vs/${item.slug}/`)} className="hover:text-brand hover:underline">
                      {title}
                    </Link>
                  </CardTitle>
                  <CardDescription className="line-clamp-3 text-xs leading-5">{summary}</CardDescription>
                </CardHeader>

                <CardFooter className="flex items-center justify-between gap-2 pt-2.5 pb-3 text-xs">
                  <Link
                    href={localeHref(locale, `/vs/${item.slug}/`)}
                    className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                  >
                    <span>{t("nav.compare")}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href={localeHref(locale, `/tco-calculator/?a=${item.nas_a_id}&b=${item.nas_b_id}`)}
                    className="text-muted-foreground hover:text-brand hover:underline"
                  >
                    {t("nav.tco")}
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 4. Practical Storage Guides + Open Data Entry */}
      <section aria-labelledby="home-guides-heading" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="home-guides-heading"
                className="text-[20px] leading-[26px] font-bold tracking-tight text-foreground"
              >
                {t("guides.title")}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">{t("guides.subtitle")}</p>
            </div>
            <Link
              href={localeHref(locale, "/guides/")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
            >
              <span>{t("guides.backToGuides")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {guides.map((guide) => (
              <Link key={guide.slug} href={localeHref(locale, `/guides/${guide.slug}/`)} className="group">
                <Card variant="interactive" className="flex h-full flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <BookOpen className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                        <span className="spec-mono">{guide.reading_time_min} min</span>
                      </span>
                      <span className="spec-mono text-[11px] text-muted-foreground">{guide.updated_at}</span>
                    </div>
                    <CardTitle className="mt-1 line-clamp-2 text-[15px] leading-[21px] group-hover:text-brand">
                      {pickLocalizedText(guide.titles, locale)}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 text-xs leading-5">
                      {pickLocalizedText(guide.summaries, locale)}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="border-t-0 pt-1 pb-3.5">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                      <span>{t("guides.readGuide")}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </CardFooter>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Open Hardware Dataset Card */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="hidden lg:block">
            <h2 className="text-[20px] leading-[26px] font-bold tracking-tight text-foreground">
              {t("home.openDataHeading")}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{t("openData.datasetName")}</p>
          </div>

          <Card variant="panel" className="flex h-full flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
                  <Database className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="neutral" className="spec-mono text-[11px]">
                    MIT
                  </Badge>
                  <Badge variant="neutral" className="spec-mono text-[11px]">
                    CC-BY-4.0
                  </Badge>
                </div>
              </div>
              <CardTitle className="mt-2 text-[18px] leading-[24px]">{t("home.openDataHeading")}</CardTitle>
              <CardDescription className="text-sm leading-6">{t("home.openDataDesc")}</CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-2">
              <div className="spec-mono flex flex-col gap-1.5 rounded-[var(--radius-card)] border border-border bg-background/70 p-3 text-xs text-muted-foreground">
                <span>• nas-models.json / .csv ({nasModels.length})</span>
                <span>• hdd-cmr-smr.json ({refHdds.length})</span>
                <span>• drive-lock-history.json</span>
                <span>• m2-slots.json · llms.txt</span>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">{t("openData.cleanGuarantee")}</p>
            </CardContent>

            <CardFooter>
              <Link
                href={localeHref(locale, "/data/")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground shadow-[var(--shadow-pill)] transition-[filter] duration-150 hover:brightness-92"
              >
                <span>{t("home.openDataCta")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </CardFooter>
          </Card>
        </div>
      </section>
    </div>
  );
}
