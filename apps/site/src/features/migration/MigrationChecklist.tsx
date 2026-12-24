"use client";

import type { MigrationCandidateCard } from "@homenas/nas-core";
import { Check, ClipboardCheck, FileText, Link2, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Card, CardContent, CardFooter, CardHeader, CardTitle, PillGroup } from "@/components/ui";
import { cn } from "@/lib/cn";
import { createTranslator, type Locale } from "@/lib/i18n";
import { getMigrationExtraCopy } from "./migration-copy";

export interface MigrationChecklistProps {
  readonly locale: Locale;
  readonly candidates: readonly MigrationCandidateCard[];
  readonly onCopyShareLink: () => Promise<void>;
  readonly onCopyMarkdown: () => Promise<void>;
  readonly shareFeedback: "idle" | "link" | "markdown" | "error";
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || navigator.clipboard === undefined) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function MigrationChecklist({
  locale,
  candidates,
  onCopyShareLink,
  onCopyMarkdown,
  shareFeedback,
}: MigrationChecklistProps) {
  const t = createTranslator(locale);
  const extra = getMigrationExtraCopy(locale);

  const [selectedCandidateId, setSelectedCandidateId] = useState<string>("");
  const [checkedByKey, setCheckedByKey] = useState<Readonly<Record<string, boolean>>>({});
  const [checklistCopied, setChecklistCopied] = useState(false);

  if (candidates.length === 0) {
    return null;
  }

  const activeCandidate =
    candidates.find((c) => c.targetNas.id === selectedCandidateId) ??
    candidates.find((c) => !c.isSameBrand) ??
    candidates[0];

  if (activeCandidate === undefined) {
    return null;
  }

  const targetId = activeCandidate.targetNas.id;
  const steps = activeCandidate.checklist;
  const doneCount = steps.filter((step) => checkedByKey[`${targetId}:${step.id}`] === true).length;
  const totalCount = steps.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const toggleStep = (stepId: string): void => {
    const key = `${targetId}:${stepId}`;
    setCheckedByKey((prev) => ({
      ...prev,
      [key]: prev[key] !== true,
    }));
  };

  const resetCurrentChecklist = (): void => {
    setCheckedByKey((prev) => {
      const next = { ...prev };
      for (const step of steps) {
        delete next[`${targetId}:${step.id}`];
      }
      return next;
    });
  };

  const handleCopyChecklistMarkdown = async (): Promise<void> => {
    const lines: string[] = [
      `### ${t("migration.checklistHeading")} — ${activeCandidate.targetNas.full_name}`,
      "",
      ...steps.map((step) => {
        const isDone = checkedByKey[`${targetId}:${step.id}`] === true;
        return `- [${isDone ? "x" : " "}] **${step.title}** — ${step.detail}`;
      }),
    ];
    const ok = await copyText(lines.join("\n"));
    if (ok) {
      setChecklistCopied(true);
      window.setTimeout(() => setChecklistCopied(false), 2000);
    }
  };

  return (
    <Card variant="panel">
      <CardHeader className="gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            <CardTitle className="text-[18px] leading-6">{t("migration.checklistHeading")}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <span className="spec-mono text-xs font-semibold text-foreground">
              {t("migration.checklistProgress", { done: doneCount, total: totalCount })} ({progressPct}%)
            </span>
            {doneCount > 0 && (
              <Button variant="ghost" size="xs" onClick={resetCurrentChecklist}>
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {extra.resetChecklist}
              </Button>
            )}
          </div>
        </div>

        {/* Target Switcher Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">{extra.checklistForLabel}:</span>
          <PillGroup<string>
            ariaLabel={extra.checklistForLabel}
            value={targetId}
            onValueChange={setSelectedCandidateId}
            size="xs"
            options={candidates.map((c) => ({
              value: c.targetNas.id,
              label: c.targetNas.model_name,
            }))}
          />
        </div>

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t("migration.checklistProgress", { done: doneCount, total: totalCount })}
          className="h-2 w-full overflow-hidden rounded-[var(--radius-pill)] bg-secondary"
        >
          <div
            className="h-full rounded-[var(--radius-pill)] bg-brand transition-[width] duration-150"
            style={{ width: `${String(progressPct)}%` }}
          />
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <ul className="flex flex-col gap-2">
          {steps.map((step) => {
            const isChecked = checkedByKey[`${targetId}:${step.id}`] === true;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleStep(step.id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-[var(--radius-card)] border p-3 text-left transition-colors duration-150",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isChecked
                      ? "border-safe-accent/40 bg-safe-bg/40"
                      : "border-border bg-background/60 hover:border-brand/60",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                      isChecked
                        ? "border-safe-accent bg-safe-accent text-brand-foreground"
                        : "border-input bg-card text-transparent",
                    )}
                  >
                    <Check className="h-3 w-3" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral" className="px-1.5 py-0 text-[10px]">
                        {extra.phaseLabels[step.phase]}
                      </Badge>
                      <Badge variant={step.required ? "outline" : "neutral"} className="px-1.5 py-0 text-[10px]">
                        {step.required ? extra.requiredTag : extra.optionalTag}
                      </Badge>
                      <span
                        className={cn(
                          "text-sm font-semibold",
                          isChecked ? "text-muted-foreground line-through" : "text-foreground",
                        )}
                      >
                        {step.title}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">{step.detail}</p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" size="sm" onClick={() => void handleCopyChecklistMarkdown()}>
          {checklistCopied ? (
            <Check className="h-3.5 w-3.5 text-safe-accent" aria-hidden="true" />
          ) : (
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {checklistCopied ? t("shell.copied") : t("migration.copyChecklist")}
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void onCopyShareLink()}>
            {shareFeedback === "link" ? (
              <Check className="h-3.5 w-3.5 text-safe-accent" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {shareFeedback === "link" ? t("shell.copied") : t("screener.copyLink")}
          </Button>

          <Button variant="brand" size="sm" onClick={() => void onCopyMarkdown()}>
            {shareFeedback === "markdown" ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {shareFeedback === "markdown" ? t("shell.copied") : t("screener.copyMarkdown")}
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
