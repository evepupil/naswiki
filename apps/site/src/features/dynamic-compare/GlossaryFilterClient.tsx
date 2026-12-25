"use client";

import { ArrowUpRight, BookOpen, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  PillGroup,
  type PillOption,
} from "@/components/ui";
import { glossaryItems, type GlossaryItem } from "@/lib/catalog-data";
import { createTranslator, localeHref, pickLocalizedText, type Locale } from "@/lib/i18n";

export interface GlossaryFilterClientProps {
  readonly locale: Locale;
}

const CATEGORY_ORDER: readonly string[] = [
  "all",
  "transcoding",
  "policy",
  "drives",
  "hardware",
  "storage",
  "power",
  "data",
];

function formatCategoryLabel(category: string): string {
  switch (category) {
    case "all":
      return "All";
    case "transcoding":
      return "4K / iGPU";
    case "policy":
      return "Drive Lock";
    case "drives":
      return "CMR / SMR";
    case "hardware":
      return "RAM / M.2";
    case "storage":
      return "RAID / TiB";
    case "power":
      return "Power / UPS";
    case "data":
      return "Open Data";
    default:
      return category;
  }
}

function formatRelatedPathLabel(path: string, t: ReturnType<typeof createTranslator>): string {
  if (path.startsWith("/screener")) return t("nav.screener");
  if (path.startsWith("/tco-calculator")) return t("nav.tco");
  if (path.startsWith("/migration")) return t("nav.migration");
  if (path.startsWith("/drives")) return t("nav.drives");
  if (path.startsWith("/memory")) return t("nav.memory");
  if (path.startsWith("/nas")) return t("nav.catalog");
  if (path.startsWith("/compare")) return t("nav.compare");
  if (path.startsWith("/guides")) return t("nav.guides");
  if (path.startsWith("/data")) return t("nav.openData");
  return t("nav.catalog");
}

export function GlossaryFilterClient({ locale }: GlossaryFilterClientProps) {
  const t = useMemo(() => createTranslator(locale), [locale]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const categoryOptions = useMemo<readonly PillOption<string>[]>(() => {
    const existing = new Set(glossaryItems.map((item) => item.category));
    return CATEGORY_ORDER.filter((cat) => cat === "all" || existing.has(cat)).map((cat) => ({
      value: cat,
      label: formatCategoryLabel(cat),
    }));
  }, []);

  const filtered = useMemo<readonly GlossaryItem[]>(() => {
    const q = query.trim().toLowerCase();
    return glossaryItems
      .filter((item) => {
        if (category !== "all" && item.category !== category) {
          return false;
        }
        if (q.length === 0) {
          return true;
        }
        const term = pickLocalizedText(item.terms, locale).toLowerCase();
        const shortDef = pickLocalizedText(item.short_defs, locale).toLowerCase();
        const plain = pickLocalizedText(item.plain_explanations, locale).toLowerCase();
        const enTerm = item.terms.en.toLowerCase();
        return term.includes(q) || shortDef.includes(q) || plain.includes(q) || enTerm.includes(q);
      })
      .slice()
      .sort((a, b) => pickLocalizedText(a.terms, locale).localeCompare(pickLocalizedText(b.terms, locale)));
  }, [category, locale, query]);

  return (
    <div className="flex flex-col gap-6">
      {/* Search & Category Filter Bar */}
      <Card variant="panel">
        <CardContent className="flex flex-col gap-4 pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("glossary.searchPlaceholder")}
                aria-label={t("glossary.searchPlaceholder")}
                className="pl-9"
              />
            </div>
            <span className="spec-mono text-xs font-medium text-muted-foreground">
              {t("catalog.resultsCount", { count: filtered.length })}
            </span>
          </div>
          <PillGroup
            options={categoryOptions}
            value={category}
            onValueChange={setCategory}
            ariaLabel="Glossary categories"
          />
        </CardContent>
      </Card>

      {/* Term Cards */}
      {filtered.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("shell.searchNoResults", { query })}</CardTitle>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const term = pickLocalizedText(item.terms, locale);
            const shortDef = pickLocalizedText(item.short_defs, locale);
            const plain = pickLocalizedText(item.plain_explanations, locale);

            return (
              <Card key={item.id} id={item.slug} className="scroll-mt-24">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      <CardTitle>{term}</CardTitle>
                    </div>
                    <Badge variant="neutral">{formatCategoryLabel(item.category)}</Badge>
                  </div>
                  <CardDescription className="font-medium text-foreground/90">{shortDef}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p className="break-long-word text-sm leading-6 text-muted-foreground">{plain}</p>
                  <div>
                    <Link
                      href={localeHref(locale, item.related_path)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <span>{formatRelatedPathLabel(item.related_path, t)}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
