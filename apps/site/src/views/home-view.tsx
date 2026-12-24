import type { Locale, NasModel } from "@homenas/catalog";
import Link from "next/link";
import {
  AllModelsDirectory,
  BrandShowcaseCard,
  CountryShowcaseCard,
  ProductTile,
  SectionHeading,
  formatBaysBadge,
  type DirectoryTabGroup,
  type ImageStripItem,
} from "@/components/catalog";
import { HomeCarousels, type HomeCarouselGroup } from "@/features/home/HomeCarousels";
import { HomeQuickTcoWidget } from "@/features/home/HomeQuickTcoWidget";
import {
  brands,
  cpuProfileById,
  curatedVsItems,
  getBrandsByCountry,
  getCountryCodes,
  getNasModelById,
  getNasModelsByBrand,
  nasModels,
} from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText } from "@/lib/i18n";
import { getNasImage } from "@/lib/media";

export interface HomeViewProps {
  readonly locale: Locale;
}

interface HomeSectionCopy {
  readonly popular4Bay: string;
  readonly quicksync4k: string;
  readonly openAllFlash: string;
  readonly browseByBrand: string;
  readonly browseByCountry: string;
  readonly popularMatchups: string;
  readonly allModelsTitle: string;
  readonly showMore: string;
  readonly tab4Bay: string;
  readonly tab2Bay: string;
  readonly tab6Plus: string;
  readonly tabAllFlash: string;
  readonly tabRackmount: string;
}

const HOME_COPY: Readonly<Record<Locale, HomeSectionCopy>> = {
  en: {
    popular4Bay: "Popular 4-Bay NAS",
    quicksync4k: "4K QuickSync Transcode Picks",
    openAllFlash: "Open-Policy & All-Flash NAS",
    browseByBrand: "Browse by Brand",
    browseByCountry: "Browse by Country",
    popularMatchups: "Popular Head-to-Head Matchups",
    allModelsTitle: "All NAS Models",
    showMore: "Show more",
    tab4Bay: "4-Bay",
    tab2Bay: "2-Bay",
    tab6Plus: "6+ Bay",
    tabAllFlash: "All-Flash",
    tabRackmount: "Rackmount",
  },
  de: {
    popular4Bay: "Beliebte 4-Bay-NAS",
    quicksync4k: "4K-QuickSync-Transcoding-Empfehlungen",
    openAllFlash: "Offene Politik & All-Flash-NAS",
    browseByBrand: "Nach Marke entdecken",
    browseByCountry: "Nach Land entdecken",
    popularMatchups: "Beliebte Direktvergleiche",
    allModelsTitle: "Alle NAS-Modelle",
    showMore: "Mehr anzeigen",
    tab4Bay: "4-Bay",
    tab2Bay: "2-Bay",
    tab6Plus: "6+ Bay",
    tabAllFlash: "All-Flash",
    tabRackmount: "Rackmount",
  },
  ja: {
    popular4Bay: "定番4ベイNAS",
    quicksync4k: "4K QuickSync ハードウェア変換対応",
    openAllFlash: "HDD制限なし・オールフラッシュNAS",
    browseByBrand: "メーカー別に探す",
    browseByCountry: "国・地域別に探す",
    popularMatchups: "注目の機種比較",
    allModelsTitle: "全NASモデル一覧",
    showMore: "もっと見る",
    tab4Bay: "4ベイ",
    tab2Bay: "2ベイ",
    tab6Plus: "6ベイ以上",
    tabAllFlash: "オールフラッシュ",
    tabRackmount: "ラックマウント",
  },
  fr: {
    popular4Bay: "NAS 4 baies populaires",
    quicksync4k: "Sélection transcodage 4K QuickSync",
    openAllFlash: "NAS ouverts & Tout-Flash",
    browseByBrand: "Parcourir par marque",
    browseByCountry: "Parcourir par pays",
    popularMatchups: "Comparatifs populaires",
    allModelsTitle: "Tous les modèles NAS",
    showMore: "Voir plus",
    tab4Bay: "4 baies",
    tab2Bay: "2 baies",
    tab6Plus: "6+ baies",
    tabAllFlash: "Tout-Flash",
    tabRackmount: "Rack",
  },
  es: {
    popular4Bay: "NAS de 4 bahías populares",
    quicksync4k: "Selección 4K QuickSync",
    openAllFlash: "Política abierta y All-Flash",
    browseByBrand: "Explorar por marca",
    browseByCountry: "Explorar por país",
    popularMatchups: "Comparativas populares",
    allModelsTitle: "Todos los modelos NAS",
    showMore: "Mostrar más",
    tab4Bay: "4 bahías",
    tab2Bay: "2 bahías",
    tab6Plus: "6+ bahías",
    tabAllFlash: "All-Flash",
    tabRackmount: "Rack",
  },
  zh: {
    popular4Bay: "热门 4 盘位 NAS",
    quicksync4k: "4K 核显硬解精选",
    openAllFlash: "无盘锁与全闪 NAS",
    browseByBrand: "按品牌浏览",
    browseByCountry: "按国家/地区浏览",
    popularMatchups: "热门双机对比",
    allModelsTitle: "全部 NAS 型号索引",
    showMore: "展开更多",
    tab4Bay: "4 盘位",
    tab2Bay: "2 盘位",
    tab6Plus: "6 盘位+",
    tabAllFlash: "全闪 NVMe",
    tabRackmount: "机架式",
  },
};

const POPULAR_4BAY_PRIORITY: readonly string[] = [
  "synology-ds925-plus",
  "ugreen-dxp4800-plus",
  "terramaster-f4-424-pro",
  "qnap-ts-464",
  "asustor-lockerstor-4-gen2-as6704t",
  "ubiquiti-unas-4",
  "synology-ds923-plus",
  "synology-ds423-plus",
  "ugreen-dxp4800",
  "asustor-nimbustor-4-gen2-as5404t",
];

const QUICKSYNC_4K_PRIORITY: readonly string[] = [
  "ugreen-dxp4800-plus",
  "terramaster-f4-424-pro",
  "qnap-ts-464",
  "synology-ds423-plus",
  "asustor-lockerstor-4-gen2-as6704t",
  "ugreen-dxp6800-pro",
  "terramaster-f6-424-max",
  "ugreen-dxp2800",
  "qnap-ts-664",
  "aoostar-wtr-pro-n150",
];

const OPEN_ALLFLASH_PRIORITY: readonly string[] = [
  "ugreen-dxp480t-plus",
  "asustor-flashstor-6-fs6706t",
  "terramaster-f8-ssd-plus",
  "qnap-tbs-h574tx",
  "asustor-flashstor-12-pro-fs6712x",
  "beelink-me-mini",
  "ugreen-dxp4800-plus",
  "terramaster-f4-424-pro",
  "asustor-lockerstor-4-gen3-as6804t",
  "ubiquiti-unas-pro",
];

function rankWithPhotoFirst(models: readonly NasModel[], priorityIds: readonly string[]): readonly NasModel[] {
  const priorityMap = new Map(priorityIds.map((id, idx) => [id, idx]));
  return models.slice().sort((a, b) => {
    const aImg = getNasImage(a.id) !== null ? 0 : 1;
    const bImg = getNasImage(b.id) !== null ? 0 : 1;
    if (aImg !== bImg) {
      return aImg - bImg;
    }
    const aPri = priorityMap.get(a.id) ?? 999;
    const bPri = priorityMap.get(b.id) ?? 999;
    if (aPri !== bPri) {
      return aPri - bPri;
    }
    const aCur = a.status === "current" ? 0 : 1;
    const bCur = b.status === "current" ? 0 : 1;
    if (aCur !== bCur) {
      return aCur - bCur;
    }
    return b.release_year - a.release_year || a.full_name.localeCompare(b.full_name);
  });
}

function pickCountryShowcaseStrip(countryCode: string): readonly ImageStripItem[] {
  const countryBrands = getBrandsByCountry(countryCode);
  const picked: NasModel[] = [];
  const usedIds = new Set<string>();

  // First pass: one model per brand, preferring real photography and current status
  for (const brand of countryBrands) {
    const best = getNasModelsByBrand(brand.id)
      .slice()
      .sort((a, b) => {
        const aImg = getNasImage(a.id) !== null ? 0 : 1;
        const bImg = getNasImage(b.id) !== null ? 0 : 1;
        if (aImg !== bImg) {
          return aImg - bImg;
        }
        return b.release_year - a.release_year;
      })[0];
    if (best !== undefined && !usedIds.has(best.id)) {
      picked.push(best);
      usedIds.add(best.id);
    }
    if (picked.length >= 3) {
      break;
    }
  }

  // Second pass: fill up to 3 items from all models in the country
  if (picked.length < 3) {
    const allCountryModels = countryBrands
      .flatMap((brand) => getNasModelsByBrand(brand.id))
      .sort((a, b) => {
        const aImg = getNasImage(a.id) !== null ? 0 : 1;
        const bImg = getNasImage(b.id) !== null ? 0 : 1;
        if (aImg !== bImg) {
          return aImg - bImg;
        }
        return b.release_year - a.release_year;
      });
    for (const model of allCountryModels) {
      if (!usedIds.has(model.id)) {
        picked.push(model);
        usedIds.add(model.id);
      }
      if (picked.length >= 3) {
        break;
      }
    }
  }

  return picked.map((nas) => ({
    id: nas.id,
    image: getNasImage(nas.id),
    label: nas.model_name,
  }));
}

export function HomeView({ locale }: HomeViewProps) {
  const t = createTranslator(locale);
  const copy = HOME_COPY[locale];

  // Carousel 1: Popular 4-Bay NAS
  const popular4Bay = rankWithPhotoFirst(
    nasModels.filter((n) => n.bays_35_sata === 4),
    POPULAR_4BAY_PRIORITY,
  ).slice(0, 10);

  // Carousel 2: 4K QuickSync Transcode Picks
  const quicksync4k = rankWithPhotoFirst(
    nasModels.filter((n) => {
      const cpu = cpuProfileById.get(n.cpu_id);
      return cpu !== undefined && cpu.has_igpu && cpu.est_4k_streams >= 1;
    }),
    QUICKSYNC_4K_PRIORITY,
  ).slice(0, 10);

  // Carousel 3: Open-Policy & All-Flash NAS
  const openAllFlash = rankWithPhotoFirst(
    nasModels.filter(
      (n) =>
        n.sata_drive_lock_policy === "open" &&
        (n.m2_drive_lock_policy === "open" || n.m2_drive_lock_policy === "not_applicable"),
    ),
    OPEN_ALLFLASH_PRIORITY,
  ).slice(0, 10);

  const carouselGroups: readonly HomeCarouselGroup[] = [
    {
      id: "popular-4-bay",
      title: copy.popular4Bay,
      seeAllHref: localeHref(locale, "/nas/?bays=4"),
      items: popular4Bay,
      badgeMode: "lan10g",
    },
    {
      id: "4k-quicksync",
      title: copy.quicksync4k,
      seeAllHref: localeHref(locale, "/nas/?transcode=igpu"),
      items: quicksync4k,
      badgeMode: "av1",
    },
    {
      id: "open-all-flash",
      title: copy.openAllFlash,
      seeAllHref: localeHref(locale, "/nas/?noLock=1"),
      items: openAllFlash,
      badgeMode: "allFlash",
    },
  ];

  // Browse by Brand (top 8 brands by model count)
  const topBrands = brands
    .slice()
    .sort((a, b) => getNasModelsByBrand(b.id).length - getNasModelsByBrand(a.id).length || a.name.localeCompare(b.name))
    .slice(0, 8);

  // Browse by Country (sorted by total models desc)
  const countryEntries = getCountryCodes()
    .map((upperCode) => {
      const countryBrands = getBrandsByCountry(upperCode);
      const modelCount = countryBrands.reduce((sum, b) => sum + getNasModelsByBrand(b.id).length, 0);
      return {
        upperCode,
        lowerCode: upperCode.toLowerCase(),
        countryName: t(`countries.${upperCode}`),
        brandNames: countryBrands.map((b) => b.name),
        modelCount,
        showcaseItems: pickCountryShowcaseStrip(upperCode),
      };
    })
    .filter((entry) => entry.modelCount > 0)
    .sort((a, b) => b.modelCount - a.modelCount || a.countryName.localeCompare(b.countryName))
    .slice(0, 8);

  // Popular Head-to-Head Matchups (top 6 curated pairs)
  const featuredVs = curatedVsItems
    .map((item) => ({
      item,
      nasA: getNasModelById(item.nas_a_id),
      nasB: getNasModelById(item.nas_b_id),
    }))
    .filter(
      (entry): entry is { item: (typeof curatedVsItems)[number]; nasA: NasModel; nasB: NasModel } =>
        entry.nasA !== undefined && entry.nasB !== undefined,
    )
    .slice(0, 6);

  // Bottom SEO Directory: All NAS Models grouped by 5 tabs
  const toDirectoryLink = (nas: NasModel) => ({
    id: nas.id,
    name: nas.full_name,
    meta: `${formatBaysBadge(nas, locale)} · ${String(nas.max_native_lan_gbps)}GbE`,
    href: localeHref(locale, `/nas/${nas.id}/`),
  });

  const sortedAll = nasModels.slice().sort((a, b) => a.full_name.localeCompare(b.full_name));

  const directoryGroups: readonly DirectoryTabGroup[] = [
    {
      id: "4-bay",
      label: copy.tab4Bay,
      items: sortedAll.filter((n) => n.bays_35_sata === 4).map(toDirectoryLink),
    },
    {
      id: "2-bay",
      label: copy.tab2Bay,
      items: sortedAll.filter((n) => n.bays_35_sata === 2).map(toDirectoryLink),
    },
    {
      id: "6-plus-bay",
      label: copy.tab6Plus,
      items: sortedAll.filter((n) => n.bays_35_sata + n.bays_25_dedicated >= 6).map(toDirectoryLink),
    },
    {
      id: "all-flash",
      label: copy.tabAllFlash,
      items: sortedAll
        .filter((n) => n.form_factor === "all_flash" || (n.bays_35_sata === 0 && n.bays_25_dedicated === 0))
        .map(toDirectoryLink),
    },
    {
      id: "rackmount",
      label: copy.tabRackmount,
      items: sortedAll.filter((n) => n.form_factor.startsWith("rackmount")).map(toDirectoryLink),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="flex flex-col gap-10 pb-6">
      {/* Block 1: Quick 3-Year NAS TCO & Pitfall Check (GolfSimWiki benchmark) */}
      <HomeQuickTcoWidget locale={locale} />

      {/* Blocks 2–4: 3 Horizontal 5-Card Real-Photo Carousels (grinderwiki benchmark) */}
      <HomeCarousels locale={locale} groups={carouselGroups} />

      {/* Browse by Brand (4-column BrandShowcaseCard grid) */}
      <section aria-labelledby="home-brands-heading" className="flex flex-col gap-4">
        <SectionHeading id="home-brands-heading" title={copy.browseByBrand} href={localeHref(locale, "/brands/")} />
        <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {topBrands.map((brand) => (
            <BrandShowcaseCard
              key={brand.id}
              brand={brand}
              locale={locale}
              products={getNasModelsByBrand(brand.id)}
              headingLevel="h3"
            />
          ))}
        </div>
      </section>

      {/* Browse by Country (4-column CountryShowcaseCard grid) */}
      <section aria-labelledby="home-countries-heading" className="flex flex-col gap-4">
        <SectionHeading
          id="home-countries-heading"
          title={copy.browseByCountry}
          href={localeHref(locale, "/countries/")}
        />
        <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {countryEntries.map((entry) => (
            <CountryShowcaseCard
              key={entry.upperCode}
              countryCode={entry.upperCode}
              countryName={entry.countryName}
              href={localeHref(locale, `/countries/${entry.lowerCode}/`)}
              modelCount={entry.modelCount}
              brandNames={entry.brandNames}
              showcaseItems={entry.showcaseItems}
              subtitle={`${t("brands.modelCount", { count: entry.modelCount })} · ${entry.brandNames.join(", ")}`}
              headingLevel="h3"
            />
          ))}
        </div>
      </section>

      {/* Popular Head-to-Head Matchups (3-column dual-photo comparison cards) */}
      <section aria-labelledby="home-matchups-heading" className="flex flex-col gap-4">
        <SectionHeading
          id="home-matchups-heading"
          title={copy.popularMatchups}
          href={localeHref(locale, "/compare/")}
        />
        <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {featuredVs.map(({ item, nasA, nasB }) => {
            const title = pickLocalizedText(item.titles, locale);
            const caption = `${formatBaysBadge(nasA, locale)} ${String(nasA.max_native_lan_gbps)}GbE · ${formatBaysBadge(nasB, locale)} ${String(nasB.max_native_lan_gbps)}GbE`;
            return (
              <article key={item.slug} className="group relative">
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

      {/* Bottom SEO Full-Model Directory (6 columns, 5 tabs, 17 shown + Show more) */}
      <AllModelsDirectory
        title={copy.allModelsTitle}
        groups={directoryGroups}
        showMoreLabel={copy.showMore}
        className="border-t border-border pt-10"
      />
    </div>
  );
}
