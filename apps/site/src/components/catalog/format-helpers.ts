import {
  formatCurrency,
  getMissingReasonI18nKey,
  type CommunityCompatStatus,
  type CompatPartCategory,
  type CurrencyCode,
  type HddFormFactor,
  type HdrToneMappingTier,
  type ImmichAccelMode,
  type LanPort,
  type Locale,
  type M2DriveLockPolicy,
  type MissingReason,
  type NasFormFactor,
  type NasM2Slot,
  type NasModel,
  type OfficialCompatStatus,
  type PcieExpansionSlot,
  type RamFormFactor,
  type RamType,
  type SataDriveLockPolicy,
} from "@homenas/catalog";
import { resolveRegionalPrice, type RegionalPriceFields } from "@homenas/nas-core";
import { getLocaleMeta, type TranslatorFn } from "@/lib/i18n";

export interface CatalogUiCopy {
  readonly allOption: string;
  readonly allFlash: string;
  readonly baysUnit: string;
  readonly bays6Plus: string;
  readonly bays8Plus: string;
  readonly ramSlotsFilter: string;
  readonly ramSlots0: string;
  readonly ramSlots1Plus: string;
  readonly ramSlots2Plus: string;
  readonly noiseFilter: string;
  readonly transcodeAny: string;
  readonly transcodeIgpu: string;
  readonly transcodeAv1: string;
  readonly viewSpecs: string;
  readonly viewDrive: string;
  readonly compareTrayCount: string;
  readonly openCompare: string;
  readonly clearSelection: string;
  readonly noMatchesTitle: string;
  readonly noMatchesHint: string;
  readonly specsHeading: string;
  readonly compatReportsHeading: string;
  readonly compatEmpty: string;
  readonly compatPart: string;
  readonly compatOfficial: string;
  readonly compatCommunity: string;
  readonly compatMinOs: string;
  readonly compatNotes: string;
  readonly asymmetricBadge: string;
  readonly pcie3x1Badge: string;
  readonly noM2Slots: string;
  readonly solderedOnlyNote: string;
  readonly ramWarrantyTitle: string;
  readonly ramCompatiblePreview: string;
  readonly viewAllMemory: string;
  readonly regionSelectorLabel: string;
  readonly directHighCommTag: string;
  readonly smrBlockedBadge: string;
  readonly smrNoBuyNotice: string;
  readonly smrReplacementHeading: string;
  readonly smrReplacementCta: string;
  readonly cmrSafeHeading: string;
  readonly cmrSafeSummary: string;
  readonly driveSpecsHeading: string;
  readonly driveWarrantyLabel: string;
  readonly driveWorkloadLabel: string;
  readonly driveFormFactorLabel: string;
  readonly driveNoiseSeekLabel: string;
  readonly driveOfficialSpec: string;
  readonly compatibleNasHeading: string;
  readonly compatibleNasEmpty: string;
  readonly drivesQuickCmrCta: string;
  readonly ramAllVendors: string;
  readonly ramSpeedLabel: string;
  readonly ramVoltageLabel: string;
  readonly sataLabel: string;
  readonly m2Label: string;
  readonly scriptLinkLabel: string;
  readonly recommendedQty: string;
  readonly yearsUnit: string;
  readonly tbPerYearUnit: string;
  readonly usbNutSupported: string;
  readonly pureSineWave: string;
  readonly simSineWave: string;
  readonly allFlashDriveNote: string;
  readonly predecessorLabel: string;
}

const UI_COPY: Readonly<Record<Locale, CatalogUiCopy>> = {
  en: {
    allOption: "All",
    allFlash: "All-Flash",
    baysUnit: "{n}-Bay",
    bays6Plus: "6-Bay",
    bays8Plus: "8-Bay+",
    ramSlotsFilter: "RAM slots",
    ramSlots0: "Soldered only",
    ramSlots1Plus: "1+ slots",
    ramSlots2Plus: "2+ slots",
    noiseFilter: "Idle noise",
    transcodeAny: "Any",
    transcodeIgpu: "4K QuickSync / iGPU",
    transcodeAv1: "4K + AV1 decode",
    viewSpecs: "View specs",
    viewDrive: "Drive details",
    compareTrayCount: "{count}/4 selected",
    openCompare: "Open Compare",
    clearSelection: "Clear",
    noMatchesTitle: "No matching hardware",
    noMatchesHint: "Reset or widen one of the active filters to inspect matching entries.",
    specsHeading: "Full Verified Specifications",
    compatReportsHeading: "Community & Official Compatibility Reports",
    compatEmpty: "No separate hardware compatibility notes logged for this model yet.",
    compatPart: "Component",
    compatOfficial: "Official HCL",
    compatCommunity: "Community",
    compatMinOs: "Min OS",
    compatNotes: "Notes",
    asymmetricBadge: "Asymmetric lanes",
    pcie3x1Badge: "PCIe 3.0 x1 cap",
    noM2Slots: "This chassis has no onboard M.2 NVMe slots.",
    solderedOnlyNote: "Memory is soldered on board with zero upgrade slots.",
    ramWarrantyTitle: "Unofficial RAM ceiling & warranty notice",
    ramCompatiblePreview: "Verified compatible modules",
    viewAllMemory: "Browse memory catalog",
    regionSelectorLabel: "Store region",
    directHighCommTag: "Direct Store",
    smrBlockedBadge: "SMR · RAID Blocked",
    smrNoBuyNotice:
      "Purchase links are intentionally hidden for SMR and non-RAID-safe drives to prevent array rebuild failures.",
    smrReplacementHeading: "Safe CMR Drop-In Replacements",
    smrReplacementCta: "Inspect safe CMR drive",
    cmrSafeHeading: "CMR · Verified Safe for Multi-Bay RAID",
    cmrSafeSummary:
      "Conventional Magnetic Recording with NAS-grade firmware suitable for RAID 5/6, SHR, and ZFS pools.",
    driveSpecsHeading: "Full Drive Specifications",
    driveWarrantyLabel: "Warranty",
    driveWorkloadLabel: "Workload rating",
    driveFormFactorLabel: "Form factor",
    driveNoiseSeekLabel: "Seek noise",
    driveOfficialSpec: "Official datasheet",
    compatibleNasHeading: "Matched Popular NAS Models",
    compatibleNasEmpty: "No matching socketed NAS models in current catalog.",
    drivesQuickCmrCta: "View safe CMR replacement",
    ramAllVendors: "All origins",
    ramSpeedLabel: "Speed",
    ramVoltageLabel: "Voltage",
    sataLabel: "SATA",
    m2Label: "M.2",
    scriptLinkLabel: "007revad script",
    recommendedQty: "Suggested set: {count}×",
    yearsUnit: "{n} yr",
    tbPerYearUnit: "{n} TB/yr",
    usbNutSupported: "USB HID / NUT",
    pureSineWave: "Pure Sine",
    simSineWave: "Simulated Sine",
    allFlashDriveNote: "All-flash chassis: populate M.2 NVMe slots with endurance SSDs.",
    predecessorLabel: "Predecessor",
  },
  de: {
    allOption: "Alle",
    allFlash: "All-Flash",
    baysUnit: "{n}-Bay",
    bays6Plus: "6-Bay",
    bays8Plus: "8-Bay+",
    ramSlotsFilter: "RAM-Steckplätze",
    ramSlots0: "Verlötet",
    ramSlots1Plus: "1+ Slots",
    ramSlots2Plus: "2+ Slots",
    noiseFilter: "Leerlaufgeräusch",
    transcodeAny: "Alle",
    transcodeIgpu: "4K QuickSync / iGPU",
    transcodeAv1: "4K + AV1-Decode",
    viewSpecs: "Details ansehen",
    viewDrive: "Festplattendetails",
    compareTrayCount: "{count}/4 gewählt",
    openCompare: "Vergleich öffnen",
    clearSelection: "Leeren",
    noMatchesTitle: "Keine passenden Einträge",
    noMatchesHint: "Filter zurücksetzen oder lockern, um passende Modelle anzuzeigen.",
    specsHeading: "Vollständige verifizierte Spezifikationen",
    compatReportsHeading: "Kompatibilitätsberichte (Offiziell & Community)",
    compatEmpty: "Für dieses Modell sind noch keine separaten Kompatibilitätsberichte hinterlegt.",
    compatPart: "Komponente",
    compatOfficial: "Offizielle HCL",
    compatCommunity: "Community",
    compatMinOs: "Min. OS",
    compatNotes: "Hinweise",
    asymmetricBadge: "Asymmetrische Lanes",
    pcie3x1Badge: "PCIe-3.0-x1-Limit",
    noM2Slots: "Dieses Gehäuse besitzt keine internen M.2-NVMe-Steckplätze.",
    solderedOnlyNote: "Arbeitsspeicher ist fest verlötet (keine freien Steckplätze).",
    ramWarrantyTitle: "Hinweis zu inoffiziellem RAM & Garantie",
    ramCompatiblePreview: "Kompatible Speichermodule",
    viewAllMemory: "Zum RAM-Katalog",
    regionSelectorLabel: "Shop-Region",
    directHighCommTag: "Direktshop",
    smrBlockedBadge: "SMR · RAID-Sperre",
    smrNoBuyNotice:
      "Kauf-Links sind für SMR- und nicht RAID-sichere Laufwerke deaktiviert, um Rebuild-Ausfälle zu verhindern.",
    smrReplacementHeading: "Sichere CMR-Alternativen",
    smrReplacementCta: "Sichere CMR-Platte prüfen",
    cmrSafeHeading: "CMR · Sicher für Multi-Bay-RAID",
    cmrSafeSummary: "Conventional Magnetic Recording für zuverlässige RAID-5/6-, SHR- und ZFS-Pools.",
    driveSpecsHeading: "Vollständige Laufwerksspezifikationen",
    driveWarrantyLabel: "Garantie",
    driveWorkloadLabel: "Workload-Freigabe",
    driveFormFactorLabel: "Formfaktor",
    driveNoiseSeekLabel: "Zugriffsgeräusch",
    driveOfficialSpec: "Offizielles Datenblatt",
    compatibleNasHeading: "Passende beliebte NAS-Modelle",
    compatibleNasEmpty: "Keine passenden NAS-Modelle mit kompatiblem Steckplatz.",
    drivesQuickCmrCta: "Sichere CMR-Alternative",
    ramAllVendors: "Alle Quellen",
    ramSpeedLabel: "Takt",
    ramVoltageLabel: "Spannung",
    sataLabel: "SATA",
    m2Label: "M.2",
    scriptLinkLabel: "007revad-Skript",
    recommendedQty: "Empfohlen: {count}×",
    yearsUnit: "{n} J.",
    tbPerYearUnit: "{n} TB/J.",
    usbNutSupported: "USB HID / NUT",
    pureSineWave: "Reiner Sinus",
    simSineWave: "Simulierter Sinus",
    allFlashDriveNote: "All-Flash-Gehäuse: M.2-NVMe-Slots mit ausdauernden SSDs bestücken.",
    predecessorLabel: "Vorgänger",
  },
  ja: {
    allOption: "すべて",
    allFlash: "オールフラッシュ",
    baysUnit: "{n}ベイ",
    bays6Plus: "6ベイ",
    bays8Plus: "8ベイ+",
    ramSlotsFilter: "RAMスロット数",
    ramSlots0: "オンボード固定",
    ramSlots1Plus: "1スロット以上",
    ramSlots2Plus: "2スロット以上",
    noiseFilter: "アイドル騒音",
    transcodeAny: "指定なし",
    transcodeIgpu: "4K QuickSync / iGPU",
    transcodeAv1: "4K + AV1デコード",
    viewSpecs: "詳細スペック",
    viewDrive: "HDD詳細",
    compareTrayCount: "{count}/4 選択中",
    openCompare: "比較ページへ",
    clearSelection: "解除",
    noMatchesTitle: "該当する製品がありません",
    noMatchesHint: "条件をクリアまたは緩和して候補を再確認してください。",
    specsHeading: "検証済みフルスペック一覧",
    compatReportsHeading: "公式・コミュニティ互換性レポート",
    compatEmpty: "この機種の個別互換レポートはまだ登録されていません。",
    compatPart: "パーツ",
    compatOfficial: "公式HCL",
    compatCommunity: "コミュニティ",
    compatMinOs: "対象OS",
    compatNotes: "備考",
    asymmetricBadge: "非対称レーン構成",
    pcie3x1Badge: "PCIe 3.0 x1制限",
    noM2Slots: "この筐体にはオンボードM.2 NVMeスロットがありません。",
    solderedOnlyNote: "メモリは基板直付けのため増設スロットはありません。",
    ramWarrantyTitle: "非公式メモリ上限と保証に関する注意",
    ramCompatiblePreview: "互換メモリ候補",
    viewAllMemory: "メモリ一覧を見る",
    regionSelectorLabel: "購入リージョン",
    directHighCommTag: "公式直販",
    smrBlockedBadge: "SMR · RAID非推奨",
    smrNoBuyNotice: "RAIDリビルド障害を防ぐため、SMRおよびRAID非対応HDDの購入リンクは表示していません。",
    smrReplacementHeading: "安全なCMR代替モデル",
    smrReplacementCta: "安全なCMRモデルを見る",
    cmrSafeHeading: "CMR · マルチベイRAID対応",
    cmrSafeSummary: "RAID 5/6・SHR・ZFSでの連続稼働に適したCMR方式のNAS向けドライブです。",
    driveSpecsHeading: "ドライブ詳細仕様",
    driveWarrantyLabel: "保証期間",
    driveWorkloadLabel: "年間ワークロード",
    driveFormFactorLabel: "フォームファクタ",
    driveNoiseSeekLabel: "シーク騒音",
    driveOfficialSpec: "公式データシート",
    compatibleNasHeading: "対応する主要NASモデル",
    compatibleNasEmpty: "該当するスロット仕様のNASがありません。",
    drivesQuickCmrCta: "安全なCMR代替を見る",
    ramAllVendors: "すべて",
    ramSpeedLabel: "動作速度",
    ramVoltageLabel: "電圧",
    sataLabel: "SATA",
    m2Label: "M.2",
    scriptLinkLabel: "007revadスクリプト",
    recommendedQty: "推奨本数: {count}本",
    yearsUnit: "{n}年",
    tbPerYearUnit: "{n} TB/年",
    usbNutSupported: "USB HID / NUT対応",
    pureSineWave: "正弦波",
    simSineWave: "矩形波/擬似正弦波",
    allFlashDriveNote: "オールフラッシュ筐体のため、高耐久M.2 NVMe SSDをご利用ください。",
    predecessorLabel: "旧機種",
  },
  fr: {
    allOption: "Tous",
    allFlash: "Tout-Flash",
    baysUnit: "{n} baies",
    bays6Plus: "6 baies",
    bays8Plus: "8 baies+",
    ramSlotsFilter: "Slots RAM",
    ramSlots0: "Soudée",
    ramSlots1Plus: "1+ slot",
    ramSlots2Plus: "2+ slots",
    noiseFilter: "Bruit repos",
    transcodeAny: "Tous",
    transcodeIgpu: "4K QuickSync / iGPU",
    transcodeAv1: "4K + décodage AV1",
    viewSpecs: "Voir fiche",
    viewDrive: "Fiche disque",
    compareTrayCount: "{count}/4 choisis",
    openCompare: "Comparer",
    clearSelection: "Vider",
    noMatchesTitle: "Aucun matériel trouvé",
    noMatchesHint: "Réinitialisez ou élargissez un filtre pour afficher les modèles.",
    specsHeading: "Spécifications complètes vérifiées",
    compatReportsHeading: "Rapports de compatibilité officiels et communauté",
    compatEmpty: "Aucun rapport de compatibilité distinct enregistré pour ce modèle.",
    compatPart: "Composant",
    compatOfficial: "HCL officielle",
    compatCommunity: "Communauté",
    compatMinOs: "OS min.",
    compatNotes: "Notes",
    asymmetricBadge: "Lignes asymétriques",
    pcie3x1Badge: "Limite PCIe 3.0 x1",
    noM2Slots: "Ce châssis ne dispose d'aucun emplacement M.2 NVMe interne.",
    solderedOnlyNote: "La mémoire est soudée sans emplacement d'extension.",
    ramWarrantyTitle: "Plafond RAM non officiel et garantie",
    ramCompatiblePreview: "Modules compatibles vérifiés",
    viewAllMemory: "Catalogue mémoire",
    regionSelectorLabel: "Région boutique",
    directHighCommTag: "Boutique officielle",
    smrBlockedBadge: "SMR · RAID bloqué",
    smrNoBuyNotice:
      "Les liens marchands sont masqués pour les disques SMR afin d'éviter les échecs de reconstruction RAID.",
    smrReplacementHeading: "Remplacements CMR sûrs",
    smrReplacementCta: "Voir le disque CMR sûr",
    cmrSafeHeading: "CMR · Sûr pour RAID multi-baies",
    cmrSafeSummary: "Enregistrement CMR conçu pour les grappes RAID 5/6, SHR et ZFS.",
    driveSpecsHeading: "Spécifications complètes du disque",
    driveWarrantyLabel: "Garantie",
    driveWorkloadLabel: "Charge annuelle",
    driveFormFactorLabel: "Format",
    driveNoiseSeekLabel: "Bruit accès",
    driveOfficialSpec: "Fiche constructeur",
    compatibleNasHeading: "Modèles NAS populaires compatibles",
    compatibleNasEmpty: "Aucun modèle NAS à slot correspondant dans le catalogue.",
    drivesQuickCmrCta: "Alternative CMR sûre",
    ramAllVendors: "Toutes origines",
    ramSpeedLabel: "Fréquence",
    ramVoltageLabel: "Tension",
    sataLabel: "SATA",
    m2Label: "M.2",
    scriptLinkLabel: "Script 007revad",
    recommendedQty: "Lot conseillé : {count}×",
    yearsUnit: "{n} ans",
    tbPerYearUnit: "{n} To/an",
    usbNutSupported: "USB HID / NUT",
    pureSineWave: "Sinus pur",
    simSineWave: "Sinus simulé",
    allFlashDriveNote: "Châssis tout-flash : équipez les emplacements M.2 NVMe avec des SSD endurants.",
    predecessorLabel: "Prédécesseur",
  },
  es: {
    allOption: "Todos",
    allFlash: "All-Flash",
    baysUnit: "{n} bahías",
    bays6Plus: "6 bahías",
    bays8Plus: "8 bahías+",
    ramSlotsFilter: "Ranuras RAM",
    ramSlots0: "Soldada",
    ramSlots1Plus: "1+ ranura",
    ramSlots2Plus: "2+ ranuras",
    noiseFilter: "Ruido reposo",
    transcodeAny: "Todos",
    transcodeIgpu: "4K QuickSync / iGPU",
    transcodeAv1: "4K + decod. AV1",
    viewSpecs: "Ver ficha",
    viewDrive: "Detalles HDD",
    compareTrayCount: "{count}/4 elegidos",
    openCompare: "Abrir comparador",
    clearSelection: "Limpiar",
    noMatchesTitle: "Sin resultados",
    noMatchesHint: "Restablece o amplía algún filtro activo para ver coincidencias.",
    specsHeading: "Especificaciones verificadas completas",
    compatReportsHeading: "Informes de compatibilidad oficial y comunidad",
    compatEmpty: "Aún no hay informes de compatibilidad adicionales para este modelo.",
    compatPart: "Componente",
    compatOfficial: "HCL oficial",
    compatCommunity: "Comunidad",
    compatMinOs: "SO mín.",
    compatNotes: "Notas",
    asymmetricBadge: "Líneas asimétricas",
    pcie3x1Badge: "Tope PCIe 3.0 x1",
    noM2Slots: "Este chasis no incluye ranuras M.2 NVMe internas.",
    solderedOnlyNote: "Memoria soldada en placa sin ranuras de ampliación.",
    ramWarrantyTitle: "Aviso de RAM no oficial y garantía",
    ramCompatiblePreview: "Módulos compatibles verificados",
    viewAllMemory: "Ver catálogo RAM",
    regionSelectorLabel: "Región de tienda",
    directHighCommTag: "Tienda oficial",
    smrBlockedBadge: "SMR · RAID bloqueado",
    smrNoBuyNotice:
      "Los enlaces de compra están ocultos para discos SMR para evitar fallos al reconstruir arreglos RAID.",
    smrReplacementHeading: "Reemplazos CMR seguros",
    smrReplacementCta: "Ver disco CMR seguro",
    cmrSafeHeading: "CMR · Seguro para RAID multibahía",
    cmrSafeSummary: "Grabación CMR con firmware NAS apta para RAID 5/6, SHR y ZFS.",
    driveSpecsHeading: "Especificaciones completas del disco",
    driveWarrantyLabel: "Garantía",
    driveWorkloadLabel: "Carga anual",
    driveFormFactorLabel: "Formato",
    driveNoiseSeekLabel: "Ruido búsqueda",
    driveOfficialSpec: "Hoja oficial",
    compatibleNasHeading: "Modelos NAS populares compatibles",
    compatibleNasEmpty: "No hay modelos NAS con ranura coincidente en el catálogo.",
    drivesQuickCmrCta: "Ver reemplazo CMR seguro",
    ramAllVendors: "Todos los orígenes",
    ramSpeedLabel: "Velocidad",
    ramVoltageLabel: "Voltaje",
    sataLabel: "SATA",
    m2Label: "M.2",
    scriptLinkLabel: "Script 007revad",
    recommendedQty: "Pack sugerido: {count}×",
    yearsUnit: "{n} años",
    tbPerYearUnit: "{n} TB/año",
    usbNutSupported: "USB HID / NUT",
    pureSineWave: "Onda senoidal pura",
    simSineWave: "Onda simulada",
    allFlashDriveNote: "Chasis All-Flash: instala SSD M.2 NVMe de alta resistencia.",
    predecessorLabel: "Predecesor",
  },
  zh: {
    allOption: "全部",
    allFlash: "全闪 NVMe",
    baysUnit: "{n} 盘位",
    bays6Plus: "6 盘位",
    bays8Plus: "8 盘位+",
    ramSlotsFilter: "物理内存槽",
    ramSlots0: "纯板载焊死",
    ramSlots1Plus: "1 槽及以上",
    ramSlots2Plus: "2 槽及以上",
    noiseFilter: "空载静音",
    transcodeAny: "不限",
    transcodeIgpu: "4K 核显硬解",
    transcodeAv1: "4K + AV1 解码",
    viewSpecs: "查看单品详情",
    viewDrive: "查看硬盘详情",
    compareTrayCount: "已选 {count}/4 款",
    openCompare: "去对比页",
    clearSelection: "清空",
    noMatchesTitle: "当前筛选无命中条目",
    noMatchesHint: "请清空或放宽任意筛选条件，查看最接近的硬件型号。",
    specsHeading: "完整核验参数表",
    compatReportsHeading: "官方与社区兼容实测报告",
    compatEmpty: "该机型暂未登记独立配件兼容报告。",
    compatPart: "配件",
    compatOfficial: "官方 HCL",
    compatCommunity: "社区实测",
    compatMinOs: "起始系统",
    compatNotes: "备注说明",
    asymmetricBadge: "M.2 通道不对称",
    pcie3x1Badge: "PCIe 3.0 x1 限速",
    noM2Slots: "该机型机身未配备板载 M.2 NVMe 槽位。",
    solderedOnlyNote: "内存全部板载焊死，物理扩展槽数为 0。",
    ramWarrantyTitle: "非官方内存上限与保修风险提示",
    ramCompatiblePreview: "适配参考内存条",
    viewAllMemory: "浏览全部内存库",
    regionSelectorLabel: "购买大区",
    directHighCommTag: "官方直营高佣",
    smrBlockedBadge: "SMR · 禁入 RAID",
    smrNoBuyNotice: "为防止误购叠瓦盘引发阵列重建掉盘卡死，SMR 及非 RAID 安全型号不提供任何商业购买按钮。",
    smrReplacementHeading: "推荐安全 CMR 替换型号",
    smrReplacementCta: "查看安全 CMR 替代盘",
    cmrSafeHeading: "CMR · 多盘位 RAID 安全认证",
    cmrSafeSummary: "采用垂直磁记录（CMR）与 NAS 级纠错机制，适合 RAID 5/6、SHR 与 ZFS 存储池长期稳定运行。",
    driveSpecsHeading: "硬盘完整参数表",
    driveWarrantyLabel: "质保年限",
    driveWorkloadLabel: "年写入负载",
    driveFormFactorLabel: "盘体规格",
    driveNoiseSeekLabel: "寻道噪音",
    driveOfficialSpec: "官方规格页",
    compatibleNasHeading: "适配热门 NAS 机型",
    compatibleNasEmpty: "当前目录暂无匹配该规格插槽的机型。",
    drivesQuickCmrCta: "看安全 CMR 替代",
    ramAllVendors: "全部来源",
    ramSpeedLabel: "频率",
    ramVoltageLabel: "电压",
    sataLabel: "SATA",
    m2Label: "M.2",
    scriptLinkLabel: "007revad 解锁脚本",
    recommendedQty: "建议配套：{count} 块",
    yearsUnit: "{n} 年",
    tbPerYearUnit: "{n} TB/年",
    usbNutSupported: "支持 USB HID / NUT",
    pureSineWave: "纯正弦波",
    simSineWave: "模拟正弦波",
    allFlashDriveNote: "全闪机型请按 M.2 槽位规格选配高耐久 NVMe SSD。",
    predecessorLabel: "前代机型",
  },
};

export function getCatalogUiCopy(locale: Locale): CatalogUiCopy {
  return UI_COPY[locale];
}

export function interpolateTemplate(template: string, values: Readonly<Record<string, string | number>>): string {
  let result = template;
  for (const [key, val] of Object.entries(values)) {
    result = result.replaceAll(`{${key}}`, String(val));
  }
  return result;
}

export function formatCatalogPrice(item: RegionalPriceFields, currency: CurrencyCode, locale: Locale): string | null {
  if (item.msrp_usd === null && item.msrp_eur === null && item.msrp_jpy === null) {
    return null;
  }
  const amount = resolveRegionalPrice(item, currency);
  if (amount <= 0) {
    return null;
  }
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  return formatCurrency(amount, currency, {
    locale: getLocaleMeta(locale).bcp47,
    minimumFractionDigits: currency === "JPY" || isWhole ? 0 : 2,
    maximumFractionDigits: currency === "JPY" || isWhole ? 0 : 2,
  });
}

export function formatLanPortsSummary(ports: readonly LanPort[]): string {
  return ports
    .map((p) => {
      const conn = p.connector === "sfp_plus" ? "SFP+" : "RJ45";
      return `${String(p.count)}× ${String(p.speed_gbps)}GbE ${conn}`;
    })
    .join(" + ");
}

export function formatExpansionProtocol(protocol: NasModel["expansion_port_protocol"], t: TranslatorFn): string {
  switch (protocol) {
    case "none":
      return t("detail.expansionNone");
    case "esata_dx517":
      return t("detail.expansionEsataDx517");
    case "usbc_proprietary_dx525":
      return t("detail.expansionUsbcDx525");
    case "usb_generic":
      return t("detail.expansionUsbGeneric");
    case "sas_sff":
      return t("detail.expansionSasSff");
    case "pcie_external":
      return t("detail.expansionPcieExternal");
  }
}

export function formatPcieExpansionSlot(slot: PcieExpansionSlot, t: TranslatorFn): string {
  switch (slot) {
    case "none":
      return t("detail.expansionNone");
    case "proprietary_mini_10g":
      return "Proprietary Mini 10GbE";
    case "pcie_gen3_x2_half":
      return "PCIe Gen3 x2 (Half-Height)";
    case "pcie_gen3_x4_half":
      return "PCIe Gen3 x4 (Half-Height)";
    case "pcie_gen3_x8_half":
      return "PCIe Gen3 x8 (Half-Height)";
    case "pcie_gen4_x4_half":
      return "PCIe Gen4 x4 (Half-Height)";
    case "pcie_gen4_x8_half":
      return "PCIe Gen4 x8 (Half-Height)";
  }
}

export function formatM2Usage(usage: NasM2Slot["allowed_usage"], t: TranslatorFn): string {
  switch (usage) {
    case "cache_only":
      return t("detail.usageCacheOnly");
    case "hcl_pool":
      return t("detail.usageHclPool");
    case "open_pool":
      return t("detail.usageOpenPool");
    case "os_and_pool":
      return t("detail.usageOsAndPool");
  }
}

export function formatMissingLabel(reason: MissingReason | null, t: TranslatorFn): string {
  if (reason === null) {
    return t("missing.undisclosed");
  }
  return t(getMissingReasonI18nKey(reason));
}

export function formatBaysBadge(
  nas: Pick<NasModel, "bays_35_sata" | "bays_25_dedicated" | "form_factor">,
  locale: Locale,
): string {
  const copy = getCatalogUiCopy(locale);
  if (nas.bays_35_sata === 0 && nas.bays_25_dedicated === 0) {
    return copy.allFlash;
  }
  const total = nas.bays_35_sata + nas.bays_25_dedicated;
  return interpolateTemplate(copy.baysUnit, { n: total });
}

function humanizeSnakeFallback(value: string): string {
  return value
    .split("_")
    .filter((segment) => segment.length > 0)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

/**
 * Formats internal RAM type enums (e.g. `DDR4_ECC`) into clean human-readable labels.
 */
export function formatRamType(ramType: RamType | string): string {
  switch (ramType) {
    case "DDR3":
      return "DDR3";
    case "DDR4":
      return "DDR4";
    case "DDR4_ECC":
      return "DDR4 ECC";
    case "DDR5":
      return "DDR5";
    case "DDR5_ECC":
      return "DDR5 ECC";
    case "LPDDR4X":
      return "LPDDR4X";
    case "LPDDR5":
      return "LPDDR5";
    default:
      return ramType.replaceAll("_", " ");
  }
}

/**
 * Formats RAM form factor enums (e.g. `soldered_only` -> `Soldered`).
 */
export function formatRamFormFactor(ff: RamFormFactor | string): string {
  switch (ff) {
    case "soldered_only":
      return "Soldered";
    case "SO-DIMM":
      return "SO-DIMM";
    case "UDIMM":
      return "UDIMM";
    default:
      return humanizeSnakeFallback(ff);
  }
}

/**
 * Formats NAS chassis form factor enums into readable labels.
 */
export function formatNasFormFactor(ff: NasFormFactor | string): string {
  switch (ff) {
    case "desktop":
      return "Desktop";
    case "all_flash":
      return "All-Flash";
    case "rackmount_1u":
      return "1U Rackmount";
    case "rackmount_2u":
      return "2U Rackmount";
    case "compact":
      return "Compact";
    default:
      return humanizeSnakeFallback(ff);
  }
}

/**
 * Formats HDD physical form factor enums (`3.5_sata` -> `3.5" SATA`).
 */
export function formatHddFormFactor(ff: HddFormFactor | string): string {
  switch (ff) {
    case "3.5_sata":
      return '3.5" SATA';
    case "2.5_sata":
      return '2.5" SATA';
    default:
      return humanizeSnakeFallback(ff);
  }
}

/**
 * Formats SATA and M.2 drive-lock policy enums into concise user-facing text.
 */
export function formatDriveLockStatus(policy: SataDriveLockPolicy | M2DriveLockPolicy | string): string {
  switch (policy) {
    case "open":
      return "Open";
    case "warn_only":
      return "Warning only";
    case "hcl_required_pool":
      return "HCL required";
    case "cache_only_hcl":
      return "Cache only / HCL";
    case "vendor_locked":
      return "Vendor locked";
    case "not_applicable":
      return "N/A";
    default:
      return humanizeSnakeFallback(policy);
  }
}

/**
 * Formats CPU HDR tone-mapping capability tiers into readable labels.
 */
export function formatHdrToneMappingTier(tier: HdrToneMappingTier | string): string {
  switch (tier) {
    case "quicksync_hdr_av1":
      return "QuickSync HDR + AV1";
    case "quicksync_hdr":
      return "QuickSync HDR";
    case "quicksync_basic":
      return "QuickSync";
    case "high_perf":
      return "Hardware HDR";
    case "software_only":
      return "Software only";
    case "none":
      return "None";
    default:
      return humanizeSnakeFallback(tier);
  }
}

/**
 * Formats Immich AI hardware acceleration modes into readable labels.
 */
export function formatImmichAccel(accel: ImmichAccelMode | string): string {
  switch (accel) {
    case "openvino_igpu":
      return "Intel OpenVINO iGPU";
    case "cuda":
      return "NVIDIA CUDA";
    case "cpu_only":
      return "CPU only";
    default:
      return humanizeSnakeFallback(accel);
  }
}

/**
 * Formats both official HCL and community compatibility report statuses.
 */
export function formatCompatStatus(status: OfficialCompatStatus | CommunityCompatStatus | string): string {
  switch (status) {
    case "hcl_verified":
      return "HCL Verified";
    case "supported":
      return "Supported";
    case "unsupported":
      return "Unsupported";
    case "unlisted":
      return "Unlisted";
    case "verified_working":
      return "Verified Working";
    case "works_with_warning":
      return "Works (Warning)";
    case "works_with_script":
      return "Works (Script)";
    case "incompatible":
      return "Incompatible";
    case "unknown":
      return "Unknown";
    default:
      return humanizeSnakeFallback(status);
  }
}

/**
 * Formats compatibility report part categories into readable labels.
 */
export function formatPartCategory(cat: CompatPartCategory | string): string {
  switch (cat) {
    case "expansion_unit":
      return "Expansion Unit";
    case "hdd":
      return "HDD";
    case "nvme":
      return "NVMe";
    case "ram":
      return "RAM";
    case "ups":
      return "UPS";
    case "nic":
      return "NIC";
    default:
      return humanizeSnakeFallback(cat);
  }
}

/**
 * Formats filesystem profile enums into readable labels.
 */
export function formatFilesystem(fs: string): string {
  switch (fs) {
    case "btrfs_dsm":
      return "Btrfs (DSM)";
    case "btrfs_generic":
    case "btrfs":
      return "Btrfs";
    case "zfs":
      return "ZFS";
    case "ext4_dsm":
      return "EXT4 (DSM)";
    case "ext4_generic":
    case "ext4":
      return "EXT4";
    default:
      return humanizeSnakeFallback(fs);
  }
}
