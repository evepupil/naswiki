import type { Metadata } from "next";
import { Database, Download, FileCode2, FileSpreadsheet, Scale, ShieldCheck } from "lucide-react";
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
  brands,
  cpuProfiles,
  getM2SlotsForNas,
  getNasModelById,
  nasM2Slots,
  nasModels,
  policyTimeline,
  refHdds,
  siteConfig,
} from "@/lib/catalog-data";
import { createTranslator, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/metadata";

export function buildOpenDataMetadata(locale: Locale): Metadata {
  const t = createTranslator(locale);
  return buildPageMetadata({
    locale,
    pathname: "/data/",
    title: `${t("openData.title")} — ${t("site.name")}`,
    description: t("openData.subtitle"),
  });
}

export interface OpenDataViewProps {
  readonly locale: Locale;
}

export function OpenDataView({ locale }: OpenDataViewProps) {
  const t = createTranslator(locale);

  const cmrCount = refHdds.filter((h) => h.recording_tech === "CMR").length;
  const smrCount = refHdds.filter((h) => h.recording_tech === "SMR").length;

  const sampleNas = getNasModelById("synology-ds925-plus") ?? nasModels[0];
  const sampleJson =
    sampleNas !== undefined
      ? JSON.stringify(
          {
            id: sampleNas.id,
            brand_id: sampleNas.brand_id,
            full_name: sampleNas.full_name,
            cpu_id: sampleNas.cpu_id,
            bays_35_sata: sampleNas.bays_35_sata,
            m2_slots_count: getM2SlotsForNas(sampleNas.id).length,
            sata_drive_lock_policy: sampleNas.sata_drive_lock_policy,
            m2_drive_lock_policy: sampleNas.m2_drive_lock_policy,
            drive_lock_min_os_ver: sampleNas.drive_lock_min_os_ver,
            ram_slots_total: sampleNas.ram_slots_total,
            ram_official_max_gb: sampleNas.ram_official_max_gb,
            ram_community_max_gb: sampleNas.ram_community_max_gb,
            max_native_lan_gbps: sampleNas.max_native_lan_gbps,
            power_idle_w: sampleNas.power_idle_w,
            confidence: sampleNas.confidence,
            verified_date: sampleNas.verified_date,
          },
          null,
          2,
        )
      : "{}";

  const downloads = [
    {
      href: "/data/models.json",
      filename: "models.json",
      format: "JSON",
      label: t("openData.fileModelsJson"),
      records: nasModels.length,
      cta: t("openData.downloadJson"),
    },
    {
      href: "/data/models.csv",
      filename: "models.csv",
      format: "CSV",
      label: t("openData.fileModelsCsv"),
      records: nasModels.length,
      cta: t("openData.downloadCsv"),
    },
    {
      href: "/data/cpu-profiles.json",
      filename: "cpu-profiles.json",
      format: "JSON",
      label: t("openData.fileCpuProfiles"),
      records: cpuProfiles.length,
      cta: t("openData.downloadJson"),
    },
    {
      href: "/data/m2-slots.json",
      filename: "m2-slots.json",
      format: "JSON",
      label: t("openData.fileM2Slots"),
      records: nasM2Slots.length,
      cta: t("openData.downloadJson"),
    },
    {
      href: "/data/drive-lock-history.json",
      filename: "drive-lock-history.json",
      format: "JSON",
      label: t("openData.fileDriveLockHistory"),
      records: policyTimeline.length,
      cta: t("openData.downloadJson"),
    },
    {
      href: "/data/hdd-cmr-smr.json",
      filename: "hdd-cmr-smr.json",
      format: "JSON",
      label: t("openData.fileHddCmrSmr"),
      records: refHdds.length,
      cta: t("openData.downloadJson"),
    },
    {
      href: "/data/manifest.json",
      filename: "manifest.json",
      format: "JSON",
      label: t("openData.fileManifest"),
      records: 6,
      cta: t("openData.downloadJson"),
    },
    {
      href: "/llms.txt",
      filename: "llms.txt",
      format: "TXT",
      label: t("openData.llmsTxt"),
      records: null,
      cta: "llms.txt",
    },
    {
      href: "/llms-full.txt",
      filename: "llms-full.txt",
      format: "TXT",
      label: "LLM full hardware index (llms-full.txt)",
      records: null,
      cta: "llms-full.txt",
    },
  ] as const;

  const stats = [
    { label: t("nav.catalog"), value: nasModels.length, sub: `${String(brands.length)} ${t("nav.brands")}` },
    { label: "CPU / iGPU", value: cpuProfiles.length, sub: "4K & AV1 matrix" },
    { label: "M.2 NVMe Slots", value: nasM2Slots.length, sub: "Per-slot PCIe lanes" },
    { label: t("nav.drives"), value: refHdds.length, sub: `${String(cmrCount)} CMR · ${String(smrCount)} SMR` },
    { label: "Policy Timeline", value: policyTimeline.length, sub: "DSM 7.3 & HCL events" },
  ] as const;

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <Card variant="panel">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand" className="spec-mono">
              <Database className="h-3 w-3" aria-hidden="true" />
              <span>{t("openData.datasetName")}</span>
            </Badge>
            <StatusBadge status="safe" label="Zero Affiliate Parameters" />
            <Badge variant="outline" className="spec-mono">
              {siteConfig.openDataLicenseCode} / {siteConfig.openDataLicenseData}
            </Badge>
          </div>
          <h1 className="break-long-word mt-1 text-[28px] leading-[34px] font-bold tracking-tight text-foreground">
            {t("openData.title")}
          </h1>
          <p className="max-w-3xl text-base leading-6 text-muted-foreground">{t("openData.subtitle")}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-[var(--radius-card)] border border-border bg-background p-3.5">
                <div className="spec-mono text-2xl font-bold text-foreground">{stat.value}</div>
                <div className="mt-0.5 text-xs font-semibold text-foreground">{stat.label}</div>
                <div className="spec-mono mt-0.5 text-[11px] text-muted-foreground">{stat.sub}</div>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-safe-accent/40 bg-safe-bg px-4 py-3 text-xs leading-5 text-safe-fg">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("openData.cleanGuarantee")}</span>
          </div>
        </CardContent>
      </Card>

      {/* Direct Downloads Table */}
      <section aria-labelledby="open-data-downloads-heading" className="flex flex-col gap-4">
        <h2 id="open-data-downloads-heading" className="text-[22px] leading-[28px] font-bold text-foreground">
          {t("openData.downloadsHeading")}
        </h2>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>File</TableHead>
              <TableHead>Format</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Records</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {downloads.map((file) => (
              <TableRow key={file.href}>
                <TableCell className="spec-mono font-semibold text-foreground whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    {file.format === "CSV" ? (
                      <FileSpreadsheet className="h-4 w-4 text-brand" aria-hidden="true" />
                    ) : (
                      <FileCode2 className="h-4 w-4 text-brand" aria-hidden="true" />
                    )}
                    <span>{file.filename}</span>
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant="neutral" className="spec-mono">
                    {file.format}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{file.label}</TableCell>
                <TableCell className="spec-mono text-right text-muted-foreground">
                  {file.records !== null ? file.records : "—"}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <a
                    href={file.href}
                    download={file.format !== "TXT" ? file.filename : undefined}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-brand hover:text-brand"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{file.cta}</span>
                  </a>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {/* Licensing + JSON Schema Example */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2 text-brand">
              <Scale className="h-4 w-4" aria-hidden="true" />
              <CardTitle>{t("openData.licenseTitle")}</CardTitle>
            </div>
            <CardDescription>{t("home.openDataDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="rounded-[var(--radius-md)] border border-border bg-background p-3.5">
              <div className="font-semibold text-foreground">{t("openData.licenseCode")}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                MIT License — free for spreadsheets, scripts, benchmarks, and community tools.
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-border bg-background p-3.5">
              <div className="font-semibold text-foreground">{t("openData.licenseData")}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                CC-BY-4.0 — attribute HomeNASWiki with a link to {siteConfig.siteUrl}/data/.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="spec-mono text-sm">models.json — Record Example</CardTitle>
            <CardDescription className="text-xs">
              Sanitized schema verified by build gate (zero affiliate or tracking keys).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="spec-mono max-h-[340px] overflow-auto rounded-[var(--radius-md)] border border-border bg-background p-4 text-xs leading-5 text-foreground">
              <code>{sampleJson}</code>
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
