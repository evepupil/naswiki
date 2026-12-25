import { formatCurrency, type CurrencyCode, type Locale, type NasModel } from "@homenas/catalog";
import type {
  DriveLockEvalResult,
  M2SlotAnalysis,
  TcoComparisonResult,
  TcoPlanResult,
  TrafficLightStatus,
  TranscodeGradeResult,
} from "@homenas/nas-core";
import { tWithFallback, type LocalizedFallbackMap, type SimpleTranslator } from "../shared/t-fallback";

const BCP47_BY_LOCALE: Readonly<Record<Locale, string>> = {
  en: "en-US",
  de: "de-DE",
  ja: "ja-JP",
  fr: "fr-FR",
  es: "es-ES",
  zh: "zh-CN",
};

const PLAN_SAVES_FALLBACKS: LocalizedFallbackMap = {
  en: "{plan} ({name}) saves {amount} over 3 years",
  de: "{plan} ({name}) spart {amount} in 3 Jahren",
  ja: "{plan}（{name}）は 3 年間で {amount} お得",
  fr: "{plan} ({name}) économise {amount} sur 3 ans",
  es: "{plan} ({name}) ahorra {amount} en 3 años",
  zh: "{plan}（{name}）3 年总花费省 {amount}",
};

const SMR_CHEAPER_FALLBACKS: LocalizedFallbackMap = {
  en: "{plan} ({name}) is {amount} cheaper only because it uses high-risk SMR drives — not recommended for RAID",
  de: "{plan} ({name}) ist nur {amount} günstiger wegen riskanter SMR-Laufwerke — nicht für RAID empfohlen",
  ja: "{plan}（{name}）が {amount} 安いのは高リスクな SMR HDD 使用のためです（RAID 非推奨）",
  fr: "{plan} ({name}) coûte {amount} de moins uniquement via des disques SMR risqués — déconseillé en RAID",
  es: "{plan} ({name}) cuesta {amount} menos solo por usar discos SMR de alto riesgo — no recomendado en RAID",
  zh: "{plan}（{name}）便宜 {amount} 但使用了高风险 SMR 叠瓦盘，不建议为了省钱冒阵列重建失败风险",
};

const M2_SYM_LOW_SPEED_FALLBACKS: LocalizedFallbackMap = {
  en: "Symmetric PCIe 3.0 x1 slots (not asymmetric), capped around 800–900 MB/s per slot.",
  de: "Symmetrische PCIe-3.0-x1-Slots (nicht asymmetrisch), begrenzt auf ca. 800–900 MB/s.",
  ja: "両スロットとも PCIe 3.0 x1（非対称ではありませんが、連続速度は約 800–900 MB/s 上限）。",
  fr: "Emplacements PCIe 3.0 x1 symétriques (non asymétriques), plafonnés à ~800–900 Mo/s.",
  es: "Ranuras PCIe 3.0 x1 simétricas (no asimétricas), limitadas a ~800–900 MB/s.",
  zh: "双槽均为低速 PCIe 3.0 x1（非通道不对称），连续读写上限约 800–900 MB/s。",
};

const PNG_FOOTER_FALLBACKS: LocalizedFallbackMap = {
  en: "Data: HomeNASWiki · Calculated with regional power rates and verified hardware specs",
  de: "Daten: HomeNASWiki · Berechnet mit regionalen Stromtarifen und geprüften Hardwaredaten",
  ja: "データ提供: HomeNASWiki · 地域別電気代目安と実測ハードウェア仕様に基づく試算",
  fr: "Données : HomeNASWiki · Calculé selon les tarifs électriques locaux et fiches vérifiées",
  es: "Datos: HomeNASWiki · Calculado con tarifas eléctricas locales y especificaciones verificadas",
  zh: "数据来源 HomeNASWiki · 按当地参考电价与实测硬件参数测算",
};

const PNG_TRANSCODE_NO_IGPU_FALLBACKS: LocalizedFallbackMap = {
  en: "No iGPU (0× 4K)",
  de: "Keine iGPU (0× 4K)",
  ja: "iGPU なし（4K 変換不可）",
  fr: "Sans iGPU (0× 4K)",
  es: "Sin iGPU (0× 4K)",
  zh: "无核显（不支持 4K 硬解）",
};

const PNG_TRANSCODE_HW_FALLBACKS: LocalizedFallbackMap = {
  en: "{engine} (~{streams}× 4K)",
  de: "{engine} (~{streams}× 4K)",
  ja: "{engine}（約 {streams} 路 4K）",
  fr: "{engine} (~{streams}× 4K)",
  es: "{engine} (~{streams}× 4K)",
  zh: "{engine}（约 {streams} 路 4K）",
};

const PNG_LOCK_OPEN_FALLBACKS: LocalizedFallbackMap = {
  en: "SATA & M.2 Open",
  de: "SATA & M.2 offen",
  ja: "SATA・M.2 制限なし",
  fr: "SATA & M.2 ouverts",
  es: "SATA y M.2 abiertos",
  zh: "SATA 与 M.2 全部开放",
};

const PNG_LOCK_M2_HCL_FALLBACKS: LocalizedFallbackMap = {
  en: "SATA Open · M.2 HCL Required",
  de: "SATA offen · M.2 HCL-Pflicht",
  ja: "SATA 開放 · M.2 認証盤必須",
  fr: "SATA ouvert · M.2 HCL requis",
  es: "SATA abierto · M.2 HCL requerido",
  zh: "SATA 开放 · M.2 需认证盘",
};

const PNG_LOCK_LOCKED_FALLBACKS: LocalizedFallbackMap = {
  en: "Vendor Drive Lock",
  de: "Hersteller-Laufwerkssperre",
  ja: "純正ドライブ制限あり",
  fr: "Verrouillage constructeur",
  es: "Bloqueo de discos del fabricante",
  zh: "存在厂商硬盘锁限制",
};

const PNG_SMR_DANGER_FALLBACKS: LocalizedFallbackMap = {
  en: "SMR High Risk (Avoid RAID)",
  de: "SMR hohes Risiko (kein RAID)",
  ja: "SMR 高リスク（RAID 非推奨）",
  fr: "SMR risque élevé (éviter RAID)",
  es: "SMR alto riesgo (evitar RAID)",
  zh: "SMR 叠瓦盘高危（禁入 RAID）",
};

const PNG_CMR_SAFE_FALLBACKS: LocalizedFallbackMap = {
  en: "CMR · RAID Safe",
  de: "CMR · RAID-sicher",
  ja: "CMR · RAID 安全",
  fr: "CMR · Sûr pour RAID",
  es: "CMR · Seguro para RAID",
  zh: "CMR 垂直盘 · RAID 安全",
};

const PNG_M2_ASYM_FALLBACKS: LocalizedFallbackMap = {
  en: "Asymmetric M.2 lanes",
  de: "Asymmetrische M.2-Lanes",
  ja: "M.2 レーン非対称",
  fr: "Lignes M.2 asymétriques",
  es: "Carriles M.2 asimétricos",
  zh: "M.2 通道不对称降速",
};

const PNG_M2_SYM_LOW_FALLBACKS: LocalizedFallbackMap = {
  en: "Symmetric PCIe 3.0 x1 cap",
  de: "Symmetrisch PCIe 3.0 x1 Limit",
  ja: "両槽 PCIe 3.0 x1 低速上限",
  fr: "Symétrique PCIe 3.0 x1 limité",
  es: "Simétrico PCIe 3.0 x1 limitado",
  zh: "双槽对称 PCIe 3.0 x1 限速",
};

const PNG_M2_FULL_FALLBACKS: LocalizedFallbackMap = {
  en: "Full-speed M.2 NVMe",
  de: "Volle M.2-NVMe-Bandbreite",
  ja: "M.2 NVMe 標準速度",
  fr: "M.2 NVMe pleine vitesse",
  es: "M.2 NVMe velocidad normal",
  zh: "M.2 通道无降速瓶颈",
};

const PNG_M2_NONE_FALLBACKS: LocalizedFallbackMap = {
  en: "No onboard M.2",
  de: "Kein M.2-Slot",
  ja: "M.2 スロットなし",
  fr: "Sans M.2 interne",
  es: "Sin M.2 interno",
  zh: "无板载 M.2 槽位",
};

const PNG_CAPACITY_USABLE_FALLBACKS: LocalizedFallbackMap = {
  en: "{tib} TiB usable ({raw} TB {raid})",
  de: "{tib} TiB nutzbar ({raw} TB {raid})",
  ja: "実効 {tib} TiB（標称 {raw} TB {raid}）",
  fr: "{tib} Tio utile ({raw} To {raid})",
  es: "{tib} TiB útil ({raw} TB {raid})",
  zh: "可用 {tib} TiB（标称 {raw} TB {raid}）",
};

const PNG_UPS_TEXT_FALLBACKS: LocalizedFallbackMap = {
  en: "{min} min · {pct}% peak ({w}W)",
  de: "{min} Min. · {pct}% Spitze ({w}W)",
  ja: "約 {min} 分 · 負荷 {pct}%（{w}W）",
  fr: "{min} min · pic {pct}% ({w}W)",
  es: "{min} min · pico {pct}% ({w}W)",
  zh: "续航约 {min} 分钟 · 峰值 {pct}%（{w}W）",
};

const PNG_SMR_ALERT_PREFIX: LocalizedFallbackMap = {
  en: "SMR RAID Warning ({plan} · {name}): Shingled drives risk stalling during RAID rebuilds.",
  de: "SMR-RAID-Warnung ({plan} · {name}): SMR-Laufwerke riskieren Abbrüche beim RAID-Rebuild.",
  ja: "SMR RAID 警告（{plan} · {name}）：SMR 方式の HDD は RAID 再構築時に失敗する危険があります。",
  fr: "Alerte RAID SMR ({plan} · {name}) : les disques SMR risquent d'échouer en reconstruction RAID.",
  es: "Alerta RAID SMR ({plan} · {name}): los discos SMR pueden fallar al reconstruir el RAID.",
  zh: "SMR 叠瓦盘高危警示（{plan} · {name}）：叠瓦盘在多盘 RAID 重建时极易掉盘卡死，请替换为 CMR 硬盘。",
};

const PNG_GENERATED_FALLBACKS: LocalizedFallbackMap = {
  en: "{date} · 3-Yr (26,280h)",
  de: "{date} · 3 J. (26.280 Std.)",
  ja: "{date} · 3年間（26,280 時間）",
  fr: "{date} · 3 ans (26 280 h)",
  es: "{date} · 3 años (26.280 h)",
  zh: "{date} · 3 年（26,280 小时）",
};

export interface TcoHeadlineVerdict {
  readonly tone: "safe" | "danger" | "neutral";
  readonly isSmrBlockedCheaper: boolean;
  readonly winnerSlot: "A" | "B" | null;
  readonly text: string;
}

/**
 * Computes the top TCO summary banner verdict.
 * - Explicitly includes Plan A / Plan B so identical-model comparisons stay unambiguous.
 * - Hard redline: if the cheaper plan triggers an SMR RAID danger block, NEVER endorses it
 *   in green; switches to a danger warning explaining the low price comes from risky SMR drives.
 */
export function resolveTcoHeadlineVerdict(
  comparison: TcoComparisonResult,
  locale: Locale,
  t: SimpleTranslator,
): TcoHeadlineVerdict {
  if (comparison.winnerByTotalTco === "tie") {
    return {
      tone: "neutral",
      isSmrBlockedCheaper: false,
      winnerSlot: null,
      text: t("tco.tieBanner"),
    };
  }

  const winnerSlot = comparison.winnerByTotalTco;
  const winnerPlan = winnerSlot === "A" ? comparison.planA : comparison.planB;
  const planTag = winnerSlot === "A" ? t("tco.planA") : t("tco.planB");
  const formattedAmount = formatCurrency(comparison.totalSavingsAmount, comparison.currency, {
    locale: BCP47_BY_LOCALE[locale],
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  });

  if (winnerPlan.capacity.smrDanger !== null) {
    return {
      tone: "danger",
      isSmrBlockedCheaper: true,
      winnerSlot,
      text: tWithFallback(t, locale, "tco.smrCheaperWarning", SMR_CHEAPER_FALLBACKS, {
        plan: planTag,
        name: winnerPlan.nasName,
        amount: formattedAmount,
      }),
    };
  }

  return {
    tone: "safe",
    isSmrBlockedCheaper: false,
    winnerSlot,
    text: tWithFallback(t, locale, "tco.planSaves", PLAN_SAVES_FALLBACKS, {
      plan: planTag,
      name: winnerPlan.nasName,
      amount: formattedAmount,
    }),
  };
}

export interface M2AuditMessage {
  readonly kind: "asymmetric" | "symmetric_low_speed";
  readonly text: string;
}

/**
 * Distinguishes true asymmetric M.2 lane splits from symmetric PCIe 3.0 x1 bandwidth caps
 * so symmetric models like TerraMaster F4-424 Pro and QNAP TS-464 are never mislabeled asymmetric.
 */
export function resolveM2AuditMessage(
  analysis: M2SlotAnalysis,
  locale: Locale,
  t: SimpleTranslator,
): M2AuditMessage | null {
  if (analysis.isAsymmetric) {
    return {
      kind: "asymmetric",
      text: t("detail.m2AsymmetricWarning"),
    };
  }
  if (analysis.hasPcie3x1Bottleneck || analysis.warnings.length > 0) {
    return {
      kind: "symmetric_low_speed",
      text: tWithFallback(t, locale, "tco.m2SymLowSpeedNote", M2_SYM_LOW_SPEED_FALLBACKS),
    };
  }
  return null;
}

export interface BaysExceededCheck {
  readonly exceeded: boolean;
  readonly nativeSataBays: number;
}

/**
 * Checks whether the chosen mechanical drive count exceeds the NAS chassis's native SATA bays.
 */
export function checkBaysExceeded(
  nas: Pick<NasModel, "bays_35_sata" | "bays_25_dedicated">,
  selectedDriveCount: number,
): BaysExceededCheck {
  const nativeSataBays = nas.bays_35_sata + nas.bays_25_dedicated;
  return {
    exceeded: nativeSataBays > 0 && selectedDriveCount > nativeSataBays,
    nativeSataBays,
  };
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  switch (currency) {
    case "USD":
      return "$";
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    case "JPY":
    case "CNY":
      return "¥";
  }
}

function formatEngineShortName(res: TranscodeGradeResult): string {
  switch (res.transcodeEngine) {
    case "quicksync":
      return "QuickSync";
    case "vcn":
      return "AMD VCN";
    case "rkmpp":
      return "RKMPP";
    case "other_igpu":
      return "iGPU";
    case "none":
      return "";
  }
}

export interface PngPillPair {
  readonly text: string;
  readonly status: TrafficLightStatus;
}

export interface LocalizedPngLabels {
  readonly transcodeA: PngPillPair;
  readonly transcodeB: PngPillPair;
  readonly lockA: PngPillPair;
  readonly lockB: PngPillPair;
  readonly m2A: PngPillPair;
  readonly m2B: PngPillPair;
  readonly driveTechA: PngPillPair;
  readonly driveTechB: PngPillPair;
  readonly upsA: PngPillPair;
  readonly upsB: PngPillPair;
  readonly capacityA: PngPillPair;
  readonly capacityB: PngPillPair;
  readonly smrAlertBanner: string | null;
  readonly footerLeft: string;
  readonly footerRight: string;
}

function formatPngTranscodePill(res: TranscodeGradeResult | null, locale: Locale, t: SimpleTranslator): PngPillPair {
  if (res === null) {
    return { text: "—", status: "caution" };
  }
  if (!res.hasIgpu || res.est4kStreams <= 0) {
    return {
      text: tWithFallback(t, locale, "tco.png.transcodeNoIgpu", PNG_TRANSCODE_NO_IGPU_FALLBACKS),
      status: res.status,
    };
  }
  return {
    text: tWithFallback(t, locale, "tco.png.transcodeHw", PNG_TRANSCODE_HW_FALLBACKS, {
      engine: formatEngineShortName(res),
      streams: res.est4kStreams,
    }),
    status: res.status,
  };
}

function formatPngDriveLockPill(lock: DriveLockEvalResult, locale: Locale, t: SimpleTranslator): PngPillPair {
  const m2Open = lock.m2.policy === "open" || lock.m2.policy === "not_applicable";
  if (lock.sata.policy === "open" && m2Open) {
    return {
      text: tWithFallback(t, locale, "tco.png.lockOpen", PNG_LOCK_OPEN_FALLBACKS),
      status: lock.overallStatus,
    };
  }
  if (lock.sata.policy === "open" && !m2Open) {
    return {
      text: tWithFallback(t, locale, "tco.png.lockM2Hcl", PNG_LOCK_M2_HCL_FALLBACKS),
      status: lock.overallStatus,
    };
  }
  return {
    text: tWithFallback(t, locale, "tco.png.lockLocked", PNG_LOCK_LOCKED_FALLBACKS),
    status: lock.overallStatus,
  };
}

function formatPngM2Pill(analysis: M2SlotAnalysis, locale: Locale, t: SimpleTranslator): PngPillPair {
  if (analysis.slotCount === 0) {
    return {
      text: tWithFallback(t, locale, "tco.png.m2None", PNG_M2_NONE_FALLBACKS),
      status: "safe",
    };
  }
  if (analysis.isAsymmetric) {
    return {
      text: tWithFallback(t, locale, "tco.png.m2Asym", PNG_M2_ASYM_FALLBACKS),
      status: analysis.status,
    };
  }
  if (analysis.hasPcie3x1Bottleneck) {
    return {
      text: tWithFallback(t, locale, "tco.png.m2SymLow", PNG_M2_SYM_LOW_FALLBACKS),
      status: analysis.status,
    };
  }
  return {
    text: tWithFallback(t, locale, "tco.png.m2Full", PNG_M2_FULL_FALLBACKS),
    status: analysis.status,
  };
}

function formatPngDriveTechPill(plan: TcoPlanResult, locale: Locale, t: SimpleTranslator): PngPillPair {
  if (plan.capacity.smrDanger !== null || plan.capacity.recordingRisk.isSmr) {
    return {
      text: tWithFallback(t, locale, "tco.png.smrDanger", PNG_SMR_DANGER_FALLBACKS),
      status: "danger",
    };
  }
  return {
    text: tWithFallback(t, locale, "tco.png.cmrSafe", PNG_CMR_SAFE_FALLBACKS),
    status: "safe",
  };
}

function formatPngUpsPill(plan: TcoPlanResult, locale: Locale, t: SimpleTranslator): PngPillPair {
  if (plan.upsRuntime === null) {
    return { text: t("tco.upsNone"), status: "caution" };
  }
  return {
    text: tWithFallback(t, locale, "tco.png.upsSummary", PNG_UPS_TEXT_FALLBACKS, {
      min: plan.upsRuntime.estimatedRuntimeMinutes.toFixed(1),
      pct: plan.upsRuntime.loadPct.toFixed(0),
      w: plan.upsRuntime.upsWattRating,
    }),
    status: plan.upsRuntime.overallStatus,
  };
}

function formatPngCapacityPill(plan: TcoPlanResult, locale: Locale, t: SimpleTranslator): PngPillPair {
  return {
    text: tWithFallback(t, locale, "tco.png.capacitySummary", PNG_CAPACITY_USABLE_FALLBACKS, {
      tib: plan.capacity.usableTib.toFixed(2),
      raw: plan.capacity.rawTotalTb.toFixed(0),
      raid: plan.capacity.raidMode.toUpperCase(),
    }),
    status: plan.capacity.smrDanger !== null ? "danger" : "safe",
  };
}

/**
 * Builds fully localized 6-language pill strings and footer text for the Canvas PNG export,
 * ensuring zero stray English labels or marketing filler in any locale.
 */
export function buildLocalizedPngLabels(params: {
  readonly comparison: TcoComparisonResult;
  readonly transcodeA: TranscodeGradeResult | null;
  readonly transcodeB: TranscodeGradeResult | null;
  readonly driveLockA: DriveLockEvalResult;
  readonly driveLockB: DriveLockEvalResult;
  readonly locale: Locale;
  readonly t: SimpleTranslator;
  readonly dateIso?: string;
}): LocalizedPngLabels {
  const { comparison, transcodeA, transcodeB, driveLockA, driveLockB, locale, t } = params;
  const { planA, planB } = comparison;
  const dateStr = params.dateIso ?? new Date().toISOString().slice(0, 10);

  let smrAlertBanner: string | null = null;
  if (planA.capacity.smrDanger !== null) {
    smrAlertBanner = tWithFallback(t, locale, "tco.png.smrAlertLine", PNG_SMR_ALERT_PREFIX, {
      plan: t("tco.planA"),
      name: planA.nasName,
    });
  } else if (planB.capacity.smrDanger !== null) {
    smrAlertBanner = tWithFallback(t, locale, "tco.png.smrAlertLine", PNG_SMR_ALERT_PREFIX, {
      plan: t("tco.planB"),
      name: planB.nasName,
    });
  }

  return {
    transcodeA: formatPngTranscodePill(transcodeA, locale, t),
    transcodeB: formatPngTranscodePill(transcodeB, locale, t),
    lockA: formatPngDriveLockPill(driveLockA, locale, t),
    lockB: formatPngDriveLockPill(driveLockB, locale, t),
    m2A: formatPngM2Pill(driveLockA.m2SlotAnalysis, locale, t),
    m2B: formatPngM2Pill(driveLockB.m2SlotAnalysis, locale, t),
    driveTechA: formatPngDriveTechPill(planA, locale, t),
    driveTechB: formatPngDriveTechPill(planB, locale, t),
    upsA: formatPngUpsPill(planA, locale, t),
    upsB: formatPngUpsPill(planB, locale, t),
    capacityA: formatPngCapacityPill(planA, locale, t),
    capacityB: formatPngCapacityPill(planB, locale, t),
    smrAlertBanner,
    footerLeft: tWithFallback(t, locale, "tco.png.footer", PNG_FOOTER_FALLBACKS),
    footerRight: tWithFallback(t, locale, "tco.png.generated", PNG_GENERATED_FALLBACKS, { date: dateStr }),
  };
}
