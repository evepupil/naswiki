import type { NasModel } from "@homenas/catalog";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductTile, SectionHeading, formatBaysBadge } from "@/components/catalog";
import { DynamicCompareClient } from "@/features/dynamic-compare/DynamicCompareClient";
import { curatedVsItems, getNasModelById } from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";
import { buildPageMetadata } from "@/lib/metadata";

export function buildCompareMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/compare/",
    title: `${t("compare.title")} — ${t("site.name")}`,
    description: t("compare.subtitle"),
  });
}

export interface CompareViewProps {
  readonly locale: Locale;
}

export function CompareView({ locale }: CompareViewProps) {
  const t = createTranslator(locale);

  const validVsItems = curatedVsItems
    .map((item) => ({
      item,
      nasA: getNasModelById(item.nas_a_id),
      nasB: getNasModelById(item.nas_b_id),
    }))
    .filter(
      (entry): entry is { item: (typeof curatedVsItems)[number]; nasA: NasModel; nasB: NasModel } =>
        entry.nasA !== undefined && entry.nasB !== undefined,
    );

  return (
    <div className="flex flex-col gap-10 pb-8">
      {/* Page Header */}
      <header className="flex flex-col gap-1.5">
        <h1 className="break-long-word text-[26px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
          {t("compare.title")}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("compare.subtitle")}</p>
      </header>

      {/* Interactive 2-4 Model Dynamic Compare Workbench */}
      <DynamicCompareClient locale={locale} />

      {/* Curated Whitelist Matchups Directory */}
      <section aria-labelledby="curated-vs-heading" className="flex flex-col gap-5 border-t border-border pt-8">
        <SectionHeading id="curated-vs-heading" title={t("home.matchupsHeading")} />

        <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {validVsItems.map(({ item, nasA, nasB }) => {
            const title = pickLocalizedText(item.titles, locale);
            const caption = `${formatBaysBadge(nasA, locale)} ${String(nasA.max_native_lan_gbps)}GbE · ${formatBaysBadge(nasB, locale)} ${String(nasB.max_native_lan_gbps)}GbE`;
            return (
              <article key={item.slug} className="group relative flex flex-col">
                <div className="grid grid-cols-2 gap-0.5 overflow-hidden rounded-xl border border-border/60">
                  {[nasA, nasB].map((nas) => (
                    <ProductTile
                      key={nas.id}
                      image={getNasImage(nas.id)}
                      fit="contain"
                      alt=""
                      sizes="(min-width: 1024px) 180px, 45vw"
                      fallbackLabel={nas.model_name}
                      fallbackKind="nas"
                      className="aspect-square"
                      imageClassName="transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
                    />
                  ))}
                </div>
                <h3 className="mt-3 line-clamp-1 text-[15px] leading-5 font-medium text-foreground">
                  <Link
                    href={localeHref(locale, `/vs/${item.slug}/`)}
                    className="after:absolute after:inset-0 after:rounded-xl"
                  >
                    {title}
                  </Link>
                </h3>
                <p className="mt-0.5 truncate text-sm text-muted-foreground tabular-nums">{caption}</p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
