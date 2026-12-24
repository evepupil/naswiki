import { formatCurrency } from "@homenas/catalog";
import type {
  DriveLockEvalResult,
  TcoComparisonResult,
  TrafficLightStatus,
  TranscodeGradeResult,
} from "@homenas/nas-core";
import { createTranslator, getLocaleMeta, type Locale } from "@/lib/i18n";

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
    background: readToken(styles, "--background", "whitesmoke"),
    card: readToken(styles, "--card", "white"),
    foreground: readToken(styles, "--foreground", "black"),
    mutedForeground: readToken(styles, "--muted-foreground", "slategray"),
    border: readToken(styles, "--border", "lightgray"),
    secondary: readToken(styles, "--secondary", "gainsboro"),
    brand: readToken(styles, "--brand", "teal"),
    brandForeground: readToken(styles, "--brand-foreground", "white"),
    primaryForeground: readToken(styles, "--primary-foreground", "white"),
    safeBg: readToken(styles, "--safe-bg", "honeydew"),
    safeFg: readToken(styles, "--safe-fg", "darkgreen"),
    safeAccent: readToken(styles, "--safe-accent", "forestgreen"),
    cautionBg: readToken(styles, "--caution-bg", "cornsilk"),
    cautionFg: readToken(styles, "--caution-fg", "saddlebrown"),
    cautionAccent: readToken(styles, "--caution-accent", "darkorange"),
    dangerBg: readToken(styles, "--danger-bg", "mistyrose"),
    dangerFg: readToken(styles, "--danger-fg", "darkred"),
    dangerAccent: readToken(styles, "--danger-accent", "crimson"),
    tcoChassis: readToken(styles, "--tco-chassis", "teal"),
    tcoHdds: readToken(styles, "--tco-hdds", "royalblue"),
    tcoRam: readToken(styles, "--tco-ram", "slateblue"),
    tcoNvme: readToken(styles, "--tco-nvme", "darkcyan"),
    tcoUps: readToken(styles, "--tco-ups", "slategray"),
    tcoPower: readToken(styles, "--tco-power", "darkorange"),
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
 * Renders a high-resolution 1600×1000 PNG 3-Year TCO comparison share card
 * purely in the browser using active CSS custom property tokens, then downloads it.
 */
export async function exportTcoCardPng({ comparison, pitfalls, locale }: ExportTcoCardPngOptions): Promise<void> {
  if (typeof document === "undefined") {
    throw new Error("PNG export requires a browser document.");
  }

  const width = 1600;
  const height = 1000;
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

  // Outer engineering card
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
  let cursorY = cardY + 38;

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

  cursorY += 62;

  // Winner savings banner
  const winnerBannerText =
    comparison.winnerByTotalTco === "tie"
      ? t("tco.tieBanner")
      : t("tco.winnerBanner", {
          winner: comparison.winnerByTotalTco === "A" ? planA.nasName : planB.nasName,
          amount: fmtWhole(comparison.totalSavingsAmount),
          powerDelta: fmtWhole(comparison.powerSavingsAmount),
        });

  drawRoundedRect(ctx, innerX, cursorY, innerW, 46, 12);
  ctx.fillStyle = palette.safeBg;
  ctx.fill();
  ctx.strokeStyle = palette.safeAccent;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.safeFg;
  ctx.font = `700 18px ${palette.fontSans}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(truncateText(ctx, winnerBannerText, innerW - 36), innerX + 18, cursorY + 24);

  cursorY += 68;

  // 3. Dual 6-Segment Stacked Bars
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
  const drawPlanBar = (plan: typeof planA, tag: string, y: number): void => {
    ctx.fillStyle = palette.foreground;
    ctx.font = `700 20px ${palette.fontSans}`;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(truncateText(ctx, `${tag} · ${plan.nasName}`, barAreaW - 260), innerX, y);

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

    // Stacked Bar track
    const trackY = y + 32;
    const trackH = 44;
    drawRoundedRect(ctx, innerX, trackY, barAreaW, trackH, 6);
    ctx.fillStyle = palette.secondary;
    ctx.fill();

    const planScale = Math.min(1, plan.costs.total3yrTco / maxTotal);
    const activeEntries = segSpecs.map((s) => ({ ...s, amount: plan.costs[s.key] })).filter((s) => s.amount > 0);
    const totalGap = Math.max(0, activeEntries.length - 1) * 3;
    const drawableW = Math.max(0, barAreaW * planScale - totalGap);

    let segX = innerX;
    for (const seg of activeEntries) {
      const segW = Math.max(8, (seg.amount / Math.max(plan.costs.total3yrTco, 1)) * drawableW);
      drawRoundedRect(ctx, segX, trackY, segW, trackH, 3);
      ctx.fillStyle = seg.color;
      ctx.fill();

      const textFull = `${seg.label}: ${fmtWhole(seg.amount)}`;
      const textShort = fmtWhole(seg.amount);
      ctx.fillStyle = palette.primaryForeground;
      ctx.font = `600 14px ${palette.fontMono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (segW >= ctx.measureText(textFull).width + 16) {
        ctx.fillText(textFull, segX + segW / 2, trackY + trackH / 2 + 1);
      } else if (segW >= ctx.measureText(textShort).width + 12) {
        ctx.fillText(textShort, segX + segW / 2, trackY + trackH / 2 + 1);
      }
      segX += segW + 3;
    }
  };

  drawPlanBar(planA, t("tco.planA"), cursorY);
  cursorY += 100;
  drawPlanBar(planB, t("tco.planB"), cursorY);
  cursorY += 96;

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

  cursorY += 62;

  // 4. SMR Warning Strip (if either plan has SMR)
  const smrPlan = planA.capacity.smrDanger !== null ? planA : planB.capacity.smrDanger !== null ? planB : null;
  if (smrPlan !== null && smrPlan.capacity.smrDanger !== null) {
    drawRoundedRect(ctx, innerX, cursorY, innerW, 44, 10);
    ctx.fillStyle = palette.dangerBg;
    ctx.fill();
    ctx.strokeStyle = palette.dangerAccent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.dangerFg;
    ctx.font = `700 15px ${palette.fontSans}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      truncateText(ctx, `SMR RAID ALERT (${smrPlan.nasName}): ${smrPlan.capacity.smrDanger.reason}`, innerW - 32),
      innerX + 16,
      cursorY + 23,
    );
    cursorY += 58;
  }

  // 5. Real Capacity, UPS & 4 Pitfall Checks Matrix
  const matrixTop = cursorY;
  const matrixH = cardY + cardH - 72 - matrixTop;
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
  ctx.fillText(t("tco.pitfallsHeading"), col1X, matrixTop + 16);
  ctx.fillText(`${t("tco.planA")} · ${planA.nasName}`, col2X, matrixTop + 16);
  ctx.fillText(`${t("tco.planB")} · ${planB.nasName}`, col3X, matrixTop + 16);

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, matrixTop + 44);
  ctx.lineTo(innerX + innerW, matrixTop + 44);
  ctx.stroke();

  interface MatrixRowItem {
    readonly label: string;
    readonly textA: string;
    readonly statusA: TrafficLightStatus;
    readonly textB: string;
    readonly statusB: TrafficLightStatus;
  }

  const transcodeText = (res: TranscodeGradeResult | null): string => {
    if (res === null) {
      return "—";
    }
    if (!res.hasIgpu) {
      return `No iGPU (0× 4K)`;
    }
    return `${res.igpuName ?? "iGPU"} (~${String(res.est4kStreams)}× 4K)`;
  };

  const lockText = (res: DriveLockEvalResult): string => {
    const sataPart = res.sata.policy === "open" ? "SATA Open" : `SATA ${res.sata.policy}`;
    const m2Part =
      res.m2.policy === "open"
        ? "M.2 Open"
        : res.m2.policy === "not_applicable"
          ? "No M.2"
          : `M.2 Locked${res.m2.minOsVersion !== null ? ` (${res.m2.minOsVersion})` : ""}`;
    return `${sataPart} / ${m2Part}`;
  };

  const upsText = (plan: typeof planA): { readonly text: string; readonly status: TrafficLightStatus } => {
    if (plan.upsRuntime === null) {
      return { text: t("tco.upsNone"), status: "caution" };
    }
    return {
      text: `${plan.upsRuntime.estimatedRuntimeMinutes.toFixed(1)} min · ${plan.upsRuntime.loadPct.toFixed(0)}% peak (${plan.upsRuntime.upsWattRating}W)`,
      status: plan.upsRuntime.overallStatus,
    };
  };

  const upsA = upsText(planA);
  const upsB = upsText(planB);

  const rows: readonly MatrixRowItem[] = [
    {
      label: t("tco.rowTranscode"),
      textA: transcodeText(pitfalls.transcodeA),
      statusA: pitfalls.transcodeA?.status ?? "caution",
      textB: transcodeText(pitfalls.transcodeB),
      statusB: pitfalls.transcodeB?.status ?? "caution",
    },
    {
      label: `${t("tco.rowSataLock")} / M.2`,
      textA: lockText(pitfalls.driveLockA),
      statusA: pitfalls.driveLockA.overallStatus,
      textB: lockText(pitfalls.driveLockB),
      statusB: pitfalls.driveLockB.overallStatus,
    },
    {
      label: t("tco.rowM2Lanes"),
      textA: pitfalls.m2LanesA,
      statusA: pitfalls.driveLockA.m2SlotAnalysis.status,
      textB: pitfalls.m2LanesB,
      statusB: pitfalls.driveLockB.m2SlotAnalysis.status,
    },
    {
      label: t("tco.rowRamLimit"),
      textA: pitfalls.ramA,
      statusA: "safe",
      textB: pitfalls.ramB,
      statusB: "safe",
    },
    {
      label: t("tco.upsHeading"),
      textA: upsA.text,
      statusA: upsA.status,
      textB: upsB.text,
      statusB: upsB.status,
    },
    {
      label: t("tco.capacityHeading"),
      textA: `${planA.capacity.usableTib.toFixed(2)} TiB usable (${planA.capacity.rawTotalTb.toFixed(0)} TB ${planA.capacity.raidMode})`,
      statusA: planA.capacity.smrDanger !== null ? "danger" : "safe",
      textB: `${planB.capacity.usableTib.toFixed(2)} TiB usable (${planB.capacity.rawTotalTb.toFixed(0)} TB ${planB.capacity.raidMode})`,
      statusB: planB.capacity.smrDanger !== null ? "danger" : "safe",
    },
  ];

  const availableRowH = Math.max(40, Math.floor((matrixH - 52) / rows.length));
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (row === undefined) {
      continue;
    }
    const rowY = matrixTop + 48 + i * availableRowH;
    if (i > 0) {
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(innerX + 12, rowY - 4);
      ctx.lineTo(innerX + innerW - 12, rowY - 4);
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
      `600 14px ${palette.fontMono}`,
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
      `600 14px ${palette.fontMono}`,
    );
  }

  // 6. Provenance Watermark Footer
  const footerY = cardY + cardH - 38;
  ctx.fillStyle = palette.mutedForeground;
  ctx.font = `600 14px ${palette.fontMono}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("homenaswiki.com/tco-calculator · Zero affiliate links · Pure client-side math", innerX, footerY);

  ctx.textAlign = "right";
  const today = new Date().toISOString().slice(0, 10);
  ctx.fillText(`Generated ${today} · 26,280h (3 Yr)`, innerX + innerW, footerY);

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
  URL.revokeObjectURL(downloadUrl);
}
