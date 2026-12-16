# 故事大纲数据消费说明（version 1）

本文面向后续 VueFlow 应用、节点渲染组件和详细流程图导航模块，说明 `script14` 的输出如何读取、展示和跳转。生成与人工配置方法见 [生成器说明](story-outline.md)，字段的 TypeScript 定义以 [`src/types/script14.ts`](../src/types/script14.ts) 为准。

- 数据文件：`data/flowcharts/outline/story_outline.json`，使用 UTF-8 编码。
- 数据用途：展示压缩后的剧情段落、重大分支、阻塞等待、关键赋值与结局，并导航到真实详细节点。
- 数据性质：**静态故事结构，不是游戏存档、执行轨迹或当前可选选项列表**。
- 本仓库提供数据和契约，不提供 VueFlow 页面、九类节点组件或前端运行时依赖；这些由消费应用实现。

## 1. 最小接入流程

1. 加载 JSON，检查 `version === 1` 和基本结构；未知版本显示兼容性错误，不自行猜测字段。
2. 用 `graphs[].id` 建立图选择器，用 `metadata.title` 显示名称。按业务选择一个 graph，不能假定第一项就是主线。
3. 将选中 graph 的 `data.nodes`、`data.edges` 作为画布数据，注册全部九种同名自定义节点组件。
4. 节点按 `data.handles` 声明渲染端口，边保留 `sourceHandle`、`targetHandle` 与关系样式。
5. 点击节点时，通过 `data.actualJumpInfo` 加载指定详细图，待其就绪后定位目标节点。
6. 提供节点详情和诊断展示：完整摘要、条件、候选解锁、来源及其他跳转目标不必全部挤进卡片。

版本仍为 `1`；`OutlineStory.data.afterWait` 和 `metadata.suppressedSequenceEdges` 都是可选的新增信息，旧输出可缺失。消费端应展示提供的等待后剧情和连接，不自行补造 Story 或恢复被裁剪的顺序边。 新输出还可能包含 `OutlineTimedWait` 和 `metadata.counts.timedWait`：需注册新组件，旧输出缺少 `timedWait` 时按 0 展示；`counts.wait` 的既有语义不变。

建议保留原始 bundle，将选择状态、筛选结果、交互位置等放在应用自己的状态中。不要把 UI 状态回写成脚本生成的数据。

## 2. 顶层与 graph

### 2.1 顶层 `StoryOutlineBundle`

| 字段 | 类型 | 消费含义 |
| --- | --- | --- |
| `version` | 当前为数字 `1` | 数据契约版本；不是剧情版本或生成次数。 |
| `metadata.counts` | 对象 | 全部 graph 的生成统计，详见下表。 |
| `metadata.suppressedSequenceEdges` | 可选 `OutlineSuppressedSequenceEdge[]` | 等待边界上被省略的普通顺序边及来源审计；不用于渲染或补连。 |
| `diagnostics` | `OutlineDiagnostic[]` | 可展示的生成警告；空数组表示本次没有记录的警告。 |
| `graphs` | `StoryOutlineGraph[]` | 可独立加载到画布的图集合。 |

`metadata.counts` 的各项是：

| 字段 | 含义 |
| --- | --- |
| `flowchart` | 参与生成的详细流程图数量。 |
| `sourceNode` | 真实源节点数量，不包含 `OtherFlowchart`、`FOF_JumpFrom` 引用占位节点。 |
| `retainedSourceNode` | 保留下来、成为大纲核心节点的真实源节点数量。 |
| `collapsedSourceNode` | 被压缩的真实源节点数量；与上一项之和等于 `sourceNode`。 |
| `wait` | 大纲中的 `OutlineWait` 数量；全部真实 `WaitForCondition` 都应保留。 |
| `timedWait` | 总时长 ≥120 秒的显式 `WaitTime` 数量；旧输出可缺失，按 0 展示。 |
| `graph` | 输出 graph 数量。 |
| `node` / `edge` | 所有输出节点/边数量，包含合成的外部或初始状态解锁节点/边；边计数不包含裁剪审计记录。 |

因此，`node` 不一定等于 `retainedSourceNode`。不要用两个计数的差异判断数据损坏。等待后 Story 新保留真实源节点或复用既有 Story，不增加合成故事节点；其统计应以本次生成结果为准。

### 2.2 单个 `StoryOutlineGraph`

| 字段 | 类型 | 消费含义 |
| --- | --- | --- |
| `id` | `string` | 大纲 graph 标识，用于选择、缓存和索引。 |
| `metadata.title` | `string` | 汇总来源图的展示标题，可能较长，也可能与另一 graph 同名。 |
| `metadata.sourceFlowchartIds` | `string[]` | 来源详细图的实际 ID；同一详细图可以出现在多个 graph 中。 |
| `metadata.channelIds` | `string[]` | 图内节点的频道标识集合，不是实际文件 ID 列表。 |
| `metadata.counts.node` / `edge` | `number` | 本 graph 的节点和边数量。 |
| `metadata.bounds.width` / `height` | `number` | 预布局画布范围，单位为像素；不是应用视口尺寸。 |
| `data.nodes` | `OutlineNode[]` | 本 graph 的节点。 |
| `data.edges` | `OutlineEdge[]` | 本 graph 的连接关系；端点属于本 graph。 |

graph 按等待边界裁剪前的全部连接形成连通分量，并非“一张详细图对应一个 graph”或“一个频道对应一个 graph”。会话启动和变量解锁可能把多个详细图连接在一起。生成器配置 `ignored_flowchart` 按实际详细图文件 ID 在分析前排除来源；默认排除废案 `15` 和测试图 `83 / 84 / 85 / 86`，其节点和赋值不参与分析，也不出现在来源引用、标题或来源图列表中。计数和等待完整性保证仅覆盖未排除的输入；原详细图仍可独立查看。没有连接的参与内容则独立输出，消费端不应根据标题自动隐藏。裁剪后保留原 graph 归属，因此同一 graph 可以有多个视觉上断开的部分；不要把缺少 next 入边或出边自动当成故事开场或结局。

相同输入和配置会得到确定性输出，但**不承诺修改脚本后 graph ID、组件归属和布局保持不变**。更新 bundle 后应重新确认应用保存的选中 ID 是否仍存在。

## 3. 两套 ID 与跳转目标

消费端必须区分“大纲内部引用”和“详细图导航”，不要解析 ID 前缀推导实际位置。

| 字段 | 引用空间 | 用途 |
| --- | --- | --- |
| `graph.id` | 大纲 graph | 选择大纲画布。 |
| `node.id`、`edge.id` | 大纲节点/边 | 图内索引、选择、端点和边身份。 |
| `edge.source` / `target` | 大纲节点 | 查找连接的节点。 |
| `branchSourceNodeId` | 大纲节点或 `null` | 代表性的分支源，不是详细图原始节点 ID。 |
| `unlockSources[].outlineNodeId`、`waitNodeId` | 大纲节点 | 候选解锁来源、关联等待点。 |
| `afterWait.waitNodeIds[]` | 大纲节点 | 等待后剧情关联的 `OutlineWait` 或 `OutlineTimedWait`；可能不是直接前驱。 |
| `affectedWaitIds`、`affectedConditionIds` | 大纲节点 | 赋值影响的节点索引。 |
| `actualJumpInfo`、`relatedJumpTargets[]`、`activation.target`、`declaredNextTargets[]` | 详细图 | `{ flowchartId, nodeId }` 导航目标。 |
| `sourceRefs[]`、`afterWait.entries[].sourceRef`、`conditions[].source` | 详细图 | `{ flowchartId, nodeId, nodeType }` 原始节点来源；条件来源可在条目或边中出现。 |
| `sourceEdges[]` | 详细图原始边 | `{ flowchartId, edgeId, sourceNodeId, targetNodeId }` 来源追溯，不是大纲端点。 |
| `branchId` / `branchIds[]`（含 `afterWait.branchIds`） | 分支标识 | 分支关联与展示，不作为节点 ID 使用。 |

所有 ID 都按不透明字符串处理。可在应用内建立全 bundle 的 `node.id → { graphId, node }` 索引，辅助“查看等待点”“查看分支源”等大纲内导航；详细图点击则始终使用独立的 `{ flowchartId, nodeId }`。

故事核心节点使用 `outline:<实际文件ID>:<原始节点ID>`；等待后 Story 也使用真实锚点，不新增 synthetic Story ID。已有外部/初始状态说明节点使用 `external:<实际文件ID>:<等待节点ID>`，导航锚定对应真实等待。

例如真实合并节点 `28_29` 位于详细图 `42`，正确目标是：

```json
{ "flowchartId": "42", "nodeId": "28_29" }
```

不能因 `nodeId` 以 `28_` 开头就打开详细图 `28`。`originConversationId`、`channelId` 也都不能代替 `flowchartId`。

## 4. 节点公共结构

### 4.1 节点外层

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `id` | `string` | 大纲节点 ID。 |
| `type` | 九种节点类型之一 | 自定义节点组件注册键，也是类型联合的判别字段。 |
| `position` | `{ x: number, y: number }` | 预计算的左上角坐标，单位为像素。 |
| `style` | `{ width: string, height: string }` | 当前输出为 `"260px"` × `"96px"`，需与实际卡片占位一致。 |
| `data` | 公共字段与该类型专属字段 | 业务显示、导航和来源数据。 |

布局使用纵向 Dagre。坐标高低、数组顺序均不是剧情执行顺序；图可以有分支、环、自环及回边。更改卡片尺寸或展开长文本后，应由应用重新布局，不能继续假定原坐标与范围无重叠。

### 4.2 所有节点的 `data`

| 字段 | 类型 | 含义与展示建议 |
| --- | --- | --- |
| `label` | `string` | 卡片标题，最多 32 个 Unicode 字符，生成器可能截短；不要视为完整原文。 |
| `summary` | `string` | 完整摘要，适合详情面板；人工配置可覆写。 |
| `actualJumpInfo` | `{ flowchartId: string, nodeId: string }` | 默认点击目标，生成时校验其指向真实详细图节点。 |
| `relatedJumpTargets` | 跳转目标数组 | 其他相关来源，适合“查看关联节点”；不是后继列表。 |
| `sourceRefs` | 来源节点数组 | 默认锚点及归属到该节点的压缩来源；不是按执行顺序排列的完整路径。 |
| `channelId` | `string \| null` | 描述性频道，`null` 表示无可用频道信息。 |
| `originConversationId` | `string` | 原始剧情段落 ID，不保证等于合并后的详细文件 ID。 |
| `handles` | `OutlineHandle[]` | 本节点实际声明的端口，详见第 6 节。 |
| `entryCondition` | 可选条件对象 | 此节点携带的原始条件；有文字的故事节点也可能携带，不仅限于 `OutlineCondition`。 |
| `variableEffects` | 可选赋值数组 | `{ variableName, valueAssigned }`，值为 `boolean / string / number`；静态关键赋值，不是当前变量状态。 |
| `branchInfo` | 可选分支信息 | 节点兼任重大分支源时提供；`OutlineDecision` 必有此字段。 |

`branchInfo` 包含 `decisionKind`（`playerChoice / condition / story / mixed`）、`branchIds: string[]` 和 `majorReasons: string[]`。原因是生成器保留分支的说明，不是剧情发生概率或游戏判定结果。

缺失的可选字段表示本节点未提供该信息；明确的 `null` 表示字段存在但未识别、未解析或不适用。空数组表示没有记录的项目，不等于“分析证明世界中不存在其他来源”。允许新增的未知字段，但已知必填字段缺失时应报数据错误。

同一原始节点不会因兼任多个职责重复生成：等待兼任分支源仍是 `OutlineWait`，直接赋值的选项仍是 `OutlineChoice`。组件应同时支持公共 `branchInfo`、`variableEffects`，而非只在决策/赋值组件中处理它们。

## 5. 九种节点的专属数据

### 5.1 `OutlineStory`：剧情段落或关键事件

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `eventKind` | `sceneEntry / conversationStart / playerInput / summary` | 段落入口、启动会话、玩家输入或压缩摘要。 |
| `sceneTitle` | `string` | 原段落标题。 |
| `excerpt` | `string` | 归纳来源文字的摘录，可能为空。 |
| `collapsedNodeCount` | `number` | 归属到该节点的隐藏源节点数量，不是后续路径长度或阅读耗时。 |
| `activation` | 可选对象 | 启动会话信息，含 `channelId`、`target` 和可选 `unresolvedReason`。 |
| `inputVariable` | 可选 `string` | 玩家输入写入的变量名；不含当前输入值。 |
| `afterWait` | 可选 `OutlineAfterWait` | 等待后的实际剧情、回应与条件来源，完整结构见下节；不改变节点类型或契约版本。 |

`activation.target` 是详细图跳转目标或 `null`。有目标时，可在详情中提供“查看启动入口”；大纲画布上的启动连接仍以 `activation` 类别的 edge 为准。为 `null` 时展示未解析说明，不按频道或名字搜索并补造连接。

### 5.1.1 `afterWait`：等待后剧情来源

新保留的等待后 Story 使用 `eventKind: "summary"`，锚定真实对话或回应节点；已有可复用的 Story 直接增加此字段，保持原 ID、`eventKind` 和标题，例如场景入口仍为 `sceneEntry`。缺失 `afterWait` 不表示该节点没有剧情或不是等待的后继。

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `waitNodeIds` | `string[]` | 非空、去重的 `OutlineWait` 或 `OutlineTimedWait` 大纲 ID，均在同一 graph；记录关联等待，不保证直接相连，也不表示多个等待条件相与。 |
| `mode` | `linear / mergedMinor / branch / forcedMerged` | 此故事区域的组织方式，详见下表；不是运行状态或可选性判断。 |
| `branchIds` | `string[]` | 关联的保留分支 ID，去重，可为空；真实多入口、后继和汇合仍读取 edges。 |
| `entries` | 条目数组 | 完整的原文/条件来源记录，不应从短标题反推，也不是保证按执行顺序排列的轨迹。 |

| `mode` | 含义与展示 |
| --- | --- |
| `linear` | 等待后单段剧情，使用普通 Story 展示。 |
| `mergedMinor` | 普通 choice、condition 或 mixed 互动合并；详情分别列出回应与条件，不当作单一选项或同一条件。 |
| `branch` | 重大分支路径上的 Story；保留各 Choice/Condition 及各自的剧情，不制造共同合并卡。 |
| `forcedMerged` | 人工 `branch=collapse` 强制折叠所涉及的等待后区域；仍保存关键事件与实际去向，不能推断各路径等价。 |

每个 `entries[]` 条目的完整字段为：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `sourceRef` | `OutlineSourceRef` | 真实 `{ flowchartId, nodeId, nodeType }` 来源，属于本 Story 的 `sourceRefs`；可用前两个字段打开详细节点。 |
| `kind` | `story / playerChoice / defaultChoice / condition` | 原始对话、玩家回应、默认回应或条件条目；不对应额外的大纲节点。 |
| `text` | `string` | 完整来源原文；纯条件条目保存原始条件文本，不用截短标题代替。 |
| `conditions` | `(OutlineConditionExpression & { source: OutlineSourceRef })[]` | 与条目相关的原始条件及来源记录；可为空，可能收录来自不同路径的条件。 |
| `timeoutTime` | 可选 `NodeData_SpecifiedTime` | 默认回应的原始时间配置，含数字 `seconds / minutes / hours / days`；其他条目可缺失，不启动页面倒计时。 |

每个 `conditions[]` 项含 `raw: string`、`parsed: Artisy_VariableOp_Compare | null`、`referencedVariables: string[]` 和 `source: OutlineSourceRef`；前三项的比较字段见第 8.1 节，`source` 定位条件的真实详细节点，可能来自区域入口。它们是 **provenance（来源记录），不是 AND 条件或消费端可执行的公式**。合并节点不能用某一个 `entryCondition` 替代不同条目的全部条件。

自动 `label` 最多 32 个 Unicode 字符；回应标题最多列 3 项，其余显示“另N项”。布尔条件短标题保留 `=true / =false`，不等比较保留 `≠true / ≠false`，以便区分分支。`summary` 汇总说明，`excerpt` 只是代表性摘录，人工配置可覆写标题/摘要；详情应保留 `entries[].text` 全文及每项条件来源，不按标题裁剪原始数据。复用场景 Story 时可继续显示原场景标题。

### 5.2 `OutlineDecision`：重大决策入口

- `promptText: string`：决策提示原文或标题。
- `branchInfo`：必填，结构见公共字段。

决策来源可能是原始 `Message`、`DefaultNode` 等，而不一定是专门的选项 block。分支类别描述结构，不要求后继一定是选项或条件节点。点击默认回到原始分支源。

### 5.3 `OutlineChoice`：重要玩家选项或默认选项

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `choiceKind` | `player / default` | 玩家选项或脚本默认选项。 |
| `choiceText` | `string` | 选项文字。 |
| `branchId` | `string \| null` | 代表性的所属分支。 |
| `branchSourceNodeId` | `string \| null` | 代表性分支源的大纲节点 ID。 |
| `availabilityCondition` | 条件对象或 `null` | 原始可用条件；不代表消费时已满足。 |
| `timeoutTime` | 可选对象 | 默认选项的时间配置：数字 `seconds / minutes / hours / days`。 |

`timeoutTime` 是静态配置，不应自动作为页面倒计时，也不能推断默认选项在当前会话必然发生。`branchId / branchSourceNodeId` 可为空或只代表一个上下文，多前驱的真实关系必须读取 edges。

### 5.4 `OutlineCondition`：影响重大走向的条件

- `condition`：必填条件对象，含原始表达式、可识别比较和引用变量。
- `branchId`、`branchSourceNodeId`：与选项节点相同，均可为 `null`。

其 `next` 表示**此表达式成立后**进入的保留路径。否定通常由另一个条件节点表达；不自动补出“false”端口，也不保存虚构的判断结果。

### 5.5 `OutlineWait`：阻塞式等待

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `compareCondition` | 等待比较对象 | `{ varName, compareValue, condition }`，见第 8 节。 |
| `initialValue` | `unknown` | 输入变量配置的初始值；未取得值时当前实现写 `null`。 |
| `initialSatisfied` | `boolean \| null` | `true` 初始比较满足；`false` 初始比较不满足；`null` 无法静态判断。 |
| `unlockSources` | 候选来源数组 | 每项包含 `outlineNodeId`、`sourceKind`、`certainty`，以及可选 `assignment`。 |

`sourceKind` 为 `storyAssignment / external / initialState`；`certainty` 为 `potential / initial`。`initial` 仅表示配置中的初始条件满足，`potential` 表示静态候选，二者都不是实时游戏状态。

建议详情分别展示“本故事到达等待点”和“可能的解锁来源”，避免把侧面解锁边画成故事前驱。即使初始满足，也保留等待节点；没有自动生成的“尚未满足”故事出口。

### 5.6 `OutlineStateChange`：独立关键赋值

- `variableEffects`：必填赋值数组，结构见公共字段。
- `affectedWaitIds: string[]`：有匹配候选解锁关系的等待节点 ID。
- `affectedConditionIds: string[]`：引用相关变量的保留节点 ID；**不只包含 `OutlineCondition`**，也可能是带条件的故事、选项等节点。

`affectedConditionIds` 表达静态变量关联，不是故事顺序，不表示赋值使这些条件必然成立，也不意味着已经存在连接边。展示影响列表可以查节点索引，但不能据此自动补出 `next` 或解锁边。

### 5.7 `OutlineExternalUnlock`：外部解锁或初始满足

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `sourceKind` | `external / initialState` | 未识别的外部来源，或变量初始配置已满足。 |
| `compareCondition` | 等待比较对象 | 对应等待的比较条件。 |
| `waitNodeId` | `string` | 对应等待点的大纲节点 ID。 |
| `sourceDescription` | 可选 `string` | 人工配置提供的来源说明；缺失时不能从变量名推断具体操作。 |

这是合成的说明节点，**没有普通 `prev / next`**，只通过 `unlock-out` 连接等待的 `unlock-in`。它仍有有效 `actualJumpInfo`，但点击到的是对应的真实等待点，不声称详细图中存在“外部事件”本体；其 `sourceRefs` 也锚定等待点。

没有匹配故事内赋值来源时生成 `external`；初始条件满足时生成 `initialState`。如果同时有故事内候选来源，也可能一起保留，不能将外部节点的存在解释为互斥解锁分支。

### 5.8 `OutlineTimedWait`：长时间等待

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `waitTime` | 时间对象 | 原始 `WaitTime` 的 `seconds / minutes / hours / days` 四个数字字段。 |
| `totalSeconds` | `number` | `seconds + minutes × 60 + hours × 3600 + days × 86400`，必须 ≥120。 |

默认标题如“等待：2 分钟”，详情展示完整时长。仅识别显式 `WaitTime`，不包含消息发送延时或选项超时。此节点不是实时倒计时，不提供 `compareCondition / initialSatisfied / unlockSources`，不生成条件解锁边或外部来源节点；正常故事流使用 `prev / next`，实际端口仍以 `handles` 为准。

等待结束后的真实剧情沿用 `afterWait` 规则；连续等待、关键赋值和重大分支不能被故事合并吞掉，无剧情不插占位 Story。既有针对条件等待的顺序边裁剪规则不扩展到此类型。

### 5.9 `OutlineEnding`：独立终止或结局

- `endingKind: waitForever / restartGame / terminal`：原始永久等待、重启或结构上的终止点；`terminal` 不保证是作者命名的剧情结局。
- `endingText: string`：终止说明或摘要。
- `originalNodeType`：原始详细节点类型。
- `declaredNextTargets`：原始明确声明的详细后继目标数组，不是大纲节点 ID 数组。

通常没有 `next`。原始 `WaitForever`、`RestartGame` 如果确有出边，生成器保留 `declaredContinuation` 连接并标记执行性未判定。不得因 `restartGame` 名称自行连回开头；也不得为了视觉上“结束”而丢弃原有声明后继。

## 6. 端口与 prev / next 语义

### 6.1 端口声明

每个 `handles[]` 项含 `id`、`type`、`position` 和 `offsetPercent: number`。端口 ID 是连接契约，不是相邻节点 ID。

| Handle ID | 类型 | 位置 | 允许的职责 |
| --- | --- | --- | --- |
| `prev` | `target` | `top` | 故事结构或声明后继的入边。 |
| `next` | `source` | `bottom` | 故事结构或声明后继的出边。 |
| `activate-out` | `source` | `right` | `OutlineStory` 的 `conversationStart` 启动会话。 |
| `activate-in` | `target` | `left` | 实际被启动的会话入口核心节点。 |
| `unlock-out` | `source` | `right` | 带关键赋值的核心节点，或外部/初始状态解锁节点。 |
| `unlock-in` | `target` | `left` | 仅 `OutlineWait`，接收候选解锁。 |

只渲染节点已声明的 handles，不按节点类型擅自补齐侧面端口。侧面端口按 `top: offsetPercent + "%"` 定位，顶部/底部端口按 `left: offsetPercent + "%"` 定位；同侧多个端口已分配不同百分比。

`prev`、`next` 可以分别连接多个节点，**不是单向链表指针**。端口存在也不代表一定有边：普通核心节点可以预留未使用的 `prev / next`。边必须引用已声明且方向正确的端口。

### 6.2 各节点 prev / next 连接什么

除 `OutlineExternalUnlock` 外的七种类型称为故事核心节点。相互连接必须来自真实控制流的保留或收缩路径，不能按固定类型顺序补空壳节点。

| 节点类型 | `prev` 的来源 | `next` 的目标 |
| --- | --- | --- |
| `OutlineStory` | 推进到本段的上一核心节点。 | 段落后的下一核心节点；兼任分支源时可直接连重要选项、条件或路径首个核心节点。 |
| `OutlineDecision` | 触发决策的上一核心节点。 | 本次选项/条件，或无显式选项/条件时各路径的首个核心节点。 |
| `OutlineChoice` | 所属决策，或兼任分支源的故事、等待等核心节点。 | 选项路径上的首个保留节点；有等待后分支剧情时先接各自 Story，可有循环路径。 |
| `OutlineCondition` | 条件分支入口或兼任分支源的其他核心节点。 | 表达式成立后路径上的首个保留节点；有等待后分支剧情时先接各自 Story。 |
| `OutlineWait` | 本条故事线到达等待前的核心节点，**不是跨图赋值来源**。 | 等待满足后的真实 Story、分支入口或其他核心事件；原图直接连续等待可接 Wait。 |
| `OutlineTimedWait` | 本条故事线到达时间等待前的核心节点。 | 时长结束后的真实 Story、分支入口或其他核心事件；可直接接另一个等待，无剧情时不补空卡。 |
| `OutlineStateChange` | 本故事执行赋值前的核心节点。 | 本故事赋值后的保留节点；普通顺序边不连接直接等待或入口即等待的空故事段，被解锁的等待通过侧面端口另连。 |
| `OutlineExternalUnlock` | 无。 | 无；仅提供 `unlock-out`。 |
| `OutlineEnding` | 走向终止点的上一核心节点。 | 通常无；有脚本明确后继时，仅按声明连接。 |

**edges 是连接的唯一事实来源**，不另外维护可失同步的 `prevNodeIds / nextNodeIds`。如需前驱/后继列表，应用应按 edge 的关系类别和端口现算或建立派生索引。

### 6.3 等待后剧情连接与真实示例

普通 choice、condition、mixed 互动可折叠进等待后的 Story；重大分支保留决策入口及 `Choice / Condition → 各自 Story`。分支前已有共同对话时先 `Story → Decision`，之后按实际分支推进。没有实际剧情就不造卡；仅原图直接连续的 wait 不在两者之间插 Story。已有 Story 复用，真实 shared join 只保留一次并接实际入边，不能按来源复制或制造新的汇合。

以下使用 `实际文件ID:原始节点ID` 简写，完整大纲节点 ID 均以 `outline:` 开头。箭头是输出 edges 中的 `next → prev`，不是消费端需要补出的连接：

| 真实路径 | 展示与核对 |
| --- | --- |
| `32:36_23 Wait → 32:36_24 Story → 32:36_57 StateChange` | 普通回应合并为 Story，`afterWait.mode=mergedMinor`，完整内容在条目中。 |
| `20:20_27 Wait → 20:20_21 Story → 20:20_25 StateChange` | 等待后的警员对话先展示，再进入关键赋值。 |
| `17:17_43 Wait → 17:17_3 Wait → 17:17_44 Wait → 17:17_53 Story → 17:17_50 StateChange` | 三个直接连续等待保持相连；最后才出现分配任务的 Story。 |
| `32:36_62 Choice → 32:36_65 Story → 32:37_1 Story` | 实验室选项保留各自分支剧情，`afterWait.mode=branch`。 |
| `32:36_63 Choice → 32:36_66 Story → 32:38_1 Story` | 仓库路径独立展示，不合成共同故事。 |
| `32:36_64 Choice → 32:36_67 Story → 32:39_1 Story` | 引擎舱路径独立展示。 |
| `42:42_3 Choice → 42:43_1 Story` | 复用原 `sceneEntry` 并附加 `afterWait`，点击仍打开详细图 `42` 的 `43_1`。 |

## 7. 边结构与关系类别

### 等待边界的省略与审计

生成器统一省略两类 `sequence` 的 `next → prev`：独立 `OutlineStateChange → OutlineWait`，以及 `StateChange → Story → Wait` 中进入空故事段的第一条边。第二类必须经原图验证：等待是该段入口的第一个有效 block，之前仅有无文字、无脚本、无条件或变量操作的纯 DefaultNode 和 JumpFrom 来源标记。压缩前有真实对话、时间等待或其他有效 block、多入口含有效路径、循环或不能确认时不适用。

例如输出保留 `outline:14:14_1 → outline:14:14_79`，但不再绘制 `outline:2:11_137 → outline:14:14_1`；`outline:20:20_25 → outline:20:20_28` 也不再绘制，其独立候选解锁关系继续存在。重大分支、会话启动、解锁与声明后继不受裁剪影响，即使特殊边与被裁剪边端点相同。

可选 `metadata.suppressedSequenceEdges[]` 每项包含：

| 字段 | 含义 |
| --- | --- |
| `edge` | 被省略的完整原大纲边，含 ID、端点、端口、条件与详细边来源；不是可渲染边。 |
| `reason` | `stateChangeToWait` 表示赋值直接接等待；`stateChangeToEntryWait` 表示赋值进入入口即等待的故事段。 |
| `waitNodeId` | 触发规则的等待点大纲 ID，属于端点所在 graph。 |
| `entryPrefixSourceRefs` | 第二类的详细图入口前缀来源，可能含 `FOF_JumpFrom`；第一类为空，不计入保留/压缩来源统计。 |
| `message` | 易读的省略原因，可在详情或审计面板展示。 |

缺失该字段时按没有审计信息处理。应用只能用 `data.edges` 建立邻接关系，不得用裁剪记录、`affectedWaitIds`、`afterWait` 或节点标题自动补边。**大纲没有 next 边，不代表详细脚本没有对应控制流**；裁剪是展示规则，不是游戏执行结论。预布局和边计数均基于裁剪后的边，同一 graph 中视觉断开属于正常结果。

### 7.1 外层与 `data`

外层含 `id`、`source`、`target`、`sourceHandle`、`targetHandle`、可选 `label` 和 `style`。当前生成器对 `data.kind` 为 `sequence / branch` 的边输出 `type: "default"`，对 `activation / unlock / declaredContinuation` 输出 `type: "smoothstep"`；所有边均输出 `markerEnd: "arrowclosed"`、`animated: false`。消费方可做视觉适配，但不能改变业务关系含义。

| `data` 字段 | 类型 | 解释 |
| --- | --- | --- |
| `kind` | 五种关系之一 | 下表所列语义，判断关系应读此字段而非颜色。 |
| `branchId` | 可选 `string` | 当前边关联的分支。 |
| `conditions` | 带 `source` 的条件对象数组 | 压缩路径上的原始条件及其详细节点来源；不是组合后的逻辑公式。 |
| `sourceEdges` | 详细图原始边来源数组 | 原始连接的来源追溯。合成启动/解锁关系可为空。 |
| `collapsedSourceRefs` | 来源节点数组 | 此连接所压缩的隐藏节点，不是可直接执行的有序路径。 |
| `compareCondition` | 可选等待比较对象 | 解锁边关联的等待条件。 |
| `assignment` | 可选赋值对象 | 故事内解锁候选的原始赋值。 |
| `certainty` | 可选 `potential / initial` | 解锁来源的静态判定类别。 |
| `executionStatus` | 可选 `"unverified"` | 声明后继的执行性未判定。 |

### 7.2 五种关系

| `data.kind` | 端口连接 | 业务含义 | 当前样式 |
| --- | --- | --- | --- |
| `sequence` | `next → prev` | 普通故事结构推进，可能跨过隐藏节点。 | 灰蓝实线 `#64748b`。 |
| `branch` | `next → prev` | 重大分支路径，仍属于故事结构。 | 灰蓝实线 `#64748b`，结合标签/分支信息展示。 |
| `activation` | `activate-out → activate-in` | 启动另一会话，不替代启动源的普通 `next`。 | 蓝色 `#3b82f6`，虚线 `6 4`。 |
| `unlock` | `unlock-out → unlock-in` | 某来源静态上可能解锁等待，或初始条件满足；不是剧情推进。 | 橙色 `#d97706`，虚线 `6 4`。 |
| `declaredContinuation` | `next → prev` | 终止节点的脚本声明后继，执行性未判定。 | 灰色 `#9ca3af`，虚线 `6 4`。 |

同一对 `source / target` 可以同时有顺序、解锁等多种关系；**只按端点去重会丢失语义**。用 `edge.id` 标识边，不解析它构建新连接。如果改成单独的自定义边组件，仍要保留关系类别、端口、标签及来源数据。

查询“普通故事后继”时只取 `sequence / branch`；声明后继如需展示，应独立返回并提示“脚本声明后继，执行性未判定”。会话启动和解锁永远不能当作普通 next 混入。

下面是应用内派生查询示例，不是另一个持久化数据字段：

```ts
function getStorySuccessors(graph: StoryOutlineGraph, nodeId: string): string[] {
  const targets = graph.data.edges
    .filter(edge => edge.source === nodeId
      && (edge.data.kind === "sequence" || edge.data.kind === "branch"))
    .map(edge => edge.target);
  return [...new Set(targets)];
}
```

`StoryOutlineGraph` 类型来自 `src/types/script14.ts`。此例只对返回的目标 ID 列表去重，**不修改原始 edges**。

## 8. 条件与依赖的静态边界

### 8.1 条件表达式 `OutlineConditionExpression`

```json
{
  "raw": "Variable[\"Aliya.C3_3safe\"] == true",
  "parsed": {
    "variableName": "Aliya.C3_3safe",
    "compareOp": "eq",
    "valueAgainst": true
  },
  "referencedVariables": ["Aliya.C3_3safe"]
}
```

- `raw` 是原始表达式，按文本显示；**不能在消费端直接执行或 `eval`**。
- `parsed` 是可识别的单项比较，不能解析时为 `null`，不等于条件恒真或恒假。
- `compareOp` 为 `eq / ne / gt / lt / ge / le`，分别对应等于、不等于、大于、小于、大于等于、小于等于。
- `valueAgainst` 为布尔、字符串、数字，或 `{ variableName: string }` 变量引用；最后一种不是字面值。
- `referencedVariables` 是用于追溯的变量名集合，不代表变量当前已有值。

### 8.2 等待比较 `OutlineWaitCondition`

等待采用另一套原始结构，字段名与 `parsed` 不同，不要直接混用：

```json
{ "varName": "DocVariables.Windy", "compareValue": true, "condition": "Equal" }
```

`condition` 枚举为 `Equal / NotEqual / Greater / Less / GreaterOrEqual / LessOrEqual`。`compareValue` 和 `initialValue` 类型为 `unknown`，详情展示应安全序列化；不要把字符串 `"true"` 当作布尔 `true`，也不要让前端隐式类型转换重写生成器的 `initialSatisfied`。

### 8.3 不可作出的运行时结论

- 故事内解锁边仅在赋值与等待条件静态比较为满足时生成，但赋值未必执行，也可能后来被覆盖；`potential` 不是“即将解锁”。
- 多个候选解锁来源不构成隐含的“全部完成”AND，也不保证“至少一个发生”OR。
- `initialSatisfied: false` 只描述初始配置，不表示永远不可解锁；`null` 是未知，不得显示成不满足。
- 边的 `conditions` 和 `afterWait.entries[].conditions` 都是 provenance，可能汇总不同折叠路径的条件，不能全部相与，也不能自行合成准确的 AND/OR 可达公式。
- `variableEffects`、输入变量与条件均不能用于在页面上模拟完整游戏状态或自动判定哪些结局已经可达。
- 外部来源缺失具体说明时，只显示未知或外部；例如 `DocVariables.Windy` 不能单凭名字命名为某个阅读、邮件或文档操作。

## 9. 渲染与导航职责

### 9.1 组件注册和展示

注册键必须与 `node.type` 完全一致：`OutlineStory`、`OutlineDecision`、`OutlineChoice`、`OutlineCondition`、`OutlineWait`、`OutlineTimedWait`、`OutlineStateChange`、`OutlineExternalUnlock`、`OutlineEnding`。

各组件至少应显示 `label`、类型提示和正确端口。建议用详情面板展示 `summary`、条件、初始满足状态、变量效果、分支原因、相关跳转与原始来源。等待的 `true / false / null` 分别显示“初始满足 / 初始不满足 / 无法静态判断”，不要使用“已解锁 / 未解锁”这种实时措辞。

Story 如有 `afterWait`，详情展示关联等待、模式和完整条目，按 `kind` 区分对话、回应与条件，并提供条目及条件来源的详细图跳转。关联等待通过大纲索引导航；不要据此创建普通 next、汇合边或运行时条件判断。

将契约里的 `position` 字符串映射到消费端使用的端口位置表示，并按 `offsetPercent` 布置。保留卡片占位尺寸，避免长文本挤动端口或覆盖相邻节点；原文、标题和人工摘要均按普通文本渲染，不注入未转义 HTML。

### 9.2 点击打开详细图

以下是导航职责示意，函数由宿主应用实现，不是本仓库提供的 VueFlow API：

```ts
async function navigateToDetailedNode(node: OutlineNode): Promise<void> {
  const target = node.data.actualJumpInfo;
  await openDetailedFlowchart(target.flowchartId);
  await waitForDetailedGraphReady(target.flowchartId);
  focusDetailedNode(target.nodeId);
}
```

宿主需自行处理详细图资源定位、加载失败、节点选择/高亮与视口居中。等待目标画布就绪后再聚焦；快速连续点击时，取消或忽略旧请求，避免后完成的旧加载覆盖新目标。

当前详细图资源位于 `data/flowcharts/vueflow`，消费应用可按自己的部署方式建立 ID 到资源的映射，不应把本地仓库路径当作固定线上地址。详细图应与大纲来自同一批输入，否则即使生成时校验通过，部署时仍可能找不到目标。

`relatedJumpTargets` 用于次级详细图导航。查看 `waitNodeId` 等大纲内部目标时，应查大纲索引并切换 graph，不要调用详细图加载函数。对外部/初始状态节点，详情中的跳转文案宜为“查看对应等待点”。

## 10. 诊断、筛选与容错

`diagnostics[]` 每项含 `level: "warning"`、`code: string`、`message: string` 和可选详细目标 `source`。`source` 可能附带额外来源字段；消费者只依赖约定字段。常见代码如下：

| `code` | 含义 | 消费端处理 |
| --- | --- | --- |
| `unresolvedActivation` | 启动目标缺失或无法定位。 | 显示说明，保留节点自身跳转，不补造启动边。 |
| `unresolvedSequence` | 故事目标缺失或存在歧义。 | 提示结构可能不完整，不根据名称或 ID 猜测目标。 |
| `unverifiedComparison` | 赋值与等待比较无法静态确认。 | 显示未确认，不当成肯定可解锁或肯定不可解锁。 |
| `forcedMajorBranchCollapse` | 自动识别的重大分支被人工 `branch=collapse` 强制折叠展示。 | 显示 warning，说明仍保留关键事件、条件来源和路径去向，不能当作普通等价互动。 |

`forcedMajorBranchCollapse` 属于正式诊断，会保存到 bundle，生成器即使使用 `--no-debug` 也打印易读 warning。人工 collapse 只允许折叠展示，不能据此隐藏仍保留的关键事件；消费端的 debug 开关也不应屏蔽这类诊断。

当前真实数据中 `83:83_50` 的启动目标 `群聊:群聊_1` 无法解析，记录 `unresolvedActivation`，保留到 `83:83_50` 自身的有效详细跳转，不生成虚构启动连接。未知诊断代码仍应显示 `message`，不要因不认识代码而阻止整个图展示。

若消费应用自行增加筛选：

- 隐藏节点后同时移除端点不在可见集合内的边，避免悬空引用；不要顺手补出新的故事连接。
- 频道过滤仅是展示视角，可能隐藏真实跨频道依赖；提示过滤状态，必要时保留相关等待/解锁上下文。
- 筛选后的计数另算，原始 `metadata.counts` 仍是完整生成结果。`bounds` 也仍是原布局范围。
- 来源判断读取 `sourceRefs`，而非只看代表节点的 `channelId` 或默认跳转；压缩来源可能跨段落、频道或详细图。
- 遍历关系时维护 visited 集合，不能假定这是树或 DAG，也不能枚举全部路径。

加载失败、未知版本或未知节点类型应给出明确兼容性提示，而不是把语义节点静默渲染为空白。应用如提供 debug 开关，日志使用易读文本，默认可关闭，不要求用户阅读整个原始 JSON。

## 11. 接入验收清单

- 支持九类节点及它们的公共兼职职责，能展示 `null`、空数组和缺失可选字段。
- 兼容可选 `afterWait`；等待、分支 ID 使用大纲索引，条目和条件来源使用详细图目标，完整原文不随短标题截断。
- 核对普通互动合并、重大分支各自 Story、共同 Story 先于 Decision、直接连续 wait、无剧情不造卡、已有 Story 复用和真实 shared join 不重复。
- 每个 edge 的端点存在，source/target handle 已声明且方向正确；保留同端点的多条不同关系边。
- 兼容可选裁剪审计字段，仅渲染 `data.edges`；断开的故事段不自动补连、不自动当结局，统计不包含被裁剪边。
- 外部节点无普通 `prev / next`，启动和解锁不混入故事顺序；结局的声明后继没有被丢弃或改成必然推进。
- 点击任何节点都使用实际 `{ flowchartId, nodeId }`；合并后 ID 前缀不匹配、外部节点锚点、未解析启动均能正确处理。
- 多候选解锁、初始未知、未解析条件和环不会被解释为真实游玩状态；原始条件不被执行。
- 条目及边的 `conditions` 都按来源展示，不解释为 AND；人工 collapse 的正式 warning 在关闭调试时仍可见，关键事件仍保留。
- 图切换、视口适配、筛选后边端点、异步跳转失败提示及详细图资源版本一致性均经过检查。

统计应在最终生成后读取同一份 bundle 的 `metadata.counts` 核对；等待后 Story 的新增或复用会改变节点、边及保留/压缩数量，不能沿用旧样本或硬编码新数量。确认各 graph 的节点/边计数汇总与顶层一致，`retainedSourceNode + collapsedSourceNode === sourceNode`，且所有真实 `WaitForCondition` 恰好保留一次。
