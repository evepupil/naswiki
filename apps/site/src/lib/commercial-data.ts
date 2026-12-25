import type { RetailersConfig } from "@homenas/catalog";
import retailersConfigRaw from "@/data/retailers-config.json";

/**
 * Commercial retailer routing templates kept strictly isolated from clean tool bundles.
 * Only commercial product/comparison components (`DualTierBuyCard`, `DriveBuyCard`, `VsPurchasePanel`)
 * may import this module.
 */
export const retailersConfig = retailersConfigRaw as unknown as RetailersConfig;
