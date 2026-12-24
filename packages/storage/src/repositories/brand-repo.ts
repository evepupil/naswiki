import { BrandSchema, type Brand } from "@homenas/catalog";
import type { SqliteDatabase } from "../db.js";

interface BrandRow {
  readonly id: string;
  readonly name: string;
  readonly country_code: string;
  readonly default_os: string;
  readonly scrape_tier: string;
  readonly official_url: string;
  readonly compat_api_url: string | null;
  readonly affiliate_program: string;
  readonly notes: string | null;
  readonly verified_date: string;
}

export function upsertBrands(db: SqliteDatabase, brands: readonly Brand[]): void {
  const stmt = db.prepare(`
    INSERT INTO brands (
      id, name, country_code, default_os, scrape_tier, official_url,
      compat_api_url, affiliate_program, notes, verified_date
    ) VALUES (
      @id, @name, @country_code, @default_os, @scrape_tier, @official_url,
      @compat_api_url, @affiliate_program, @notes, @verified_date
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      country_code = excluded.country_code,
      default_os = excluded.default_os,
      scrape_tier = excluded.scrape_tier,
      official_url = excluded.official_url,
      compat_api_url = excluded.compat_api_url,
      affiliate_program = excluded.affiliate_program,
      notes = excluded.notes,
      verified_date = excluded.verified_date
  `);

  for (const brand of brands) {
    stmt.run({
      id: brand.id,
      name: brand.name,
      country_code: brand.country_code,
      default_os: brand.default_os,
      scrape_tier: brand.scrape_tier,
      official_url: brand.official_url,
      compat_api_url: brand.compat_api_url,
      affiliate_program: brand.affiliate_program,
      notes: brand.notes,
      verified_date: brand.verified_date,
    });
  }
}

export function listBrands(db: SqliteDatabase): Brand[] {
  const rows = db.prepare("SELECT * FROM brands ORDER BY id ASC").all() as BrandRow[];
  return rows.map((row) => BrandSchema.parse(row));
}
