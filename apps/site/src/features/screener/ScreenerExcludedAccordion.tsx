"use client";

import type { ScreenerExclusion } from "@homenas/nas-core";
import { ArrowRight, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  Button,
  StatusBadge,
} from "@/components/ui";
import { createTranslator, localeHref, type Locale } from "@/lib/i18n";
import { getScreenerExtraCopy } from "./screener-copy";

export interface ScreenerExcludedAccordionProps {
  readonly locale: Locale;
  readonly excludedModels: readonly ScreenerExclusion[];
}

const POPULAR_MODEL_PRIORITY: Readonly<Record<string, number>> = {
  "synology-ds925-plus": 1,
  "synology-ds923-plus": 2,
  "synology-ds423-plus": 3,
  "ugreen-dxp4800-plus": 4,
  "terramaster-f4-424-pro": 5,
  "qnap-ts-464": 6,
  "synology-ds1525-plus": 7,
  "synology-ds725-plus": 8,
  "synology-ds224-plus": 9,
  "asustor-lockerstor-4-gen2-as6704t": 10,
  "ugreen-dxp2800": 11,
  "ugreen-dxp6800-pro": 12,
};

function sortExcludedForReadability(items: readonly ScreenerExclusion[]): readonly ScreenerExclusion[] {
  return items.slice().sort((a, b) => {
    const priA = POPULAR_MODEL_PRIORITY[a.nas.id] ?? 999;
    const priB = POPULAR_MODEL_PRIORITY[b.nas.id] ?? 999;
    if (priA !== priB) {
      return priA - priB;
    }
    if (a.redFlags.length !== b.redFlags.length) {
      return a.redFlags.length - b.redFlags.length;
    }
    return a.nas.id.localeCompare(b.nas.id);
  });
}

export function ScreenerExcludedAccordion({ locale, excludedModels }: ScreenerExcludedAccordionProps) {
  const t = createTranslator(locale);
  const extra = getScreenerExtraCopy(locale);
  const [showAll, setShowAll] = useState(false);

  if (excludedModels.length === 0) {
    return null;
  }

  const ordered = sortExcludedForReadability(excludedModels);
  const visible = showAll ? ordered : ordered.slice(0, 10);
  const defaultOpen = visible.slice(0, 2).map((item) => item.nas.id);

  return (
    <section aria-labelledby="screener-excluded-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="screener-excluded-heading" className="text-[18px] leading-6 font-semibold text-foreground">
          {t("screener.whyNotListHeading", { count: excludedModels.length })}
        </h2>
        {ordered.length > 10 && (
          <Button variant="ghost" size="xs" onClick={() => setShowAll((prev) => !prev)}>
            {showAll ? extra.showFewerExcluded : `${extra.showMoreExcluded} (${String(ordered.length)})`}
          </Button>
        )}
      </div>

      <Accordion key={defaultOpen.join(",")} type="multiple" defaultOpen={defaultOpen}>
        {visible.map((item) => (
          <AccordionItem key={item.nas.id} value={item.nas.id}>
            <AccordionTrigger>
              <div className="flex flex-wrap items-center gap-2 pr-2">
                <span className="font-semibold text-foreground">
                  {t("screener.whyNotHeading", { model: item.nas.full_name })}
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {item.redFlags.map((flag) => (
                    <StatusBadge
                      key={`${item.nas.id}-${flag.dimension}`}
                      status="danger"
                      label={extra.dimLabels[flag.dimension]}
                      className="text-[11px]"
                    />
                  ))}
                </div>
              </div>
            </AccordionTrigger>

            <AccordionContent>
              <div className="flex flex-col gap-2.5">
                <ul className="flex flex-col gap-2">
                  {item.redFlags.map((flag) => (
                    <li
                      key={`${item.nas.id}-${flag.dimension}-detail`}
                      className="flex items-start gap-2 rounded-lg border border-danger-accent/30 bg-danger-bg/60 p-2.5 text-xs text-danger-fg"
                    >
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                          <Badge variant="danger" className="px-1.5 py-0 text-[10px]">
                            {extra.dimLabels[flag.dimension]}
                          </Badge>
                          <span>{flag.summary}</span>
                        </div>
                        <p className="mt-1 leading-5 text-foreground/90">{flag.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-muted-foreground">{item.cpu.name}</span>
                  <Link
                    href={localeHref(locale, `/nas/${item.nas.id}/`)}
                    className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                  >
                    {t("screener.actionViewSpecs")}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
