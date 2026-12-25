import type { ConfidenceTier, NasModel } from "@homenas/catalog";
import type { ScreenerDimension, TrafficLightStatus } from "@homenas/nas-core";
import { createTranslator, type Locale } from "@/lib/i18n";

export interface ScreenerExtraCopy {
  readonly immichAiLabel: string;
  readonly immichAiHint: string;
  readonly heavyVmLabel: string;
  readonly heavyVmHint: string;
  readonly requireEccLabel: string;
  readonly requireEccHint: string;
  readonly allowScriptLabel: string;
  readonly allowScriptHint: string;
  readonly lan10gNative: string;
  readonly lan10gOrPcie: string;
  readonly storageTypeLabel: string;
  readonly storageAll: string;
  readonly storageHddHybrid: string;
  readonly storageAllFlash: string;
  readonly baysAny: string;
  readonly bayPreset2: string;
  readonly bayPreset4: string;
  readonly bayPreset6: string;
  readonly bayPreset8Plus: string;
  readonly budgetEnable: string;
  readonly budgetMaxHint: string;
  readonly scoreBadge: string;
  readonly rankLabel: string;
  readonly showMatchingOnly: string;
  readonly showAllModels: string;
  readonly showMoreExcluded: string;
  readonly showFewerExcluded: string;
  readonly invalidUrlNotice: string;
  readonly dismiss: string;
  readonly relaxEccBtn: string;
  readonly relaxStreamsBtn: string;
  readonly relaxStorageTypeBtn: string;
  readonly tightestRedlinePrefix: string;
  readonly m2AsymmetricTag: string;
  readonly m2Gen3x1Tag: string;
  readonly m2NoSlots: string;
  readonly slotsShort: string;
  readonly scriptUnlockTag: string;
  readonly eccTag: string;
  readonly noIgpuShort: string;
  readonly bayUnitShort: string;
  readonly dimLabels: Readonly<Record<ScreenerDimension, string>>;
}

const EXTRA_COPY: Readonly<Record<Locale, ScreenerExtraCopy>> = {
  en: {
    immichAiLabel: "Immich photo AI indexing",
    immichAiHint: "Targets >=8GB RAM and prefers Intel OpenVINO iGPU.",
    heavyVmLabel: "Heavy Docker / VM stack",
    heavyVmHint: "Raises minimum usable RAM floor to 16GB.",
    requireEccLabel: "Require ECC memory",
    requireEccHint: "Excludes non-ECC consumer boards.",
    allowScriptLabel: "Allow 007revad M.2 unlock script",
    allowScriptHint: "Treats script-unlockable M.2 bays as Caution instead of Fail.",
    lan10gNative: "10GbE native",
    lan10gOrPcie: "10GbE / PCIe",
    storageTypeLabel: "Storage form",
    storageAll: "All",
    storageHddHybrid: "HDD & Hybrid",
    storageAllFlash: "All-Flash NVMe",
    baysAny: "Any (incl. All-Flash)",
    bayPreset2: "2-Bay",
    bayPreset4: "4-Bay",
    bayPreset6: "6-Bay",
    bayPreset8Plus: "8+ Bay",
    budgetEnable: "Cap budget",
    budgetMaxHint: "Up to",
    scoreBadge: "Score",
    rankLabel: "Pick",
    showMatchingOnly: "Matching only",
    showAllModels: "Include excluded",
    showMoreExcluded: "Show all excluded models",
    showFewerExcluded: "Show top excluded only",
    invalidUrlNotice: "Malformed share parameters were detected and safely reset to default screener settings.",
    dismiss: "Dismiss",
    relaxEccBtn: "Disable mandatory ECC",
    relaxStreamsBtn: "Lower to 2x 4K streams",
    relaxStorageTypeBtn: "Include all storage forms",
    tightestRedlinePrefix: "Tightest blocker:",
    m2AsymmetricTag: "Asymmetric lanes",
    m2Gen3x1Tag: "PCIe 3.0 x1 cap",
    m2NoSlots: "No M.2",
    slotsShort: "slots",
    scriptUnlockTag: "007revad script",
    eccTag: "ECC",
    noIgpuShort: "No iGPU",
    bayUnitShort: "{n}-Bay",
    dimLabels: {
      transcode: "4K Transcode",
      drive_lock: "Drive Lock",
      memory: "RAM & ECC",
      network: "Networking",
      noise: "Idle Noise",
      bays_budget: "Bays & Budget",
    },
  },
  de: {
    immichAiLabel: "Immich Foto-KI-Indexierung",
    immichAiHint: "Erfordert mind. 8 GB RAM und bevorzugt Intel OpenVINO iGPU.",
    heavyVmLabel: "Schwere Docker- / VM-Last",
    heavyVmHint: "Hebt die Mindest-RAM-Grenze auf 16 GB an.",
    requireEccLabel: "ECC-Speicher erzwingen",
    requireEccHint: "Schließt Mainboards ohne ECC aus.",
    allowScriptLabel: "007revad M.2-Skript erlauben",
    allowScriptHint: "Bewertet skriptfähige M.2-Pools als Achtung statt Ausschluss.",
    lan10gNative: "10GbE nativ",
    lan10gOrPcie: "10GbE / PCIe",
    storageTypeLabel: "Speicherbauform",
    storageAll: "Alle",
    storageHddHybrid: "HDD & Hybrid",
    storageAllFlash: "All-Flash NVMe",
    baysAny: "Alle (inkl. All-Flash)",
    bayPreset2: "2-Bay",
    bayPreset4: "4-Bay",
    bayPreset6: "6-Bay",
    bayPreset8Plus: "8+ Bay",
    budgetEnable: "Budget begrenzen",
    budgetMaxHint: "Bis zu",
    scoreBadge: "Punkte",
    rankLabel: "Tipp",
    showMatchingOnly: "Nur Treffer",
    showAllModels: "Inkl. ausgeschlossene",
    showMoreExcluded: "Alle ausgeschlossenen Modelle zeigen",
    showFewerExcluded: "Nur Top-Ausschlüsse zeigen",
    invalidUrlNotice: "Ungültige Freigabeparameter erkannt und sicher auf Standardwerte zurückgesetzt.",
    dismiss: "Schließen",
    relaxEccBtn: "ECC-Pflicht aufheben",
    relaxStreamsBtn: "Auf 2x 4K senken",
    relaxStorageTypeBtn: "Alle Speicherbauformen anzeigen",
    tightestRedlinePrefix: "Strengster Blocker:",
    m2AsymmetricTag: "Asymmetrische Lanes",
    m2Gen3x1Tag: "PCIe 3.0 x1 Limit",
    m2NoSlots: "Kein M.2",
    slotsShort: "Slots",
    scriptUnlockTag: "007revad-Skript",
    eccTag: "ECC",
    noIgpuShort: "Keine iGPU",
    bayUnitShort: "{n}-Bay",
    dimLabels: {
      transcode: "4K-Transcoding",
      drive_lock: "HDD-Sperre",
      memory: "RAM & ECC",
      network: "Netzwerk",
      noise: "Lautstärke",
      bays_budget: "Bays & Budget",
    },
  },
  ja: {
    immichAiLabel: "Immich 写真 AI 解析",
    immichAiHint: "8GB 以上のメモリと Intel OpenVINO iGPU を推奨します。",
    heavyVmLabel: "高負荷 Docker / 仮想マシン",
    heavyVmHint: "必要メモリの下限を 16GB に引き上げます。",
    requireEccLabel: "ECC メモリ必須",
    requireEccHint: "非 ECC モデルを除外します。",
    allowScriptLabel: "007revad M.2 解除スクリプトを許容",
    allowScriptHint: "スクリプト解除可能な M.2 制限を注意扱いにします。",
    lan10gNative: "10GbE 標準",
    lan10gOrPcie: "10GbE / PCIe",
    storageTypeLabel: "ストレージ構成",
    storageAll: "すべて",
    storageHddHybrid: "HDD・ハイブリッド",
    storageAllFlash: "オールフラッシュ NVMe",
    baysAny: "指定なし（全フラッシュ含む）",
    bayPreset2: "2ベイ",
    bayPreset4: "4ベイ",
    bayPreset6: "6ベイ",
    bayPreset8Plus: "8ベイ以上",
    budgetEnable: "予算上限を設定",
    budgetMaxHint: "上限",
    scoreBadge: "適合度",
    rankLabel: "候補",
    showMatchingOnly: "適合モデルのみ",
    showAllModels: "除外モデルも表示",
    showMoreExcluded: "すべての除外モデルを表示",
    showFewerExcluded: "主要モデルのみ表示",
    invalidUrlNotice: "共有リンクのパラメータが不正だったため、既定条件へ安全に復元しました。",
    dismiss: "閉じる",
    relaxEccBtn: "ECC 必須を解除",
    relaxStreamsBtn: "4K 変換を 2 本へ緩和",
    relaxStorageTypeBtn: "すべてのストレージ構成を表示",
    tightestRedlinePrefix: "最大の除外要因:",
    m2AsymmetricTag: "レーン非対称",
    m2Gen3x1Tag: "PCIe 3.0 x1 上限",
    m2NoSlots: "M.2 なし",
    slotsShort: "スロット",
    scriptUnlockTag: "007revad 対応",
    eccTag: "ECC",
    noIgpuShort: "iGPU なし",
    bayUnitShort: "{n}ベイ",
    dimLabels: {
      transcode: "4K 変換",
      drive_lock: "HDD ロック",
      memory: "メモリ・ECC",
      network: "LAN",
      noise: "静音性",
      bays_budget: "ベイ・予算",
    },
  },
  fr: {
    immichAiLabel: "Indexation photo IA Immich",
    immichAiHint: "Vise >=8 Go RAM et privilégie l'iGPU Intel OpenVINO.",
    heavyVmLabel: "Docker intensif / Machines virtuelles",
    heavyVmHint: "Relève le plancher mémoire à 16 Go.",
    requireEccLabel: "Exiger la mémoire ECC",
    requireEccHint: "Exclut les plateformes sans support ECC.",
    allowScriptLabel: "Autoriser le script M.2 007revad",
    allowScriptHint: "Classe les baies M.2 déblocables en Attention au lieu d'Exclu.",
    lan10gNative: "10GbE natif",
    lan10gOrPcie: "10GbE / PCIe",
    storageTypeLabel: "Format de stockage",
    storageAll: "Tous",
    storageHddHybrid: "HDD & Hybride",
    storageAllFlash: "Tout-Flash NVMe",
    baysAny: "Tous (Tout-Flash inclus)",
    bayPreset2: "2 baies",
    bayPreset4: "4 baies",
    bayPreset6: "6 baies",
    bayPreset8Plus: "8+ baies",
    budgetEnable: "Plafonner le budget",
    budgetMaxHint: "Jusqu'à",
    scoreBadge: "Score",
    rankLabel: "Choix",
    showMatchingOnly: "Compatibles uniquement",
    showAllModels: "Inclure les exclus",
    showMoreExcluded: "Afficher tous les modèles exclus",
    showFewerExcluded: "Afficher la sélection principale",
    invalidUrlNotice: "Paramètres d'URL invalides détectés et réinitialisés aux valeurs par défaut.",
    dismiss: "Fermer",
    relaxEccBtn: "Désactiver ECC obligatoire",
    relaxStreamsBtn: "Passer à 2 flux 4K",
    relaxStorageTypeBtn: "Inclure tous les formats",
    tightestRedlinePrefix: "Blocage principal :",
    m2AsymmetricTag: "Lignes asymétriques",
    m2Gen3x1Tag: "Limite PCIe 3.0 x1",
    m2NoSlots: "Sans M.2",
    slotsShort: "slots",
    scriptUnlockTag: "Script 007revad",
    eccTag: "ECC",
    noIgpuShort: "Sans iGPU",
    bayUnitShort: "{n} baies",
    dimLabels: {
      transcode: "Transcodage 4K",
      drive_lock: "Verrouillage",
      memory: "RAM & ECC",
      network: "Réseau",
      noise: "Bruit",
      bays_budget: "Baies & Budget",
    },
  },
  es: {
    immichAiLabel: "Indexación foto IA Immich",
    immichAiHint: "Requiere >=8 GB RAM y prioriza iGPU Intel OpenVINO.",
    heavyVmLabel: "Docker intensivo / Máquinas virtuales",
    heavyVmHint: "Eleva el mínimo de RAM usable a 16 GB.",
    requireEccLabel: "Exigir memoria ECC",
    requireEccHint: "Excluye placas sin soporte ECC.",
    allowScriptLabel: "Permitir script M.2 007revad",
    allowScriptHint: "Marca las bahías M.2 desbloqueables como Precaución.",
    lan10gNative: "10GbE nativo",
    lan10gOrPcie: "10GbE / PCIe",
    storageTypeLabel: "Formato de almacenamiento",
    storageAll: "Todos",
    storageHddHybrid: "HDD e Híbrido",
    storageAllFlash: "All-Flash NVMe",
    baysAny: "Cualquiera (incl. All-Flash)",
    bayPreset2: "2 bahías",
    bayPreset4: "4 bahías",
    bayPreset6: "6 bahías",
    bayPreset8Plus: "8+ bahías",
    budgetEnable: "Limitar presupuesto",
    budgetMaxHint: "Hasta",
    scoreBadge: "Puntos",
    rankLabel: "Top",
    showMatchingOnly: "Solo compatibles",
    showAllModels: "Incluir excluidos",
    showMoreExcluded: "Mostrar todos los excluidos",
    showFewerExcluded: "Mostrar solo destacados",
    invalidUrlNotice: "Se detectaron parámetros de enlace inválidos y se restauraron los valores predeterminados.",
    dismiss: "Cerrar",
    relaxEccBtn: "Quitar ECC obligatorio",
    relaxStreamsBtn: "Bajar a 2 flujos 4K",
    relaxStorageTypeBtn: "Mostrar todos los formatos",
    tightestRedlinePrefix: "Filtro más estricto:",
    m2AsymmetricTag: "Carriles asimétricos",
    m2Gen3x1Tag: "Límite PCIe 3.0 x1",
    m2NoSlots: "Sin M.2",
    slotsShort: "ranuras",
    scriptUnlockTag: "Script 007revad",
    eccTag: "ECC",
    noIgpuShort: "Sin iGPU",
    bayUnitShort: "{n} bahías",
    dimLabels: {
      transcode: "Transcodificación 4K",
      drive_lock: "Bloqueo",
      memory: "RAM y ECC",
      network: "Red",
      noise: "Ruido",
      bays_budget: "Bahías y Presupuesto",
    },
  },
  zh: {
    immichAiLabel: "Immich 照片 AI 索引",
    immichAiHint: "建议 ≥8GB 内存，优先支持 Intel OpenVINO 核显加速。",
    heavyVmLabel: "重度 Docker / 虚拟机",
    heavyVmHint: "自动将最低可用内存基线提升至 16GB。",
    requireEccLabel: "强制要求 ECC 内存",
    requireEccHint: "过滤不支持 ECC 纠错内存的消费级主板。",
    allowScriptLabel: "允许运行 007revad M.2 解锁脚本",
    allowScriptHint: "允许脚本解锁的 M.2 盘位显示为注意提示，不再直接淘汰。",
    lan10gNative: "原生 10GbE",
    lan10gOrPcie: "10GbE / 预留 PCIe",
    storageTypeLabel: "存储形态",
    storageAll: "全部",
    storageHddHybrid: "机械盘与混合",
    storageAllFlash: "全闪 NVMe",
    baysAny: "不限（含全闪）",
    bayPreset2: "2 盘位",
    bayPreset4: "4 盘位",
    bayPreset6: "6 盘位",
    bayPreset8Plus: "8 盘位+",
    budgetEnable: "限定裸机预算",
    budgetMaxHint: "上限",
    scoreBadge: "匹配度",
    rankLabel: "推荐",
    showMatchingOnly: "仅看命中",
    showAllModels: "包含已淘汰机型",
    showMoreExcluded: "展开全部已淘汰机型",
    showFewerExcluded: "仅看热门淘汰机型",
    invalidUrlNotice: "检测到无效或损坏的分享参数，已安全恢复默认筛选条件。",
    dismiss: "关闭",
    relaxEccBtn: "取消强制 ECC",
    relaxStreamsBtn: "放宽至 2 路 4K 转码",
    relaxStorageTypeBtn: "不限存储形态",
    tightestRedlinePrefix: "主要淘汰条件：",
    m2AsymmetricTag: "通道不对称",
    m2Gen3x1Tag: "PCIe 3.0 x1 限速",
    m2NoSlots: "无 M.2",
    slotsShort: "槽",
    scriptUnlockTag: "支持 007revad 脚本",
    eccTag: "ECC",
    noIgpuShort: "无核显",
    bayUnitShort: "{n} 盘",
    dimLabels: {
      transcode: "4K 转码",
      drive_lock: "硬盘锁",
      memory: "内存与 ECC",
      network: "网口",
      noise: "静音",
      bays_budget: "盘位与预算",
    },
  },
};

export function getScreenerExtraCopy(locale: Locale): ScreenerExtraCopy {
  return EXTRA_COPY[locale];
}

export function getConfidenceLabel(locale: Locale, tier: ConfidenceTier): string {
  const t = createTranslator(locale);
  return t(`confidence.${tier}`);
}

export function getTrafficStatusLabel(locale: Locale, status: TrafficLightStatus): string {
  const t = createTranslator(locale);
  switch (status) {
    case "safe":
      return t("status.safe");
    case "caution":
      return t("status.caution");
    case "danger":
      return t("status.blocked");
  }
}

/**
 * Formats chassis bay count cleanly, showing M.2 NVMe slot count for all-flash chassis
 * instead of a misleading "0-Bay" label.
 */
export function formatScreenerBaySummary(
  nas: Pick<NasModel, "bays_35_sata" | "bays_25_dedicated" | "form_factor">,
  m2SlotCount: number,
  locale: Locale,
): string {
  const sataBays = nas.bays_35_sata + nas.bays_25_dedicated;
  if (sataBays === 0 && (nas.form_factor === "all_flash" || m2SlotCount > 0)) {
    return `${String(m2SlotCount)}× M.2 NVMe`;
  }
  return EXTRA_COPY[locale].bayUnitShort.replace("{n}", String(sataBays));
}
