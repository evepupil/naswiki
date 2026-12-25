import { formatCurrency } from "@homenas/catalog";
import type {
  DriveLockEvalResult,
  TcoComparisonResult,
  TrafficLightStatus,
  TranscodeGradeResult,
} from "@homenas/nas-core";
import { createTranslator, getLocaleMeta, type Locale } from "@/lib/i18n";
import { buildLocalizedPngLabels, resolveTcoHeadlineVerdict } from "./tco-summary";

export interface TcoPngPitfallSummary {
  readonly transcodeA: TranscodeGradeResult | null;
  readonly transcodeB: TranscodeGradeResult | null;
  readonly driveLockA: DriveLockEvalResult;
  readonly driveLockB: DriveLockEvalResult;
  readonly ramA: string;
  readonly ramB: string;
  readonly m2LanesA: string;
  readonly m2LanesB: string;
  readonly electricityLabel: string;
}

export interface ExportTcoCardPngOptions {
  readonly comparison: TcoComparisonResult;
  readonly pitfalls: TcoPngPitfallSummary;
  readonly locale: Locale;
}

interface ResolvedThemePalette {
  readonly background: string;
  readonly card: string;
  readonly foreground: string;
  readonly mutedForeground: string;
  readonly border: string;
  readonly secondary: string;
  readonly brand: string;
  readonly brandForeground: string;
  readonly primaryForeground: string;
  readonly safeBg: string;
  readonly safeFg: string;
  readonly safeAccent: string;
  readonly cautionBg: string;
  readonly cautionFg: string;
  readonly cautionAccent: string;
  readonly dangerBg: string;
  readonly dangerFg: string;
  readonly dangerAccent: string;
  readonly tcoChassis: string;
  readonly tcoHdds: string;
  readonly tcoRam: string;
  readonly tcoNvme: string;
  readonly tcoUps: string;
  readonly tcoPower: string;
  readonly fontSans: string;
  readonly fontMono: string;
}

function readToken(styles: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = styles.getPropertyValue(name).trim();
  return value.length > 0 ? value : fallback;
}

function resolveThemePalette(): ResolvedThemePalette {
  const styles = getComputedStyle(document.documentElement);
  return {
    background: readToken(styles, "--background", "#f7f7f7"),
    card: readToken(styles, "--card", "#ffffff"),
    foreground: readToken(styles, "--foreground", "#222222"),
    mutedForeground: readToken(styles, "--muted-foreground", "#6a6a6a"),
    border: readToken(styles, "--border", "#dddddd"),
    secondary: readToken(styles, "--secondary", "#efefef"),
    brand: readToken(styles, "--brand", "#0f766e"),
    brandForeground: readToken(styles, "--brand-foreground", "#ffffff"),
    primaryForeground: readToken(styles, "--primary-foreground", "#ffffff"),
    safeBg: readToken(styles, "--safe-bg", "#ecfdf5"),
    safeFg: readToken(styles, "--safe-fg", "#065f46"),
    safeAccent: readToken(styles, "--safe-accent", "#10b981"),
    cautionBg: readToken(styles, "--caution-bg", "#fffbeb"),
    cautionFg: readToken(styles, "--caution-fg", "#92400e"),
    cautionAccent: readToken(styles, "--caution-accent", "#f59e0b"),
    dangerBg: readToken(styles, "--danger-bg", "#fef2f2"),
    dangerFg: readToken(styles, "--danger-fg", "#991b1b"),
    dangerAccent: readToken(styles, "--danger-accent", "#ef4444"),
    tcoChassis: readToken(styles, "--tco-chassis", "#0f766e"),
    tcoHdds: readToken(styles, "--tco-hdds", "#2563eb"),
    tcoRam: readToken(styles, "--tco-ram", "#6366f1"),
    tcoNvme: readToken(styles, "--tco-nvme", "#0891b2"),
    tcoUps: readToken(styles, "--tco-ups", "#64748b"),
    tcoPower: readToken(styles, "--tco-power", "#d97706"),
    fontSans: readToken(styles, "--font-sans-stack", "sans-serif"),
    fontMono: readToken(styles, "--font-mono-stack", "monospace"),
  };
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
  border: string,
  font: string,
): number {
  ctx.font = font;
  const textW = ctx.measureText(text).width;
  const padX = 14;
  const pillW = textW + padX * 2;
  const pillH = 30;
  drawRoundedRect(ctx, x, y, pillW, pillH, 15);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, x + padX, y + pillH / 2 + 1);
  return pillW;
}

function statusColors(
  palette: ResolvedThemePalette,
  status: TrafficLightStatus,
): { readonly bg: string; readonly fg: string; readonly accent: string } {
  switch (status) {
    case "safe":
      return { bg: palette.safeBg, fg: palette.safeFg, accent: palette.safeAccent };
    case "caution":
      return { bg: palette.cautionBg, fg: palette.cautionFg, accent: palette.cautionAccent };
    case "danger":
      return { bg: palette.dangerBg, fg: palette.dangerFg, accent: palette.dangerAccent };
  }
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) {
    return text;
  }
  let clipped = text;
  while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

/**
 * Renders a high-resolution 1600×1040 6-language PNG 3-Year TCO comparison share card
 * purely in the browser, with explicit Plan A/B labels, SMR redline protection, zero
 * leftover gray trailing bar, and localized spec pills & footer.
 */
export async function exportTcoCardPng({ comparison, pitfalls, locale }: ExportTcoCardPngOptions): Promise<void> {
  if (typeof document === "undefined") {
    throw new Error("PNG export requires a browser document.");
  }

  const width = 1600;
  const height = 1040;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    throw new Error("Unable to initialize Canvas 2D context.");
  }

  const palette = resolveThemePalette();
  const t = createTranslator(locale);
  const bcp47 = getLocaleMeta(locale).bcp47;
  const { planA, planB } = comparison;

  const verdict = resolveTcoHeadlineVerdict(comparison, locale, t);
  const localized = buildLocalizedPngLabels({
    comparison,
    transcodeA: pitfalls.transcodeA,
    transcodeB: pitfalls.transcodeB,
    driveLockA: pitfalls.driveLockA,
    driveLockB: pitfalls.driveLockB,
    locale,
    t,
  });

  const fmtWhole = (val: number): string =>
    formatCurrency(val, comparison.currency, {
      locale: bcp47,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    });

  const fmtPerTib = (val: number | null): string =>
    val !== null
      ? `${formatCurrency(val, comparison.currency, {
          locale: bcp47,
          maximumFractionDigits: comparison.currency === "JPY" ? 0 : 1,
          minimumFractionDigits: comparison.currency === "JPY" ? 0 : 1,
        })} / TiB`
      : "—";

  // 1. Canvas Background
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, width, height);

  // Outer card
  const pad = 40;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Top Header
  const innerX = cardX + 44;
  const innerW = cardW - 88;
  let cursorY = cardY + 36;

  // Brand emblem box
  drawRoundedRect(ctx, innerX, cursorY, 42, 42, 10);
  ctx.fillStyle = palette.brand;
  ctx.fill();
  ctx.strokeStyle = palette.brandForeground;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(innerX + 10, cursorY + 11, 22, 20);
  ctx.beginPath();
  ctx.moveTo(innerX + 17, cursorY + 11);
  ctx.lineTo(innerX + 17, cursorY + 31);
  ctx.moveTo(innerX + 25, cursorY + 11);
  ctx.lineTo(innerX + 25, cursorY + 31);
  ctx.stroke();

  ctx.fillStyle = palette.foreground;
  ctx.font = `700 28px ${palette.fontSans}`;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(`HomeNASWiki · ${t("tco.stackedHeading")}`, innerX + 56, cursorY + 4);

  // Right-side electricity & region pill
  const rateText = `${pitfalls.electricityLabel} · ${comparison.currency}`;
  ctx.font = `600 16px ${palette.fontMono}`;
  const rateW = ctx.measureText(rateText).width + 32;
  drawPill(
    ctx,
    innerX + innerW - rateW,
    cursorY + 6,
    rateText,
    palette.secondary,
    palette.foreground,
    palette.border,
    `600 16px ${palette.fontMono}`,
  );

  cursorY += 60;

  // Verdict banner (red/danger when cheaper plan uses SMR; green ONLY for safe winner; neutral for tie)
  const bannerBg =
    verdict.tone === "danger" ? palette.dangerBg : verdict.tone === "safe" ? palette.safeBg : palette.secondary;
  const bannerFg =
    verdict.tone === "danger" ? palette.dangerFg : verdict.tone === "safe" ? palette.safeFg : palette.foreground;
  const bannerBorder =
    verdict.tone === "danger" ? palette.dangerAccent : verdict.tone === "safe" ? palette.safeAccent : palette.border;

  drawRoundedRect(ctx, innerX, cursorY, innerW, 46, 12);
  ctx.fillStyle = bannerBg;
  ctx.fill();
  ctx.strokeStyle = bannerBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = bannerFg;
  ctx.font = `700 18px ${palette.fontSans}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(truncateText(ctx, verdict.text, innerW - 36), innerX + 18, cursorY + 24);

  cursorY += 66;

  // 3. Dual 6-Segment Stacked Bars (ZERO trailing gray track behind shorter bar)
  const maxTotal = Math.max(planA.costs.total3yrTco, planB.costs.total3yrTco, 1);
  const segSpecs = [
    { key: "chassis" as const, label: t("tco.legendChassis"), color: palette.tcoChassis },
    { key: "hdds" as const, label: t("tco.legendHdds"), color: palette.tcoHdds },
    { key: "ram" as const, label: t("tco.legendRam"), color: palette.tcoRam },
    { key: "nvme" as const, label: t("tco.legendNvme"), color: palette.tcoNvme },
    { key: "ups" as const, label: t("tco.legendUps"), color: palette.tcoUps },
    { key: "power3yr" as const, label: t("tco.legendPower"), color: palette.tcoPower },
  ];

  const barAreaW = innerW - 230;
  const drawPlanBar = (
    plan: typeof planA,
    tag: string,
    y: number,
    isSafeWinner: boolean,
    savingsDelta: number,
  ): void => {
    ctx.fillStyle = palette.foreground;
    ctx.font = `700 20px ${palette.fontSans}`;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(truncateText(ctx, `${tag} · ${plan.nasName}`, barAreaW - 280), innerX, y);

    ctx.fillStyle = palette.mutedForeground;
    ctx.font = `500 15px ${palette.fontMono}`;
    ctx.textAlign = "right";
    ctx.fillText(
      `${String(plan.capacity.driveCount)}× ${plan.hddModelCode} · ${plan.capacity.usableTib.toFixed(1)} TiB · ${plan.power.averageWatts.toFixed(1)}W`,
      innerX + barAreaW,
      y + 4,
    );

    // Big total price + cost/TiB on right
    ctx.fillStyle = palette.foreground;
    ctx.font = `700 32px ${palette.fontMono}`;
    ctx.textAlign = "right";
    ctx.fillText(fmtWhole(plan.costs.total3yrTco), innerX + innerW, y + 6);

    ctx.fillStyle = palette.mutedForeground;
    ctx.font = `600 16px ${palette.fontMono}`;
    ctx.fillText(fmtPerTib(plan.costs.costPerUsableTib3yr), innerX + innerW, y + 46);

    // Left-aligned proportional segments only — NO background gray bar extending past barEndX
    const trackY = y + 32;
    const trackH = 44;

    const planScale = Math.min(1, plan.costs.total3yrTco / maxTotal);
    const activeEntries = segSpecs.map((s) => ({ ...s, amount: plan.costs[s.key] })).filter((s) => s.amount > 0);
    const totalGap = Math.max(0, activeEntries.length - 1) * 3;
    const drawableW = Math.max(0, barAreaW * planScale - totalGap);

    let segX = innerX;
    for (const seg of activeEntries) {
      const segW = Math.max(8, (seg.amount / Math.max(plan.costs.total3yrTco, 1)) * drawableW);
      drawRoundedRect(ctx, segX, trackY, segW, trackH, 4);
      ctx.fillStyle = seg.color;
      ctx.fill();

      const textFull = `${seg.label}: ${fmtWhole(seg.amount)}`;
      const textShort = fmtWhole(seg.amount);
      ctx.fillStyle = palette.primaryForeground;
      ctx.font = `600 14px ${palette.fontMono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (segW >= ctx.measureText(textFull).width + 18) {
        ctx.fillText(textFull, segX + segW / 2, trackY + trackH / 2 + 1);
      } else if (segW >= ctx.measureText(textShort).width + 14) {
        ctx.fillText(textShort, segX + segW / 2, trackY + trackH / 2 + 1);
      }
      segX += segW + 3;
    }

    const barEndX = Math.max(innerX, segX - 3);
    if (isSafeWinner && savingsDelta > 0 && innerX + barAreaW - barEndX >= 96) {
      ctx.fillStyle = palette.safeFg;
      ctx.font = `700 16px ${palette.fontMono}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`−${fmtWhole(savingsDelta)}`, barEndX + 12, trackY + trackH / 2 + 1);
    }
  };

  drawPlanBar(
    planA,
    t("tco.planA"),
    cursorY,
    comparison.winnerByTotalTco === "A" && !verdict.isSmrBlockedCheaper,
    comparison.totalSavingsAmount,
  );
  cursorY += 98;
  drawPlanBar(
    planB,
    t("tco.planB"),
    cursorY,
    comparison.winnerByTotalTco === "B" && !verdict.isSmrBlockedCheaper,
    comparison.totalSavingsAmount,
  );
  cursorY += 94;

  // 6-segment compact legend strip
  const legendColW = innerW / segSpecs.length;
  for (let i = 0; i < segSpecs.length; i += 1) {
    const seg = segSpecs[i];
    if (seg === undefined) {
      continue;
    }
    const lx = innerX + i * legendColW;
    ctx.fillStyle = seg.color;
    drawRoundedRect(ctx, lx, cursorY + 4, 14, 14, 3);
    ctx.fill();
    ctx.fillStyle = palette.foreground;
    ctx.font = `600 14px ${palette.fontSans}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(seg.label, lx + 20, cursorY + 3);

    ctx.fillStyle = palette.mutedForeground;
    ctx.font = `500 13px ${palette.fontMono}`;
    ctx.fillText(`A ${fmtWhole(planA.costs[seg.key])} · B ${fmtWhole(planB.costs[seg.key])}`, lx, cursorY + 24);
  }

  cursorY += 58;

  // 4. Localized SMR Warning Strip (if either plan has SMR)
  if (localized.smrAlertBanner !== null) {
    drawRoundedRect(ctx, innerX, cursorY, innerW, 42, 10);
    ctx.fillStyle = palette.dangerBg;
    ctx.fill();
    ctx.strokeStyle = palette.dangerAccent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.dangerFg;
    ctx.font = `700 15px ${palette.fontSans}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(truncateText(ctx, localized.smrAlertBanner, innerW - 32), innerX + 16, cursorY + 22);
    cursorY += 54;
  }

  // 5. Real Capacity, UPS & Pitfall Checks Matrix (100% localized pills)
  const matrixTop = cursorY;
  const matrixH = cardY + cardH - 68 - matrixTop;
  drawRoundedRect(ctx, innerX, matrixTop, innerW, matrixH, 14);
  ctx.fillStyle = palette.background;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const col1X = innerX + 24;
  const col2X = innerX + 380;
  const col3X = innerX + 910;

  ctx.fillStyle = palette.mutedForeground;
  ctx.font = `700 14px ${palette.fontSans}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(t("tco.pitfallsHeading"), col1X, matrixTop + 15);
  ctx.fillText(truncateText(ctx, `${t("tco.planA")} · ${planA.nasName}`, 490), col2X, matrixTop + 15);
  ctx.fillText(truncateText(ctx, `${t("tco.planB")} · ${planB.nasName}`, 490), col3X, matrixTop + 15);

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, matrixTop + 42);
  ctx.lineTo(innerX + innerW, matrixTop + 42);
  ctx.stroke();

  interface MatrixRowItem {
    readonly label: string;
    readonly textA: string;
    readonly statusA: TrafficLightStatus;
    readonly textB: string;
    readonly statusB: TrafficLightStatus;
  }

  const rows: readonly MatrixRowItem[] = [
    {
      label: t("tco.rowTranscode"),
      textA: localized.transcodeA.text,
      statusA: localized.transcodeA.status,
      textB: localized.transcodeB.text,
      statusB: localized.transcodeB.status,
    },
    {
      label: `${t("tco.rowSataLock")} / M.2`,
      textA: localized.lockA.text,
      statusA: localized.lockA.status,
      textB: localized.lockB.text,
      statusB: localized.lockB.status,
    },
    {
      label: t("tco.rowM2Lanes"),
      textA: localized.m2A.text,
      statusA: localized.m2A.status,
      textB: localized.m2B.text,
      statusB: localized.m2B.status,
    },
    {
      label: t("catalog.colTech"),
      textA: localized.driveTechA.text,
      statusA: localized.driveTechA.status,
      textB: localized.driveTechB.text,
      statusB: localized.driveTechB.status,
    },
    {
      label: t("tco.upsHeading"),
      textA: localized.upsA.text,
      statusA: localized.upsA.status,
      textB: localized.upsB.text,
      statusB: localized.upsB.status,
    },
    {
      label: t("tco.capacityHeading"),
      textA: localized.capacityA.text,
      statusA: localized.capacityA.status,
      textB: localized.capacityB.text,
      statusB: localized.capacityB.status,
    },
  ];

  const availableRowH = Math.max(38, Math.floor((matrixH - 48) / rows.length));
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (row === undefined) {
      continue;
    }
    const rowY = matrixTop + 46 + i * availableRowH;
    if (i > 0) {
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(innerX + 12, rowY - 3);
      ctx.lineTo(innerX + innerW - 12, rowY - 3);
      ctx.stroke();
    }

    ctx.fillStyle = palette.foreground;
    ctx.font = `600 15px ${palette.fontSans}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(truncateText(ctx, row.label, 330), col1X, rowY + availableRowH / 2 - 2);

    const colorsA = statusColors(palette, row.statusA);
    drawPill(
      ctx,
      col2X,
      rowY + (availableRowH - 30) / 2 - 2,
      truncateText(ctx, row.textA, 480),
      colorsA.bg,
      colorsA.fg,
      colorsA.accent,
      `600 14px ${palette.fontSans}`,
    );

    const colorsB = statusColors(palette, row.statusB);
    drawPill(
      ctx,
      col3X,
      rowY + (availableRowH - 30) / 2 - 2,
      truncateText(ctx, row.textB, 480),
      colorsB.bg,
      colorsB.fg,
      colorsB.accent,
      `600 14px ${palette.fontSans}`,
    );
  }

  // 6. Localized Human-Readable Footer
  const footerY = cardY + cardH - 34;
  ctx.fillStyle = palette.mutedForeground;
  ctx.font = `500 14px ${palette.fontSans}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(truncateText(ctx, localized.footerLeft, innerW - 280), innerX, footerY);

  ctx.textAlign = "right";
  ctx.font = `500 14px ${palette.fontMono}`;
  ctx.fillText(localized.footerRight, innerX + innerW, footerY);

  // Trigger download
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), "image/png");
  });
  if (blob === null) {
    throw new Error("Failed to encode PNG image blob.");
  }

  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `homenaswiki-tco-${planA.nasId}-vs-${planB.nasId}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}
