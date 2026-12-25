# 项目路线图（Roadmap）

- **当前进度**：`M0～M5` 全部完成，已正式更名为 `NASWiki`（`https://naswiki.com`），创建公开仓库 `evepupil/naswiki` 并推送主分支，完成 Cloudflare Workers（`naswiki`）自定义域名部署上线、正式域全链路 HTTPS 200 核验与 IndexNow 1,572 页首次推送 · **最近更新**：2026-12-26
- **上游文档**：[需求设计](./需求设计.md) · [技术设计](./技术设计.md) · [架构设计](./架构设计.md) · [前端设计](./前端设计.md)

---

## 1. 项目总目标

基于 `wiki-tpl`、`GolfSimWiki` 与 `PowerRackWiki` 成熟工程底座构建并上线 **`NASWiki`（`naswiki.com`）**：前 6–9 个月聚焦纯血家用与中小微 NAS（覆盖 **15 家主流品牌、约 129～145 台主力在售+经典退市 NAS** 及 **60～75 条参考 CMR/SMR 硬盘、扩容内存与 UPS 档位**），以拆机级与固件版本级准确率打通**场景选型与 4K 转码/盘锁红绿灯筛查器**、**双方案 3 年 TCO + 真实 TiB + UPS 续航计算器**和**群晖老机迁徙对比器**，同步上线 **EN/DE/JA/FR/ES/ZH 六语言**、国家产地页、精选 `A vs B` 对比页与 `/data/` 开源数据集 `open-nas-specs`，零服务器月租托管于 Cloudflare Workers，通过整机与 WD Red Plus 硬盘双层高佣联盟及后续广告实现被动变现。

---

## 2. 里程碑总览

| 里程碑 | 目标 | 状态 | 依赖 | 模块文档 | 退出标准 |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **[M0](#m0)** | 初始化 `pnpm workspace`、10 张规范化表 Zod 模型（含独立 `cpu_profiles` 与 `nas_m2_slots`）、置信度与六语 ICU 基础、本机 SQLite 事务存储及暗坑样板种子（需求 `4.1`、`5.1`） | 已完成 | 无 | [L1-规范化硬件模型与多语基础](./模块设计/L1-规范化硬件模型与多语基础.md) · [L3-本机存储与三档多轨采集](./模块设计/L3-本机存储与三档多轨采集.md) | 涵盖 DS920+/DS923+/DS925+（DSM 7.3）、DXP4800 Plus 不对称槽、F4-424 Pro 单槽、WD Red SMR/CMR 尾缀的样板经 `check / ingest / backup` 跑通；`pnpm check` 全绿 |
| **[M1](#m1)** | 实现 `packages/nas-core` 纯函数内核：4K HDR 转码分级、分离式 SATA/M.2 盘锁判定、TB→TiB 与 SMR 红灯拦截、分时电价 3 年 TCO 与 UPS 续航、群晖迁徙打分、分区双层联盟路由与 URL/Markdown 编解码（需求 `1.1～3.3`、`4.4`） | 已完成 | `M0`（共享 L1 类型后可并行） | [L2-选型转码与TCO迁徙计算内核](./模块设计/L2-选型转码与TCO迁徙计算内核.md) | 全部编解码分级、DSM 7.3 分离盘锁、SMR 阻断、3 年电费 TCO、UPS 续航、DS920+→DS925+ 反向降级红灯与分区联盟回退 Vitest 单测 100% 通过 |
| **[M2](#m2)** | 搭建六语言前端壳层（方向 A 服务器岩青令牌、地区/币种切换）、NAS/硬盘/内存目录、单品百科页与双层分区购买卡、动态与白名单对比页、国家产地页、开放数据页与合规五页（需求 `4.3～4.5`） | 已完成 | `M0`、`M1` | [L5-六语言百科对比与变现页群](./模块设计/L5-六语言百科对比与变现页群.md) | `pnpm check` 全绿；本机 Edge 截取桌面/手机/明暗主题及德/日长词页面无溢出、无死链、WD Red Plus 与绿联/铁威马分区出口核验正确 |
| **[M3](#m3)** | 落地首页入口、`/screener` 场景选型红绿灯、`/tco-calculator` 双方案 3 年 TCO 堆叠图 + TiB/SMR/UPS 计算器、`/migration` 群晖老机迁徙对比与非官方内存/脚本总表，以及 Canvas PNG / Reddit Markdown 导出（需求 `1.1～3.3`、`4.4`） | 已完成 | `M1`、`M2` | [L6-选型红绿灯与TCO迁徙工作台](./模块设计/L6-选型红绿灯与TCO迁徙工作台.md) | `pnpm check` 全绿；德国电价双方案对比、SMR 红灯一键换盘、DS920+→DS925+ 反向降级警示、URL 复现、PNG 导出与工具页零返佣洁净度实测通过；启本地 dev 服务供验收 |
| **[M4](#m4)** | 执行三档多轨真实数据采集（QNAP 兼容 API / TerraMaster & Aoostar Shopify / TrueNAS WP API / Buffalo / `synology.cn` / `ugnas.com` 等）与六语言译文补齐（需求 `4.1`、`4.3`、`5.2`） | 已完成 | `M0`（**与 `M1～M3` 并行推进**） | [L3-本机存储与三档多轨采集](./模块设计/L3-本机存储与三档多轨采集.md) · [L1-规范化硬件模型与多语基础](./模块设计/L1-规范化硬件模型与多语基础.md) | 15 品牌 129～145 台主力 NAS + 60～75 条参考硬盘/内存/UPS + 关键非官方内存与拆机槽位核验入库零阻断；6 语译文欠账清零 |
| **[M5](#m5)** | 静态导出 `catalog-core.json`、6 语言 Sitemap/`hreflang`、`llms.txt`、`/data/` `open-nas-specs` 开源包、工具页洁净扫描与文件数门禁，发布 Cloudflare Workers 并验收上线（需求 `4.5`、`5.1`） | 已完成 | `M3`、`M4` | [L4-静态导出与发布门禁](./模块设计/L4-静态导出与发布门禁.md) | 死链、文件数预算（<20,000）、三大工具页零返佣自动门禁与预览域 `_headers` 体检全绿；正式部署 `naswiki.com` 抽查 200 并推送 IndexNow |

---

## 3. 里程碑与架构分层对应详情（含 Swarm 并行指引）

### M0
- **关联架构层**：对应 [架构设计 - 第 3 节](./架构设计.md#3-分层架构与模块划分与下游-roadmap-及模块文档一一对应) 中的 `L1` 与 `L3`（底座部分）。
- **Swarm 建议**：由 **Gemini Neon (High)** 单路先搭好 monorepo 骨架、TS 严格配置、10 张规范化表与 SQLite 迁移，跑通样板入库与 `pnpm check` 后再放开多路并行。

### M1
- **关联架构层**：对应 `L2 选型转码与 TCO 迁徙计算内核`。
- **Swarm 建议**：由 **Gemini Neon (High)** 承接，`M0` 定死 `packages/catalog` 共享类型后立即与 `M4` 数据采集并发推进。

### M2
- **关联架构层**：对应 `L5 六语言百科对比与变现页群`（兼 `L4` 基础导出）。
- **Swarm 建议**：由 **Gemini Neon (High)** 先落齐 `tokens.css`（服务器岩青令牌）与 `components/ui/`，再拆「壳层 + 目录 + 单品百科页」「对比 + 产地 + 专题 + 开放数据与合规页」两路并行。

### M3
- **关联架构层**：对应 `L6 选型红绿灯与 TCO 迁徙工作台`。
- **Swarm 建议**：由 **Gemini Neon (High)** 拆「选型红绿灯 + 群晖迁徙台」「双方案 3 年 TCO 堆叠图 + TiB/SMR/UPS + PNG 合成」两路并行，完成后用本机 Windows Edge 跑全场景截图验收。

### M4
- **关联架构层**：对应 `L3 三档多轨采集` 与 `L1 六语译文`。
- **Swarm 建议**：**数据采集与六语译文苦工全部指定 Gemini Helium 系列模型多路并行**（按来源分组：QNAP API + TerraMaster/Aoostar/TrueNAS/Buffalo 自动组 / `synology.cn` + `ugnas.com` + ASUSTOR/UNAS/Beelink/Minisforum/ZimaSpace 组 / 参考 CMR-SMR 硬盘 + 扩容内存 + UPS 与非官方拆机核验组 / 六语译文与精选对比文案组）。

### M5
- **关联架构层**：对应 `L4 静态导出、开源包与发布门禁`。
- **Swarm 建议**：由 **Gemini Neon (High)** 合流验收，确保工具页零返佣自动扫描、六语言 `hreflang`、`open-nas-specs` 开源包与 Edge 实机渲染全部达标，启动本地开发服务供站长验收。

---

## 4. 变更记录

| 日期 | 变更说明 |
| :--- | :--- |
| 2026-12-24 | 初始化 `NASWiki` 路线图，锁定纯血家用 NAS 边界与方向 A 视觉规范，确立 `M0～M5` 与 `L1～L6` 双向链接 |
| 2026-12-24 | 完成 `M0`（monorepo 骨架、L1 10 表 Zod 契约、L3 SQLite 事务存储与暗坑样板种子，`pnpm check` 17/17 绿灯）；启动 `M1` 与 `M4` 多路并发 |
| 2026-12-24 | 完成 `M1`（`packages/nas-core` 20/20 单测全绿）、`M4`（15 品牌 132 台 NAS、61 CPU、249 M.2 槽、84 配件、36 组精选对决、6 语 3,126 条译文全量入库）及 `L4` 静态导出与门禁底座（55/55 单测全绿）；启动 `M2` 前端建设 |
| 2026-12-24 | 完成 `M2` 与 `M3` 全站六语言前端（1,574 页静态导出、`verify-output` 0 死链、`verify-clean-tools` 18/18 页零返佣通过）；进入 `M5` 评审、Edge 多端视觉验收与上线准备 |
| 2026-12-24 | 完成 `M5` 终审小修（新增 `wrangler.jsonc`、修复 3 处跨页 URL 联动与 SVG React 19 水合提示、补齐 `icon.svg`），`pnpm check` + `--verify-out` + `wrangler deploy --dry-run` + Windows Edge 27 场景零报错验收全绿；本机 dev 已启待站长确认后上线 |
| 2026-12-25 | 完成全量深度审计 8/8 P0 + 16/16 P1（含六语顶栏 5 项去黑话改造）+ 9/10 P2 清零：修正双倍硬盘功耗与跨币种电费、放行 9 台全闪机型、实现 1,310 页原生 `<html lang>`、静态体积由 1.38 GiB 瘦身至 511 MiB 并支持中文别名快搜、升级洁净门禁扫描全部 JS 分片、1440px 全部数据表零右裁切、全站 83 测与 Windows Edge 实机验收全绿 |
| 2026-12-26 | 完成 `M5` 正式上线：全仓更名为 `NASWiki` / `https://naswiki.com` / `naswiki`，补装本地 `wrangler@4.144.0` 并绑定自定义域名 `naswiki.com`，创建并推送 GitHub 公开仓库 `evepupil/naswiki`，正式部署 Cloudflare Workers（版本 `f70e6c17-a92d-4c5b-8d52-9bb23fcf49be`），正式域全端点 HTTPS 200 零旧名残留核验通过，IndexNow 推送 1,572 页返回 HTTP 200 |
