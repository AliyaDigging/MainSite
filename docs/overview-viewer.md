# 分层故事总览浏览页

访问 `/view/overview`（支持深链接 `/view/overview/:sectionId?expand=<beatId>&flag=<varName>&layers=gates`），或从顶部导航栏“查看数据 → 分层故事总览”进入。

本页读取 `public/data/aliya2_demo/20260619/flowcharts/overview/` 下的 `overview.json` 与 `sections/*.json`（契约为 `script14_overview.ts` / `script14.ts` version 1），并在展开具体节拍时按需加载同目录下的 `story_outline.json`。所有变量与门控关系均为静态结构分析（“可能影响 / may affect”），不代表实时存档或执行结果。

## 四层交互说明

1. **T0 故事地图（`/view/overview`）**
   - 首屏仅请求轻量级的 `overview.json`、`external_configs.json` 与 `metadata_manifest.json`，无需等待完整大纲下载。
   - 按结构自动划分的章节带组织分段卡片；章节带右上角支持一键折叠为单卡片（三盒极简总览）。
   - 互相等待解锁的强连通会话（`2.3.1 / 3.1 / 3.2.1`）展示为独立的并行交织中枢卡片。
   - 实线表示故事推进或会话启动；跨段门控虚线默认隐藏以避免连线杂乱，可通过工具栏“显示门控虚线”开关、悬浮分段卡片或追踪变量时按需显现。
   - 点击任意分段卡片下钻进入对应的 **T1 分段地图**；点击卡片右上角 `ℹ` 图标可在右侧检查器中查看分段摘要。

2. **T1 分段地图（`/view/overview/:sectionId`）**
   - 按需请求并缓存 `sections/<sectionId>.json`。
   - **节拍卡片**：合并线性对话链、细微修饰分支（显示“N 处细微选项”徽章）、长时间等待（`⏱ 分钟`）与条件等待（`⛓ 等待条件`）；`waitForever` 展示为“等待后续解锁”而非结局。
   - **路线分支（ROUTE）与关键分支**：以菱形标识展示，路线分支（如 `3.4` 的三种潜入方案）使用独立玫红强调色并注明汇合节拍；各路线专有区域由虚线 `RouteBox` 框出，支持折叠为带变量标签的单张路线卡。
   - **条件门控（Gate）**：展示变量判断分流（如 `C3_3_Key?`、`C3_3safe?`），边上直接标注成立条件。
   - **变量追踪（Flag Trace）**：悬浮或点击任意 `🚩 / ❔ / ⛓` 变量芯片（或图例栏中的变量列表），画布会高亮该变量的全部写入点与检查点并淡化无关节点，右侧检查器同步列出跨分段的全部写入来源（含触发选项文本）与检查位置，点击即可跨分段定位。

3. **T2 节拍内部大纲展开（`?expand=<beatId>`）**
   - 点击节拍卡片右上角的大纲节点计数按钮（或检查器中的“展开内部大纲”），首次触发时按需加载 `story_outline.json`，合成该节拍成员节点的子图并复用 `OutlineGraphViewer` 原地展开。
   - 底层 T1 画布保持挂载，点击“收起内部大纲”或按 `Esc` 立即回到原 T1 视口；点击 T2 节点或连线在右侧直接复用 `OutlineDetails` 展示完整大纲细节。

4. **T3 详细流程图跳转**
   - 在检查器或 T2 展开栏点击“打开详细流程图（新标签页）”，通过 `detailedOutlineRoute(actualJumpInfo)` 在新标签页打开对应详细流程图并自动居中高亮目标节点。

## 全局检索与快捷键

- 搜索框支持检索分段标题、节拍名称、折叠进节拍的原场景标题/对话摘录、玩家选项文本及变量名，选择结果后自动切换至对应层级或激活变量追踪。
- 按 `Esc` 键逐级返回上一层级（关闭搜索下拉 → 收起 T2 节拍展开 → 从 T1 返回 T0 故事地图）。

## 数据同步方式

在 `AliyaDigging_FlowchartParser` 仓库运行生成后，将 `data/flowcharts/overview/` 完整同步至本仓库 `public/data/aliya2_demo/<versionId>/flowcharts/overview/`（版本号与 `outlineSource.versionId` 一致，当前为 `20260619`）。
