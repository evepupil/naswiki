# L2：选型转码与 TCO 迁徙计算内核

- **模块定位**：驱动三大核心纯前端工具与双层分区联盟路由的确定性 TypeScript 纯函数计算引擎，100% 单元测试覆盖，彻底防 AI 摘要截流与过时口径误导。
- **对应代码**：`packages/nas-core/`
- **所属里程碑**：[M1（选型转码与 TCO 迁徙计算内核）](../roadmap.md#m1)
- **上游文档**：[需求设计](../需求设计.md) · [技术设计](../技术设计.md) · [架构设计](../架构设计.md) · [L1-规范化硬件模型与多语基础](./L1-规范化硬件模型与多语基础.md)
- **当前状态**：已完成并通过 20 项核心单测与全仓门禁
- **最近更新**：2026-12-24

---

## 1. 职责与边界

1. **工具 1 内核 — 场景选型 + 4K 转码 & 硬盘锁红绿灯引擎**：
   - 联动 `cpu_profiles` 判定 4K HDR 硬件转码绿/黄/红灯（无核显 AMD V1500B/R1600 遇 ≥1 路实时硬转直接判红，提示 Plex Pass vs Jellyfin 免费与 Immich OpenVINO 加速差异）；
   - 按 `sata_drive_lock_policy` + `m2_drive_lock_policy` + `drive_lock_min_os_ver` 分别出灯（例：DS925+ 在 DSM 7.3+ 下 SATA 主盘位绿灯带版本注记、M.2 建池黄灯标注需 `007revad` 脚本解锁）；
   - 校验内存（Immich AI 建议 ≥8–16GB、重度 VM 校验 `ram_community_max_gb` 与物理槽数）、网口与空载噪音 dBA；被红灯淘汰的爆款机型归入“为什么没推荐 X”解释列表。
2. **工具 2 内核 — 双方案 3 年 TCO + 真实容量（TiB）+ SMR 防坑 + UPS 续航引擎**：
   - 精准计算单盘二进制容量 $\text{TiB} = \text{TB} \times 0.909495$、主流阵列（RAID 1/5/6/10、SHR-1/2、ZFS RAIDZ1/2）可用容量与文件系统开销（DSM 每盘 10GB + Btrfs 4% / ext4 2%，ZFS 建议预留 15%–20%）；
   - **SMR 叠瓦盘高危红灯阻断**：凡 `recording_tech === 'SMR'` 或 `raid_safe === false` 进入多盘阵列立即输出高危阻断卡片与一键替换同容量安全 CMR 盘的差价重算；
   - **含分时电价 3 年电费与 6 段堆叠 TCO**：按每日高负载/空载/休眠小时加权算 $W_{\text{avg}}$，支持常规电价与峰谷分时电价（内置美 \$0.17 / 德 €0.38 / 欧 €0.26 / 日 ¥35 预设），算清裸机 + 硬盘 + 内存 + NVMe + UPS + 3 年电费及每可用 TiB 3 年总成本；
   - **UPS 安全关机续航**：校核峰值负载率（>80% 黄 / >100% 红），按铅酸有效放电效率估算续航分钟数（`≥15min` 绿 / `8–15min` 黄 / `<8min` 红）。
3. **工具 3 内核 — 群晖老机迁徙 & 跨品牌升级记分卡**：
   - 以老机（DS920+/DS923+/DS220+/DS423+ 等）为基准比对候选新机，自动触发**反向降级红灯**（如 DS920+ 带核显换 DS925+ 无核显）；
   - 区分同品牌无损插盘迁移 vs 跨品牌必须“中转冷备 + 全盘重建”，若用户无闲置等价冷备盘自动将中转外置盘预算计入总迁移成本；标明 SHR / Active Backup / Photos 替代痛点，并生成可勾选迁徙步骤清单。
4. **双层分区联盟路由与分享编解码**：按 `US / DE / EU / UK / JP` 输出整机高佣出口（UGREEN 8%–15%、TerraMaster 10%、ZimaSpace 5% 或分区 Amazon/Adorama/Alternate.de）+ 硬盘高佣出口（Western Digital 官方 CJ 5%–10% / 90 天），日区严禁将高价件导流乐天；将三工具状态编码为短 URL 查询串与干净 Reddit Markdown 表格。
5. **严格边界**：纯同步内存计算，零 DOM/React 依赖、零网络与数据库依赖。

---

## 2. 结构与数据流

```text
packages/nas-core/src/
├── screener/
│   ├── transcode-grader.ts   # 4K HDR / AV1 / Immich 编解码分级
│   ├── drive-lock-eval.ts    # 分离式 SATA/M.2 盘锁与 DSM 版本判定
│   └── screener-engine.ts    # 多约束红黄绿灯打分与淘汰原因生成器
├── tco/
│   ├── capacity-tib.ts       # TB->TiB、阵列冗余、Btrfs/ext4/ZFS 损耗与 SMR 红灯
│   ├── power-tco.ts          # 每日负载曲线、峰谷分时电价与 3 年 6 段总成本
│   └── ups-runtime.ts        # UPS 负载率与有效电池续航安全关机分钟估算
├── migration/
│   └── synology-migrator.ts  # 留守 vs 换阵营记分卡、反向降级预警与迁徙步骤清单
├── affiliate/
│   └── dual-tier-router.ts   # 分区整机 + WD CJ 配件双层联盟路由（防同名坑与乐天封顶）
└── share/
    ├── url-codec.ts          # 免登录短 URL 编解码与容错回退
    └── markdown-export.ts    # 适配 r/DataHoarder / r/synology 的干净 Markdown 导出
```

---

## 3. 关键决策

1. **绝不与 `nasraidcalc.com` 拼 URE 重建概率仿真**：容量计算聚焦真实可用 TiB、每 TiB 三年成本与 SMR 防坑拦截，省下研发复杂度且直击真实购买决策。
2. **SMR 检测精确到型号尾缀**：`WD Red EFAX` 2/3/4/6TB 判 SMR 高危红灯，而 `≥8TB` 的同系列与 `WD Red Plus (EFPX/EFBX)` 判 CMR 绿灯，杜绝一刀切误杀。

---

## 4. 当前实现

已完成 `packages/nas-core/` 全部纯同步内存计算模块（零 DOM/React/Node/SQLite 依赖，ESLint 边界拦截全绿）：
- `src/screener/`：`transcode-grader.ts`、`drive-lock-eval.ts`、`screener-engine.ts`（AMD V1500B/R1600 无核显 4K 判红 vs QuickSync 分级与 AV1/字幕提示；DSM 7.3+ 分离式 SATA/M.2 盘锁判定与 `007revad` 脚本链接；不对称 M.2 通道与 PCIe 3.0 x1 限速识别；Top 3 短名单与“为什么没推荐 X”折叠原因）。
- `src/tco/`：`capacity-tib.ts`、`power-tco.ts`、`ups-runtime.ts`（精确 `TB × 0.9094947` 与 RAID/SHR/ZFS 文件系统损耗；SMR 叠瓦盘高危红灯阻断与一键匹配安全 CMR 盘差价重算；美/德/欧/英/日分时与常规电价 3 年 6 段堆叠 TCO；峰值浪涌负载率与 Peukert 安全关机续航分钟估算）。
- `src/migration/synology-migrator.ts`：老机基准留守 vs 跨品牌记分卡、DS920+→DS925+ 无核显反向降级红灯、跨品牌无冷备盘自动计入中转盘预算、官方/非官方内存上限与动态迁徙步骤清单。
- `src/affiliate/dual-tier-router.ts`：按 `US/DE/EU/UK/JP` 分区整机高佣（UGREEN Awin/Impact、TerraMaster GoAffPro、ZimaSpace Awin）与零售商回退、WD Red Plus 官方 CJ 优先且屏蔽 SMR 与日区乐天、全链路强制 `rel="sponsored nofollow noopener"`。
- `src/share/`：`url-codec.ts`（三工具短参数编解码与损坏参数安全回退）与 `markdown-export.ts`（纯净无联盟 Reddit Markdown 导出）。
- Vitest 共 3 份测试文件 20 项核心单测全部通过。

---

## 5. 验证方式

- Vitest 严密覆盖：
  - AMD V1500B/R1600 4K 转码判红 vs Intel N100/8505/i5-1235U 分级；
  - DS925+ 在 DSM 7.3+ 下 SATA 放行但 M.2 标黄（需脚本）；
  - TerraMaster F4-424 Pro 单内存槽上限 32GB 校验；
  - WD Red 6TB `EFAX` 触发 SMR 红灯 vs WD Red Plus 8TB `EFPX` 绿灯；
  - 德国 €0.38/kWh 分时与常规电价下双方案 3 年 TCO 精确差值；
  - UPS >80% 黄灯 / >100% 红灯 / <8min 红灯；
  - DS920+→DS925+ 勾选 4K 转码触发反向降级红灯、跨品牌无冷备盘自动计入中转盘预算；
  - 日本区屏蔽乐天、WD Red Plus 优先 CJ 路由与 URL 损坏容错回退。

---

## 6. 待扩展项

- `V1.1` 增加“无核显 NAS + 外挂 N100 迷你主机算力伴侣”联合功耗与 3 年总成本模式。

---

## 7. 改动历史

| 日期 | 说明 |
| :--- | :--- |
| 2026-12-24 | 初始化 L2 模块设计文档，锁定选型红绿灯、3 年分时 TCO/TiB/SMR/UPS 与群晖迁徙计算内核 |
| 2026-12-24 | 完成 M1 `packages/nas-core/` 全部纯函数算子、分区双层联盟路由、URL/Markdown 编解码并通过 20 项 Vitest 单测 |
| 2026-12-25 | 修复双倍机械硬盘功耗、跨币种电价汇率换算、9 台全闪 NVMe 选型放行、Intel/AMD/Rockchip 核显引擎区分、照片 AI 黄灯保留、无脚本红线拦截、物理内存槽位约束与满配单槽过滤、负数/NaN/Infinity 防呆、换机旧盘 SMR 检测与 TiB 中转预算，并补齐真实 132 机型回归单测 |
