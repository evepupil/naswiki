import type {
  AffiliateNetwork,
  Brand,
  MarketRegion,
  NasModel,
  RefHdd,
  RetailerTemplate,
  RetailerTier,
  RetailersConfig,
} from "@homenas/catalog";
import { classifyDriveRecordingRisk } from "../tco/capacity-tib.js";

export const AFFILIATE_LINK_REL = "sponsored nofollow noopener" as const;

export type AccessoryPartCategory = "hdd" | "nvme" | "ram" | "ups";

export interface RoutedAffiliateOffer {
  readonly retailerId: string;
  readonly retailerName: string;
  readonly tier: RetailerTier;
  readonly network: AffiliateNetwork;
  readonly programId: string | null;
  readonly region: MarketRegion;
  readonly commissionRangePct: string;
  readonly cookieDays: number;
  readonly isHighCommissionDirect: boolean;
  readonly url: string;
  readonly searchQuery: string;
  readonly rel: typeof AFFILIATE_LINK_REL;
  readonly target: "_blank";
  readonly brandMismatchGuardApplied: boolean;
}

export interface OpenAlternativeRecommendation {
  readonly nasId: string;
  readonly fullName: string;
  readonly brandId: string;
  readonly brandName: string;
  readonly bays: number;
  readonly lanGbps: number;
  readonly reasonKey: "buy.altReasonOpenBays";
  readonly reasonParams: {
    readonly bays: number;
    readonly brand: string;
    readonly lanGbps: number;
  };
  readonly reason: string;
  readonly primaryOffer: RoutedAffiliateOffer | null;
}

export interface NasRouteResult {
  readonly nasId: string;
  readonly region: MarketRegion;
  readonly chassisOffers: readonly RoutedAffiliateOffer[];
  readonly openAlternatives: readonly OpenAlternativeRecommendation[];
}

export interface AccessoryOfferInput {
  readonly category: AccessoryPartCategory;
  readonly brand: string;
  readonly label: string;
  readonly modelCode: string;
  readonly affiliateBrandKey?: string | null;
  readonly isRaidSafe?: boolean;
}

export interface AccessoryRouteResult {
  readonly category: AccessoryPartCategory;
  readonly label: string;
  readonly region: MarketRegion;
  readonly suppressedForSafety: boolean;
  readonly suppressionReason: string | null;
  readonly offers: readonly RoutedAffiliateOffer[];
}

export interface ProductPageRouteResult {
  readonly nasRoute: NasRouteResult;
  readonly accessoryRoutes: readonly AccessoryRouteResult[];
}

export interface AffiliateRouteOptions {
  readonly envTags?: Readonly<Record<string, string | undefined>>;
  readonly catalogModels?: readonly NasModel[];
  readonly brandsById?: ReadonlyMap<string, Brand>;
  readonly maxAlternatives?: number;
}

const MULTI_CATEGORY_BRANDS_NEEDING_NAS_GUARD = new Set(["ugreen", "beelink", "minisforum", "ubiquiti", "buffalo"]);

function isRakutenRetailer(retailer: RetailerTemplate): boolean {
  const idLower = retailer.id.toLowerCase();
  const nameLower = retailer.name.toLowerCase();
  const templateLower = retailer.search_url_template.toLowerCase();
  return (
    idLower.includes("rakuten") ||
    nameLower.includes("rakuten") ||
    nameLower.includes("楽天") ||
    nameLower.includes("乐天") ||
    templateLower.includes("rakuten") ||
    retailer.domains.some((d) => d.toLowerCase().includes("rakuten"))
  );
}

function isRetailerAllowedInRegion(retailer: RetailerTemplate, region: MarketRegion): boolean {
  if (!retailer.regions.includes(region)) {
    return false;
  }
  // Hard policy: Japan region strictly bans Rakuten due to JPY 1,000 commission cap.
  if (region === "JP" && isRakutenRetailer(retailer)) {
    return false;
  }
  return true;
}

function resolveRegionalTemplateUrl(retailer: RetailerTemplate, region: MarketRegion): string {
  if (retailer.id === "ugreen-direct-awin") {
    if (region === "JP") {
      return retailer.search_url_template.replace("nas.ugreen.com", "nas.ugreen.jp");
    }
    if (region === "UK") {
      return retailer.search_url_template.replace("nas.ugreen.com", "nas-uk.ugreen.com");
    }
    if (region === "DE" || region === "EU") {
      return retailer.search_url_template.replace("nas.ugreen.com", "nas-eu.ugreen.com");
    }
  }
  return retailer.search_url_template;
}

function buildGuardedNasSearchQuery(
  nas: NasModel,
  brandName: string,
): { readonly query: string; readonly guardApplied: boolean } {
  const fullNormalized = nas.full_name.trim();
  const lower = fullNormalized.toLowerCase();
  const brandLower = brandName.trim().toLowerCase();
  let query = lower.includes(brandLower) ? fullNormalized : `${brandName.trim()} ${fullNormalized}`;
  let guardApplied = !lower.includes(brandLower);

  // Prevent same-brand collision with phone chargers, cables, or mini PCs
  if (MULTI_CATEGORY_BRANDS_NEEDING_NAS_GUARD.has(nas.brand_id) && !query.toLowerCase().includes("nas")) {
    query = `${query} NAS`;
    guardApplied = true;
  }

  return { query, guardApplied };
}

function buildGuardedAccessorySearchQuery(part: AccessoryOfferInput): {
  readonly query: string;
  readonly guardApplied: boolean;
} {
  const parts: string[] = [];
  const labelLower = part.label.toLowerCase();
  const brandTrim = part.brand.trim();
  const modelTrim = part.modelCode.trim();
  let guardApplied = false;

  if (brandTrim.length > 0 && !labelLower.includes(brandTrim.toLowerCase())) {
    parts.push(brandTrim);
    guardApplied = true;
  }
  parts.push(part.label.trim());
  if (modelTrim.length > 0 && !labelLower.includes(modelTrim.toLowerCase())) {
    parts.push(modelTrim);
    guardApplied = true;
  }

  return {
    query: parts.join(" ").replace(/\s+/g, " ").trim(),
    guardApplied,
  };
}

function buildOfferUrl(
  retailer: RetailerTemplate,
  region: MarketRegion,
  searchQuery: string,
  envTags?: Readonly<Record<string, string | undefined>>,
): string {
  const baseTemplate = resolveRegionalTemplateUrl(retailer, region);
  const encodedQuery = encodeURIComponent(searchQuery);
  const rawUrl = baseTemplate.replace("{query}", encodedQuery);
  const url = new URL(rawUrl);

  const paramName = retailer.affiliate_param_name;
  const envVar = retailer.affiliate_tag_env_var;
  if (paramName !== null && envVar !== null) {
    const tagValue = envTags?.[envVar];
    if (tagValue !== undefined && tagValue.trim().length > 0) {
      url.searchParams.set(paramName, tagValue.trim());
    }
  }

  return url.toString();
}

function isWdBrand(brand: string, affiliateBrandKey?: string | null): boolean {
  if (affiliateBrandKey === "wd_cj") {
    return true;
  }
  const lower = brand.trim().toLowerCase();
  return lower.includes("western digital") || lower === "wd";
}

function toRoutedOffer(
  retailer: RetailerTemplate,
  region: MarketRegion,
  searchQuery: string,
  brandMismatchGuardApplied: boolean,
  envTags?: Readonly<Record<string, string | undefined>>,
): RoutedAffiliateOffer {
  return {
    retailerId: retailer.id,
    retailerName: retailer.name,
    tier: retailer.tier,
    network: retailer.network,
    programId: retailer.program_id,
    region,
    commissionRangePct: retailer.commission_range_pct,
    cookieDays: retailer.cookie_days,
    isHighCommissionDirect: retailer.tier === "nas_direct_high_comm" || retailer.tier === "accessory_high_comm",
    url: buildOfferUrl(retailer, region, searchQuery, envTags),
    searchQuery,
    rel: AFFILIATE_LINK_REL,
    target: "_blank",
    brandMismatchGuardApplied,
  };
}

/**
 * Routes regional purchase exits for a NAS model: prioritizes high-commission direct
 * storefronts (UGREEN Awin/Impact, TerraMaster GoAffPro, ZimaSpace Awin), falls back to
 * regional retailers (Amazon/Adorama/Alternate.de), enforces JP Rakuten block, and offers
 * restrained same-bay open-freedom alternatives on retailer-only brands.
 */
export function routeNasOffers(
  nas: NasModel,
  brand: Brand,
  retailersConfig: RetailersConfig,
  region: MarketRegion,
  options: AffiliateRouteOptions = {},
): NasRouteResult {
  const { query, guardApplied } = buildGuardedNasSearchQuery(nas, brand.name);

  const eligible = retailersConfig.retailers.filter(
    (retailer) =>
      isRetailerAllowedInRegion(retailer, region) &&
      retailer.part_categories.includes("nas") &&
      (retailer.tier === "regional_retailer" ||
        (retailer.tier === "nas_direct_high_comm" && retailer.brand_ids.includes(nas.brand_id))),
  );

  eligible.sort((a, b) => {
    const aDirect = a.tier === "nas_direct_high_comm" ? 0 : 1;
    const bDirect = b.tier === "nas_direct_high_comm" ? 0 : 1;
    if (aDirect !== bDirect) {
      return aDirect - bDirect;
    }
    if (a.priority !== b.priority) {
      return a.priority - b.priority;
    }
    return a.id.localeCompare(b.id);
  });

  const chassisOffers = eligible.map((retailer) =>
    toRoutedOffer(retailer, region, query, guardApplied, options.envTags),
  );

  const openAlternatives: OpenAlternativeRecommendation[] = [];
  if (
    brand.affiliate_program === "retailer_only" &&
    options.catalogModels !== undefined &&
    options.catalogModels.length > 0
  ) {
    const maxAlternatives = options.maxAlternatives ?? 2;
    const targetBays = nas.bays_35_sata + nas.bays_25_dedicated;
    const directBrandIds = new Set(
      retailersConfig.retailers
        .filter((r) => r.tier === "nas_direct_high_comm" && isRetailerAllowedInRegion(r, region))
        .flatMap((r) => r.brand_ids),
    );

    const candidateAlts = options.catalogModels
      .filter(
        (candidate) =>
          candidate.id !== nas.id &&
          candidate.status === "current" &&
          candidate.bays_35_sata + candidate.bays_25_dedicated === targetBays &&
          candidate.sata_drive_lock_policy === "open" &&
          candidate.m2_drive_lock_policy === "open" &&
          directBrandIds.has(candidate.brand_id),
      )
      .sort((a, b) => b.max_native_lan_gbps - a.max_native_lan_gbps || a.id.localeCompare(b.id))
      .slice(0, maxAlternatives);

    for (const alt of candidateAlts) {
      const altBrand = options.brandsById?.get(alt.brand_id);
      const altBrandName = altBrand?.name ?? alt.brand_id;
      const altQuery = buildGuardedNasSearchQuery(alt, altBrandName);
      const altDirectRetailer = retailersConfig.retailers
        .filter(
          (r) =>
            r.tier === "nas_direct_high_comm" &&
            r.brand_ids.includes(alt.brand_id) &&
            isRetailerAllowedInRegion(r, region),
        )
        .sort((a, b) => a.priority - b.priority)[0];

      const primaryOffer =
        altDirectRetailer !== undefined
          ? toRoutedOffer(altDirectRetailer, region, altQuery.query, altQuery.guardApplied, options.envTags)
          : null;

      openAlternatives.push({
        nasId: alt.id,
        fullName: alt.full_name,
        brandId: alt.brand_id,
        brandName: altBrandName,
        bays: targetBays,
        lanGbps: alt.max_native_lan_gbps,
        reasonKey: "buy.altReasonOpenBays",
        reasonParams: {
          bays: targetBays,
          brand: altBrandName,
          lanGbps: alt.max_native_lan_gbps,
        },
        reason: `Same ${String(targetBays)}-bay class with open SATA & M.2 drive pools, ${String(alt.max_native_lan_gbps)}GbE LAN, and third-party OS support.`,
        primaryOffer,
      });
    }
  }

  return {
    nasId: nas.id,
    region,
    chassisOffers,
    openAlternatives,
  };
}

/**
 * Routes regional purchase exits for NAS accessories (HDDs, NVMe, RAM, UPS).
 * Prioritizes Western Digital Official CJ Affiliate for safe CMR WD Red Plus/Pro drives,
 * suppresses unsafe SMR drives from monetization, and bans Rakuten in JP.
 */
export function routeAccessoryOffers(
  part: AccessoryOfferInput,
  retailersConfig: RetailersConfig,
  region: MarketRegion,
  options: Pick<AffiliateRouteOptions, "envTags"> = {},
): AccessoryRouteResult {
  if (part.isRaidSafe === false) {
    return {
      category: part.category,
      label: part.label,
      region,
      suppressedForSafety: true,
      suppressionReason:
        "Affiliate links suppressed for non-RAID-safe / SMR drive to prevent steering users into array rebuild failures.",
      offers: [],
    };
  }

  const { query, guardApplied } = buildGuardedAccessorySearchQuery(part);
  const wdEligible = isWdBrand(part.brand, part.affiliateBrandKey);

  const eligible = retailersConfig.retailers.filter((retailer) => {
    if (!isRetailerAllowedInRegion(retailer, region)) {
      return false;
    }
    if (!retailer.part_categories.includes(part.category)) {
      return false;
    }
    if (retailer.tier === "accessory_high_comm") {
      return retailer.id === "wd-official-cj" ? wdEligible : true;
    }
    return retailer.tier === "regional_retailer";
  });

  eligible.sort((a, b) => {
    const aHigh = a.tier === "accessory_high_comm" ? 0 : 1;
    const bHigh = b.tier === "accessory_high_comm" ? 0 : 1;
    if (aHigh !== bHigh) {
      return aHigh - bHigh;
    }
    if (a.priority !== b.priority) {
      return a.priority - b.priority;
    }
    return a.id.localeCompare(b.id);
  });

  return {
    category: part.category,
    label: part.label,
    region,
    suppressedForSafety: false,
    suppressionReason: null,
    offers: eligible.map((retailer) => toRoutedOffer(retailer, region, query, guardApplied, options.envTags)),
  };
}

/**
 * Convenience helper for routing a catalog `RefHdd` record directly with automatic SMR suppression.
 */
export function routeHddOffers(
  hdd: RefHdd,
  retailersConfig: RetailersConfig,
  region: MarketRegion,
  options: Pick<AffiliateRouteOptions, "envTags"> = {},
): AccessoryRouteResult {
  const risk = classifyDriveRecordingRisk(hdd);
  return routeAccessoryOffers(
    {
      category: "hdd",
      brand: hdd.brand,
      label: `${hdd.brand} ${hdd.series} ${String(hdd.capacity_tb)}TB`,
      modelCode: hdd.model_code,
      affiliateBrandKey: hdd.affiliate_brand_key,
      isRaidSafe: risk.isRaidSafe,
    },
    retailersConfig,
    region,
    options,
  );
}

/**
 * Generates combined dual-tier offers (chassis + companion drives/accessories) for a single NAS page.
 */
export function routeProductPageOffers(params: {
  readonly nas: NasModel;
  readonly brand: Brand;
  readonly companionHdds: readonly RefHdd[];
  readonly retailersConfig: RetailersConfig;
  readonly region: MarketRegion;
  readonly options?: AffiliateRouteOptions;
}): ProductPageRouteResult {
  const nasRoute = routeNasOffers(params.nas, params.brand, params.retailersConfig, params.region, params.options);
  const accessoryRoutes = params.companionHdds.map((hdd) =>
    routeHddOffers(hdd, params.retailersConfig, params.region, params.options),
  );
  return {
    nasRoute,
    accessoryRoutes,
  };
}
