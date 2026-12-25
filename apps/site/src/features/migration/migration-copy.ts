import type { EcosystemFrictionItem, MigrationChecklistStep, SynologyEcosystemDependency } from "@homenas/nas-core";
import { createTranslator, type Locale } from "@/lib/i18n";

export interface MigrationExtraCopy {
  readonly stayTargetLabel: string;
  readonly crossBrandTargetsLabel: string;
  readonly addTargetPlaceholder: string;
  readonly baselineSpecLabel: string;
  readonly synologyPresetBtn: string;
  readonly existingHddLabel: string;
  readonly existingHddNone: string;
  readonly smrRiskWarning: string;
  readonly cmrGroupLabel: string;
  readonly smrGroupLabel: string;
  readonly noIgpuLabel: string;
  readonly hasIgpuLabel: string;
  readonly chassisCostLabel: string;
  readonly totalCostLabel: string;
  readonly downtimeLabel: string;
  readonly hoursShort: string;
  readonly deltaVsStayLabel: string;
  readonly cheaperThanStay: string;
  readonly moreThanStay: string;
  readonly sameAsStay: string;
  readonly replacementLabel: string;
  readonly noDependenciesSelected: string;
  readonly sourceTag: string;
  readonly targetTag: string;
  readonly stockShort: string;
  readonly solderedShort: string;
  readonly slotsShort: string;
  readonly eccTag: string;
  readonly warrantyFootnote: string;
  readonly checklistForLabel: string;
  readonly resetChecklist: string;
  readonly requiredTag: string;
  readonly optionalTag: string;
  readonly invalidUrlNotice: string;
  readonly dismiss: string;
  readonly frictionLabels: Readonly<Record<EcosystemFrictionItem["friction"], string>>;
  readonly phaseLabels: Readonly<Record<MigrationChecklistStep["phase"], string>>;
}

const EXTRA_COPY: Readonly<Record<Locale, MigrationExtraCopy>> = {
  en: {
    stayTargetLabel: "Same-brand upgrade target",
    crossBrandTargetsLabel: "Cross-brand switch candidates",
    addTargetPlaceholder: "Add another NAS to compare...",
    baselineSpecLabel: "Current hardware",
    synologyPresetBtn: "Synology upgrade preset",
    existingHddLabel: "Existing drives (optional SMR check)",
    existingHddNone: "Not specified (skip SMR check)",
    smrRiskWarning:
      "Selected drives use SMR recording — do not rebuild multi-bay RAID with SMR disks; replace with CMR drives first.",
    cmrGroupLabel: "CMR · RAID-Safe",
    smrGroupLabel: "SMR · High Risk in RAID",
    noIgpuLabel: "No iGPU",
    hasIgpuLabel: "iGPU",
    chassisCostLabel: "New chassis MSRP",
    totalCostLabel: "Est. upgrade total",
    downtimeLabel: "Est. cutover window",
    hoursShort: "h",
    deltaVsStayLabel: "vs Stay",
    cheaperThanStay: "less than staying",
    moreThanStay: "more than staying",
    sameAsStay: "same as staying",
    replacementLabel: "Replacement",
    noDependenciesSelected: "Select dependencies on the left to evaluate ecosystem switch friction.",
    sourceTag: "Current",
    targetTag: "Target",
    stockShort: "stock",
    solderedShort: "soldered",
    slotsShort: "slot(s)",
    eccTag: "ECC",
    warrantyFootnote:
      "Community RAM ceilings and 007revad unlock scripts are verified by owners but fall outside vendor warranty coverage. Always keep verified 3-2-1 backups before upgrading.",
    checklistForLabel: "Checklist for",
    resetChecklist: "Reset checks",
    requiredTag: "Required",
    optionalTag: "Optional",
    invalidUrlNotice: "Malformed share parameters were detected and safely reset to default upgrade settings.",
    dismiss: "Dismiss",
    frictionLabels: {
      none: "Native",
      low: "Low friction",
      medium: "Medium friction",
      high: "High friction",
    },
    phaseLabels: {
      pre_flight: "Pre-flight",
      backup: "Cold Backup",
      hardware: "Hardware",
      cutover: "Cutover",
      verify: "Verify",
    },
  },
  de: {
    stayTargetLabel: "Upgrade bei derselben Marke",
    crossBrandTargetsLabel: "Markenwechsel-Kandidaten",
    addTargetPlaceholder: "Weiteres NAS zum Vergleich hinzufügen...",
    baselineSpecLabel: "Ausgangs-Hardware",
    synologyPresetBtn: "Synology-Upgrade-Vorlage",
    existingHddLabel: "Vorhandene Festplatten (SMR-Prüfung)",
    existingHddNone: "Nicht angegeben (SMR-Prüfung überspringen)",
    smrRiskWarning:
      "Gewählte Festplatten nutzen SMR — keine Multi-Bay-RAID-Rebuilds mit SMR durchführen; zuerst auf CMR wechseln.",
    cmrGroupLabel: "CMR · RAID-sicher",
    smrGroupLabel: "SMR · RAID-Risiko",
    noIgpuLabel: "Keine iGPU",
    hasIgpuLabel: "iGPU",
    chassisCostLabel: "Leergehäuse UVP",
    totalCostLabel: "Gesch. Umstiegssumme",
    downtimeLabel: "Gesch. Ausfallzeit",
    hoursShort: "Std.",
    deltaVsStayLabel: "vs. Verbleib",
    cheaperThanStay: "günstiger als Verbleib",
    moreThanStay: "teurer als Verbleib",
    sameAsStay: "gleich wie Verbleib",
    replacementLabel: "Alternative",
    noDependenciesSelected: "Wählen Sie links Abhängigkeiten aus, um Ökosystem-Reibung zu prüfen.",
    sourceTag: "Aktuell",
    targetTag: "Ziel",
    stockShort: "ab Werk",
    solderedShort: "verlötet",
    slotsShort: "Slot(s)",
    eccTag: "ECC",
    warrantyFootnote:
      "Inoffizielle RAM-Limits und 007revad-Skripte sind durch Nutzer bestätigt, liegen jedoch außerhalb der Herstellergarantie. Immer vorab ein 3-2-1-Backup prüfen.",
    checklistForLabel: "Checkliste für",
    resetChecklist: "Zurücksetzen",
    requiredTag: "Pflicht",
    optionalTag: "Optional",
    invalidUrlNotice: "Ungültige Freigabeparameter erkannt und auf Standardwerte zurückgesetzt.",
    dismiss: "Schließen",
    frictionLabels: {
      none: "Nativ",
      low: "Gering",
      medium: "Mittel",
      high: "Hoch",
    },
    phaseLabels: {
      pre_flight: "Vorprüfung",
      backup: "Kalt-Backup",
      hardware: "Hardware",
      cutover: "Umstellung",
      verify: "Verifikation",
    },
  },
  ja: {
    stayTargetLabel: "同メーカー継続アップグレード候補",
    crossBrandTargetsLabel: "他社乗り換え比較候補",
    addTargetPlaceholder: "比較する NAS を追加...",
    baselineSpecLabel: "現行機スペック",
    synologyPresetBtn: "Synology 買い替えプリセット",
    existingHddLabel: "既存の HDD（任意・SMR 判定）",
    existingHddNone: "指定なし（SMR 判定をスキップ）",
    smrRiskWarning:
      "選択中の HDD は SMR 方式です。複数ベイ RAID 再構築での障害リスクが高いため、移行前に CMR HDD への交換を推奨します。",
    cmrGroupLabel: "CMR · RAID 安全",
    smrGroupLabel: "SMR · RAID 高リスク",
    noIgpuLabel: "iGPU なし",
    hasIgpuLabel: "iGPU 搭載",
    chassisCostLabel: "本体参考価格",
    totalCostLabel: "買い替え総コスト目安",
    downtimeLabel: "想定移行時間",
    hoursShort: "時間",
    deltaVsStayLabel: "継続比",
    cheaperThanStay: "継続より安価",
    moreThanStay: "継続より割高",
    sameAsStay: "継続と同額",
    replacementLabel: "代替手段",
    noDependenciesSelected: "左側の依存機能を選択すると移行時の機能ギャップを表示します。",
    sourceTag: "現行機",
    targetTag: "候補",
    stockShort: "標準",
    solderedShort: "オンボード",
    slotsShort: "スロット",
    eccTag: "ECC",
    warrantyFootnote:
      "非公式メモリ上限や 007revad 解除スクリプトはコミュニティ実証済みですがメーカー保証外です。作業前に必ず 3-2-1 バックアップを確認してください。",
    checklistForLabel: "対象チェックリスト",
    resetChecklist: "チェックを初期化",
    requiredTag: "必須",
    optionalTag: "任意",
    invalidUrlNotice: "共有リンクのパラメータが不正だったため、既定の比較へ安全に復元しました。",
    dismiss: "閉じる",
    frictionLabels: {
      none: "そのまま維持",
      low: "影響小",
      medium: "移行作業あり",
      high: "代替構成が必要",
    },
    phaseLabels: {
      pre_flight: "事前確認",
      backup: "退避バックアップ",
      hardware: "機器構築",
      cutover: "データ移行",
      verify: "最終検証",
    },
  },
  fr: {
    stayTargetLabel: "Mise à niveau même marque",
    crossBrandTargetsLabel: "Candidats changement de marque",
    addTargetPlaceholder: "Ajouter un autre NAS à comparer...",
    baselineSpecLabel: "Matériel actuel",
    synologyPresetBtn: "Préréglage mise à niveau Synology",
    existingHddLabel: "Disques actuels (vérification SMR optionnelle)",
    existingHddNone: "Non spécifié (ignorer l'alerte SMR)",
    smrRiskWarning:
      "Les disques sélectionnés sont SMR — évitez de reconstruire un RAID multi-baies avec des disques SMR ; remplacez-les par des disques CMR.",
    cmrGroupLabel: "CMR · Sûr pour RAID",
    smrGroupLabel: "SMR · Risque RAID élevé",
    noIgpuLabel: "Sans iGPU",
    hasIgpuLabel: "iGPU",
    chassisCostLabel: "Châssis neuf (MSRP)",
    totalCostLabel: "Coût total estimé",
    downtimeLabel: "Fenêtre de bascule",
    hoursShort: "h",
    deltaVsStayLabel: "vs Rester",
    cheaperThanStay: "moins cher que rester",
    moreThanStay: "plus cher que rester",
    sameAsStay: "identique à rester",
    replacementLabel: "Remplacement",
    noDependenciesSelected: "Sélectionnez vos dépendances à gauche pour évaluer la friction logicielle.",
    sourceTag: "Actuel",
    targetTag: "Cible",
    stockShort: "d'origine",
    solderedShort: "soudé",
    slotsShort: "slot(s)",
    eccTag: "ECC",
    warrantyFootnote:
      "Les limites RAM communautaires et scripts 007revad sont vérifiés par les utilisateurs mais hors garantie constructeur. Vérifiez toujours vos sauvegardes 3-2-1.",
    checklistForLabel: "Liste pour",
    resetChecklist: "Réinitialiser",
    requiredTag: "Requis",
    optionalTag: "Optionnel",
    invalidUrlNotice: "Paramètres d'URL invalides détectés et réinitialisés aux paramètres par défaut.",
    dismiss: "Fermer",
    frictionLabels: {
      none: "Natif",
      low: "Faible",
      medium: "Moyen",
      high: "Élevé",
    },
    phaseLabels: {
      pre_flight: "Pré-vol",
      backup: "Sauvegarde froide",
      hardware: "Matériel",
      cutover: "Bascule",
      verify: "Vérification",
    },
  },
  es: {
    stayTargetLabel: "Actualización misma marca",
    crossBrandTargetsLabel: "Candidatos de cambio de marca",
    addTargetPlaceholder: "Añadir otro NAS para comparar...",
    baselineSpecLabel: "Equipo actual",
    synologyPresetBtn: "Preajuste actualización Synology",
    existingHddLabel: "Discos actuales (comprobación SMR opcional)",
    existingHddNone: "Sin especificar (omitir aviso SMR)",
    smrRiskWarning:
      "Los discos seleccionados son SMR — no reconstruyas un RAID multibahía con discos SMR; cámbialos por CMR antes de migrar.",
    cmrGroupLabel: "CMR · Seguro para RAID",
    smrGroupLabel: "SMR · Riesgo alto en RAID",
    noIgpuLabel: "Sin iGPU",
    hasIgpuLabel: "iGPU",
    chassisCostLabel: "Chasis nuevo (MSRP)",
    totalCostLabel: "Coste total est.",
    downtimeLabel: "Tiempo est. de corte",
    hoursShort: "h",
    deltaVsStayLabel: "vs Seguir",
    cheaperThanStay: "menos que seguir",
    moreThanStay: "más que seguir",
    sameAsStay: "igual que seguir",
    replacementLabel: "Alternativa",
    noDependenciesSelected: "Selecciona dependencias a la izquierda para evaluar la fricción del ecosistema.",
    sourceTag: "Actual",
    targetTag: "Destino",
    stockShort: "de serie",
    solderedShort: "soldada",
    slotsShort: "ranura(s)",
    eccTag: "ECC",
    warrantyFootnote:
      "Los límites de RAM no oficiales y los scripts 007revad están verificados por la comunidad pero fuera de la garantía del fabricante. Mantén copias 3-2-1.",
    checklistForLabel: "Lista para",
    resetChecklist: "Reiniciar",
    requiredTag: "Obligatorio",
    optionalTag: "Opcional",
    invalidUrlNotice: "Se detectaron parámetros inválidos y se restauró la configuración predeterminada.",
    dismiss: "Cerrar",
    frictionLabels: {
      none: "Nativo",
      low: "Baja",
      medium: "Media",
      high: "Alta",
    },
    phaseLabels: {
      pre_flight: "Revisión previa",
      backup: "Copia en frío",
      hardware: "Hardware",
      cutover: "Migración",
      verify: "Verificación",
    },
  },
  zh: {
    stayTargetLabel: "同品牌升级目标",
    crossBrandTargetsLabel: "跨品牌换机对比目标",
    addTargetPlaceholder: "添加其他品牌 NAS 对比...",
    baselineSpecLabel: "当前旧机参数",
    synologyPresetBtn: "群晖旧机升级预设",
    existingHddLabel: "旧盘型号（可选，检测叠瓦盘风险）",
    existingHddNone: "暂不选择（跳过旧盘 SMR 检测）",
    smrRiskWarning:
      "检测到旧盘为 SMR 叠瓦盘：切勿直接迁移并重建多盘 RAID，极易卡死掉盘，建议先换用 CMR 硬盘并冷备数据。",
    cmrGroupLabel: "CMR 垂直盘 · RAID 安全",
    smrGroupLabel: "SMR 叠瓦盘 · 迁移高危",
    noIgpuLabel: "无核显",
    hasIgpuLabel: "带核显",
    chassisCostLabel: "新裸机参考价",
    totalCostLabel: "换机预估总支出",
    downtimeLabel: "预估切换耗时",
    hoursShort: "小时",
    deltaVsStayLabel: "较留守差额",
    cheaperThanStay: "低于留守方案",
    moreThanStay: "高于留守方案",
    sameAsStay: "与留守基本持平",
    replacementLabel: "替代方案",
    noDependenciesSelected: "在左侧勾选当前重度依赖的功能，以评估跨品牌生态替代成本。",
    sourceTag: "当前旧机",
    targetTag: "对比目标",
    stockShort: "原配",
    solderedShort: "板载",
    slotsShort: "槽",
    eccTag: "ECC",
    warrantyFootnote:
      "社区实测非官方内存上限与 007revad 解锁脚本虽经机主验证，但超出厂商官方质保范围。换机前务必先完成可读取的 3-2-1 冷备。",
    checklistForLabel: "当前清单目标",
    resetChecklist: "清空勾选",
    requiredTag: "必做",
    optionalTag: "可选",
    invalidUrlNotice: "检测到无效或损坏的分享参数，已安全恢复默认换机对比设置。",
    dismiss: "关闭",
    frictionLabels: {
      none: "原生保留",
      low: "平滑替代",
      medium: "需迁移配置",
      high: "改动较大",
    },
    phaseLabels: {
      pre_flight: "换机前检查",
      backup: "中转冷备",
      hardware: "装机建池",
      cutover: "数据回迁",
      verify: "校验收尾",
    },
  },
};

export function getMigrationExtraCopy(locale: Locale): MigrationExtraCopy {
  return EXTRA_COPY[locale];
}

export function getDependencyLabel(locale: Locale, dep: SynologyEcosystemDependency): string {
  const t = createTranslator(locale);
  switch (dep) {
    case "shr_mixed_drives":
      return t("migration.depShrMixed");
    case "synology_photos":
      return t("migration.depPhotos");
    case "active_backup":
      return t("migration.depActiveBackup");
    case "surveillance_station":
      return t("migration.depSurveillance");
    case "hyper_backup":
      return t("migration.depHyperBackup");
    case "plex_4k_hw_transcode":
      return t("migration.depPlex4k");
    case "docker_files_only":
      return t("migration.depDockerFiles");
  }
}
