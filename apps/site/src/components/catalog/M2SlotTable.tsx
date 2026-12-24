import type { Locale, NasM2Slot, NasModel } from "@homenas/catalog";
import { evaluateM2Slots } from "@homenas/nas-core";
import { AlertTriangle } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SourceCitationPopover,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { createTranslator } from "@/lib/i18n";
import { formatM2Usage, getCatalogUiCopy } from "./format-helpers";

export interface M2SlotTableProps {
  readonly nas: NasModel;
  readonly m2Slots: readonly NasM2Slot[];
  readonly locale: Locale;
}

function isSlotBottlenecked(slot: NasM2Slot): boolean {
  return (
    slot.interface_type !== "sata_m2" &&
    slot.pcie_gen !== null &&
    slot.pcie_lanes !== null &&
    slot.pcie_gen <= 3 &&
    slot.pcie_lanes === 1
  );
}

function formatSlotLanes(slot: NasM2Slot): string {
  if (slot.interface_type === "sata_m2") {
    return "SATA III (6 Gbps)";
  }
  const gen = slot.pcie_gen !== null ? `PCIe Gen${String(slot.pcie_gen)}` : "PCIe";
  const lanes = slot.pcie_lanes !== null ? `×${String(slot.pcie_lanes)}` : "";
  return `${gen} ${lanes}`.trim();
}

export function M2SlotTable({ nas, m2Slots, locale }: M2SlotTableProps) {
  const t = createTranslator(locale);
  const ui = getCatalogUiCopy(locale);
  const analysis = evaluateM2Slots(nas.id, m2Slots);
  const sortedSlots = m2Slots.slice().sort((a, b) => a.slot_index - b.slot_index);

  return (
    <section aria-labelledby="m2-slots-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="m2-slots-heading" className="text-[18px] leading-[24px] font-semibold text-foreground">
            {t("detail.m2TableHeading")}
          </h2>
          <Badge variant="neutral" className="spec-mono">
            {sortedSlots.length}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {analysis.isAsymmetric && <StatusBadge status="caution" label={ui.asymmetricBadge} />}
          {analysis.hasPcie3x1Bottleneck && <StatusBadge status="caution" label={ui.pcie3x1Badge} />}
        </div>
      </div>

      {sortedSlots.length === 0 ? (
        <Card>
          <CardContent className="py-5 text-sm text-muted-foreground">{ui.noM2Slots}</CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {(analysis.isAsymmetric || analysis.hasPcie3x1Bottleneck) && (
            <div
              role="note"
              className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-dashed border-caution-accent bg-caution-bg px-4 py-3 text-xs leading-5 text-caution-fg"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                {analysis.isAsymmetric && <p className="font-semibold">{t("detail.m2AsymmetricWarning")}</p>}
                {analysis.warnings.map((warning, idx) => (
                  <p key={idx} className="break-long-word">
                    {warning}
                  </p>
                ))}
              </div>
            </div>
          )}

          <Table stickyFirstCol>
            <TableHeader>
              <TableRow>
                <TableHead>{t("detail.m2Slot", { index: "#" })}</TableHead>
                <TableHead>{t("detail.m2Interface")}</TableHead>
                <TableHead>{t("detail.m2Lanes")}</TableHead>
                <TableHead className="text-right">{t("detail.m2MaxSpeed")}</TableHead>
                <TableHead>{t("detail.m2Usage")}</TableHead>
                <TableHead className="text-right">{t("detail.m2Clearance")}</TableHead>
                <TableHead className="text-right">{t("confidence.sourceUrl")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedSlots.map((slot) => {
                const bottlenecked = isSlotBottlenecked(slot);
                const slowerInAsymmetric =
                  analysis.isAsymmetric &&
                  analysis.maxEffectiveMbps !== null &&
                  slot.effective_max_mbps < analysis.maxEffectiveMbps;
                const usageTone: "safe" | "caution" =
                  slot.allowed_usage === "open_pool" || slot.allowed_usage === "os_and_pool" ? "safe" : "caution";

                return (
                  <TableRow key={slot.id}>
                    <TableCell className="spec-mono font-semibold whitespace-nowrap">
                      {t("detail.m2Slot", { index: slot.slot_index })}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="font-medium">
                        {slot.interface_type === "nvme_pcie"
                          ? "NVMe PCIe"
                          : slot.interface_type === "sata_m2"
                            ? "SATA M.2"
                            : "NVMe / SATA"}
                      </span>
                      <span className="spec-mono ml-1.5 text-xs text-muted-foreground">
                        {slot.form_factors.join(" / ")}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="spec-mono">{formatSlotLanes(slot)}</span>
                        {bottlenecked && <StatusBadge status="caution" label={ui.pcie3x1Badge} />}
                        {!bottlenecked && slowerInAsymmetric && (
                          <StatusBadge status="caution" label={ui.asymmetricBadge} />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="spec-mono text-right font-medium whitespace-nowrap">
                      ~{slot.effective_max_mbps.toLocaleString("en-US")} MB/s
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <StatusBadge status={usageTone} label={formatM2Usage(slot.allowed_usage, t)} />
                    </TableCell>
                    <TableCell className="spec-mono text-right whitespace-nowrap text-muted-foreground">
                      {slot.heatsink_clearance_mm !== null ? `${slot.heatsink_clearance_mm.toFixed(1)} mm` : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <SourceCitationPopover
                        sourceUrl={slot.source_url}
                        verifiedDate={slot.verified_date}
                        confidence={slot.confidence}
                        confidenceLabel={t(`confidence.${slot.confidence}`)}
                        note={slot.notes}
                        titleLabel={t("confidence.sourcePopoverTitle")}
                        verifiedLabel={t("confidence.verifiedDate", { date: slot.verified_date })}
                        openSourceLabel={t("confidence.openSource")}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {sortedSlots.some((s) => s.notes !== null) && (
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-xs font-semibold text-muted-foreground">{ui.compatNotes}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1.5 pt-0 pb-3.5 text-xs leading-5 text-muted-foreground">
                {sortedSlots
                  .filter((s) => s.notes !== null)
                  .map((s) => (
                    <p key={s.id} className="break-long-word">
                      <span className="spec-mono font-semibold text-foreground">
                        {t("detail.m2Slot", { index: s.slot_index })}:
                      </span>{" "}
                      {s.notes}
                    </p>
                  ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </section>
  );
}
