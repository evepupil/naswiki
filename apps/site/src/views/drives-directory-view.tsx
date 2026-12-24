import { classifyDriveRecordingRisk } from "@homenas/nas-core";
import type { Metadata } from "next";
import { Badge, StatusBadge } from "@/components/ui";
import { DrivesDirectoryClient } from "@/features/nas-directory";
import { refHdds } from "@/lib/catalog-data";
import { createTranslator, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildDrivesDirectoryMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/drives/",
    title: `${t("catalog.drivesTitle")} — ${t("site.name")}`,
    description: t("catalog.drivesSubtitle"),
  });
}

export function DrivesDirectoryView({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const cmrSafeCount = refHdds.filter((h) => classifyDriveRecordingRisk(h).isRaidSafe).length;
  const smrCount = refHdds.length - cmrSafeCount;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="spec-mono">
            {t("home.statDrives", { count: refHdds.length })}
          </Badge>
          <StatusBadge status="safe" label={`${String(cmrSafeCount)} CMR`} />
          {smrCount > 0 && <StatusBadge status="danger" striped label={`${String(smrCount)} SMR / Non-RAID`} />}
        </div>
        <h1 className="break-long-word text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
          {t("catalog.drivesTitle")}
        </h1>
        <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("catalog.drivesSubtitle")}</p>
      </header>

      <DrivesDirectoryClient locale={locale} />
    </div>
  );
}
