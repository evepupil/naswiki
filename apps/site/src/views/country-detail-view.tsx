import type { Metadata } from "next";
import { ChevronRight, Globe } from "lucide-react";
import Link from "next/link";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import {
  evaluateNasForComparison,
  formatBaysSummary,
  formatLanPorts,
  formatM2LockLabel,
  formatRamHeadline,
  formatSataLockLabel,
  getBrandDriveLockOverview,
} from "@/features/dynamic-compare/compare-helpers";
import { getBrandById, getBrandsByCountry, getNasModelsByBrand } from "@/lib/catalog-data";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildCountryDetailMetadata(locale: Locale, countryCode: string): Metadata {
  const t = createTranslator(locale);
  const upperCode = countryCode.toUpperCase();
  const lowerCode = upperCode.toLowerCase();
  const countryName = t(`countries.${upperCode}`);
  return buildPageMetadata({
    locale,
    pathname: `/countries/${lowerCode}/`,
    title: `${countryName} (${upperCode}) ${t("brands.title")} — ${t("site.name")}`,
    description: `${countryName} — ${t("countries.subtitle")}`,
  });
}

export interface CountryDetailViewProps {
  readonly locale: Locale;
  readonly countryCode: string;
}

export function CountryDetailView({ locale, countryCode }: CountryDetailViewProps) {
  const t = createTranslator(locale);
  const upperCode = countryCode.toUpperCase();
  const countryName = t(`countries.${upperCode}`);
  const countryBrands = getBrandsByCountry(upperCode);

  const models = countryBrands
    .flatMap((brand) => getNasModelsByBrand(brand.id))
    .sort((a, b) => b.release_year - a.release_year || a.full_name.localeCompare(b.full_name));

  return (
    <div className="flex flex-col gap-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href={localeHref(locale, "/")} className="hover:text-brand">
          {t("detail.breadcrumbHome")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href={localeHref(locale, "/countries/")} className="hover:text-brand">
          {t("nav.countries")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-foreground">{countryName}</span>
      </nav>

      {/* Country Header */}
      <Card variant="panel">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">
              <Globe className="h-3 w-3" aria-hidden="true" />
              <span className="spec-mono">{upperCode}</span>
            </Badge>
            <Badge variant="neutral" className="spec-mono">
              {countryBrands.length} {t("nav.brands")}
            </Badge>
            <Badge variant="neutral" className="spec-mono">
              {t("brands.modelCount", { count: models.length })}
            </Badge>
          </div>
          <h1 className="break-long-word mt-1 text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
            {countryName} — {t("brands.title")}
          </h1>
          <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("countries.subtitle")}</p>
        </CardHeader>
      </Card>

      {/* Brands Grid */}
      <section aria-labelledby="country-brands-heading" className="flex flex-col gap-4">
        <h2 id="country-brands-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
          {t("nav.brands")} ({countryBrands.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {countryBrands.map((brand) => {
            const brandModels = getNasModelsByBrand(brand.id);
            const lockOverview = getBrandDriveLockOverview(brandModels);
            return (
              <Link key={brand.id} href={localeHref(locale, `/brands/${brand.id}/`)} className="group block">
                <Card variant="interactive" className="h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="group-hover:text-brand">{brand.name}</CardTitle>
                      <Badge variant="neutral" className="spec-mono">
                        {t("brands.modelCount", { count: brandModels.length })}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs">
                      {t("brands.defaultOs")}: {brand.default_os}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    <StatusBadge
                      status={lockOverview.status}
                      label={`${t("catalog.colDriveLock")}: ${
                        lockOverview.status === "safe"
                          ? t("status.open")
                          : lockOverview.status === "caution"
                            ? t("status.conditional")
                            : t("status.locked")
                      }`}
                    />
                    {brand.notes !== null && (
                      <p className="line-clamp-2 text-xs text-muted-foreground">{brand.notes}</p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Country Models Table */}
      <section aria-labelledby="country-models-heading" className="flex flex-col gap-4">
        <h2 id="country-models-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
          {t("nav.catalog")} ({models.length})
        </h2>
        <Table stickyFirstCol>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>{t("catalog.colModel")}</TableHead>
              <TableHead>{t("catalog.filterBrand")}</TableHead>
              <TableHead>{t("catalog.colBays")}</TableHead>
              <TableHead>{t("catalog.colCpu")}</TableHead>
              <TableHead>{t("tco.rowSataLock")}</TableHead>
              <TableHead>{t("tco.rowM2Lock")}</TableHead>
              <TableHead>{t("catalog.colRam")}</TableHead>
              <TableHead>{t("catalog.colLan")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {models.map((nas) => {
              const brand = getBrandById(nas.brand_id);
              const evaluated = evaluateNasForComparison(nas);
              return (
                <TableRow key={nas.id}>
                  <TableCell className="min-w-[180px]">
                    <Link
                      href={localeHref(locale, `/nas/${nas.id}/`)}
                      className="font-semibold text-foreground hover:text-brand"
                    >
                      {nas.full_name}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {brand !== undefined ? (
                      <Link
                        href={localeHref(locale, `/brands/${brand.id}/`)}
                        className="text-xs font-medium text-brand hover:underline"
                      >
                        {brand.name}
                      </Link>
                    ) : (
                      nas.brand_id
                    )}
                  </TableCell>
                  <TableCell className="spec-mono whitespace-nowrap">{formatBaysSummary(nas)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {evaluated.transcode !== null ? (
                      <StatusBadge
                        status={evaluated.transcode.status}
                        striped={evaluated.transcode.status === "danger"}
                        label={
                          evaluated.transcode.hasIgpu
                            ? `~${String(evaluated.transcode.est4kStreams)}× 4K`
                            : t("status.blocked")
                        }
                      />
                    ) : (
                      nas.cpu_id
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={evaluated.driveLock.sata.status}
                      label={formatSataLockLabel(nas.sata_drive_lock_policy, t)}
                      striped={evaluated.driveLock.sata.status === "danger"}
                    />
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={evaluated.driveLock.m2.status}
                      label={formatM2LockLabel(nas.m2_drive_lock_policy, t)}
                      striped={evaluated.driveLock.m2.status === "danger"}
                    />
                  </TableCell>
                  <TableCell className="spec-mono whitespace-nowrap">{formatRamHeadline(nas)}</TableCell>
                  <TableCell className="spec-mono whitespace-nowrap">{formatLanPorts(nas)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
