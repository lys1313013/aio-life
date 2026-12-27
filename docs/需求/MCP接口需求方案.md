# MCP 接口范围与需求

工具目录盘点于 2026-12-21。业务后端 `/api/mcp` 提供读写工具；独立查询服务的 `/mcp` 仅提供只读查询，两者工具、协议响应与权限链路分别维护。连接和调试步骤见[后端接入说明](../../aio-life-server/docs/mcp/streamable-http.md)。

## 当前工具目录

后端通过 Skills over MCP 和资源 `skill://aio-life-api/SKILL.md` 提供调用指南。默认目录有 19 个专用业务工具、4 个通用工具和 1 个只读指南工具。部署后的目录及字段以实际 `tools/list` 为准；本文数量仅表示本次源码盘点，未调用运行环境。

| 工具 | 能力 | 主要参数／限制 |
| --- | --- | --- |
| `aio_life_skill` | 获取 AIO Life API Skill 原文 | 无参数，供只支持工具的客户端按需调用 |
| `api_search` | 查看模块或搜索操作摘要 | 空参数列模块，`keyword/module/page/pageSize` 分页搜索 |
| `api_describe` | 查看单个可用接口的契约和执行工具 | `operationId` 从搜索结果选择 |
| `api_query` | 执行允许的 GET | `operationId` 及契约要求的 `path/query` |
| `api_write` | 执行允许的 POST、PUT、DELETE | 按契约传 `operationId/path/query/body/file`，写入前核对目标与授权 |
| `time_record_queryByDateRange` | 读取日期范围时迹，含分类、描述（`description`）和精简运动明细 | `startDate`、`endDate`，日期字符串 |
| `time_record_save` | 新增一段时迹 | 可选 `categoryId/date/title/description/startMinute/endMinute`；显式起止须成对提供 |
| `time_record_update` | 修改当前用户已有时迹 | 必填字符串 `id`，另从 `categoryId/date/title/description/startMinute/endMinute` 中至少提供一个非 `null` 值 |
| `thought_save` | 新增闪念，可填写备注 | `content` 必填，`remark` 可选 |
| `time_tracker_category_list` | 当前用户可见时迹分类 | 无参数 |
| `task_project_list` | 分页查询项目和进度 | 可选 `page/pageSize`，从结果取得项目 ID |
| `task_list` | 分页查询独立任务和项目任务，含有序步骤 | 可选 `page/pageSize`，从结果取得任务 ID 和版本 |
| `task_save` | 创建待开始的任务 | 必填 `title`，可选 `projectId/priority/isStarred/plannedDate/dueDate`。不传项目 ID 创建独立任务 |
| `task_update` | 修改现有任务 | 必填字符串 `id` 和数字 `version`，另提供 `title/status/priority/isStarred` 中至少一项 |
| `dashboard_cards` | 按首页顺序读取已开启且可见的概览，含单卡提醒开关 `reminderEnabled` | 无参数 |
| `dashboard_pending_reminders` | 只读查询今日应提醒的未完成卡片标题，遵循[首页卡片提醒](../首页功能说明.md#首页卡片提醒) | 无参数，空数组时不提醒 |
| `read_record_query` | 分页阅读记录 | `title/status/page/pageSize` |
| `movie_query` | 分页观影记录 | `title/status/page/pageSize` |
| `goal_query` | 分页目标、进度及子目标统计 | `type/status/keyword/year/month/page/pageSize` |
| `goal_progress_update` | 修改手动、一次性目标的当前值或状态 | `goalId`，`currentValue/status` 至少一项 |
| `anniversary_query` | 纪念日／倒数日 | `type/withinDays` |
| `b_video_query` | 分页 B 站学习视频 | `title/status/page/pageSize` |
| `b_video_statistics` | B 站学习时长与状态统计 | 无参数 |
| `douban_wishlist_add` | 按豆瓣书籍／影视地址录入想读／想看 | 请求模型及重复条目行为以工具 Schema 为准 |

## 通用工具的执行范围

通用工具复用 springdoc 和 MVC 路由。模块计数、搜索分页和接口详情只包含当前角色可通过 `api_query` 或 `api_write` 执行的操作。普通用户看不到管理操作。凭据、密码库、个人数据导出、递归调用 MCP 等受限操作对所有角色隐藏，直接传入标识也无法查看详情或执行。

新增普通业务接口自动纳入目录，仍须核对鉴权、二级锁菜单映射、文件及敏感流程。执行器根据 `operationId` 选择固定目标，逐次校验 MCP 入口、目标菜单及关联业务锁，复用当前身份和原 Controller。API Key 不继承登录会话解锁。具体参数、示例、限制及覆盖清单见[渐进式调用 REST](../../aio-life-server/docs/mcp/streamable-http.md#渐进式调用-rest)。

## 参数与结果边界

- `time_record_update`、`goal_progress_update` 和 `task_update` 按工具 Schema 接收修改字段，省略保留，不支持 `null`。不要用空值填充未修改的属性。目标状态带来的进度与完成时间联动按工具说明处理。

- 用户身份来自 Bearer 登录态／API Key，不接受工具参数指定所属用户。服务端继续校验账号状态、业务归属和请求参数。普通业务 MCP 的现有工具锁按本服务规则处理，独立 Query 的 MCP 仅使用凭据和账号归属。
- 日期使用 `yyyy-MM-dd`。时迹分钟为闭区间，时长为 `endMinute - startMinute + 1`。
- `time_record_save` 可显式指定闭区间分钟 `startMinute/endMinute`（0–1439，结束不早于开始）。省略两者时，只允许今天，从最后一条结束分钟加一追加到当前分钟；不存在可追加时段时拒绝，不裁剪成重复记录。非今天的记录必须提供起止时间。阅读／观影关联及运动明细使用现有 REST 接口。
- `time_record_update` 从 `time_record_queryByDateRange` 获取记录 `id`，从 `time_tracker_category_list` 获取可用分类 `categoryId`。省略保留原字段，标题和描述可传空字符串清空。起止分钟可单独修改，服务端在合并后校验范围并重算时长。已有阅读／观影关联和运动明细保留。日期变更会同步移动本人已有运动明细，并按普通业务 MCP 的现有规则检查运动菜单锁。成功结果为 `true`。
- 任务标题限 100 个字符。任务可独立存在，也可从 `task_project_list` 选取项目 ID。计划日期和截止日期可分别填写。步骤仅在任务中展示，关注和优先级均作用于任务。
- `task_save` 与 `task_update` 返回任务及其版本。修改前从 `task_list` 或上次成功结果取得 `id` 和 `version`。只修改传入的非 `null` 字段，数字 `0` 会写入。版本冲突时重新查询并确认差异，不能直接覆盖。项目维护和步骤编辑使用业务 REST 接口。
- 阅读、观影、目标和视频查询的状态筛选使用 `not_started/in_progress/completed/on_hold`。响应展示中文业务标签，各模块文案可不同。
- 目标类型为 `GoalTypeEnum` 的 1–10。[进度更新工具](../../aio-life-server/src/main/java/top/aiolife/record/mcp/GoalMcpTools.java)仅接受手动的一次性目标，`status` 可传 `in_progress/completed/on_hold`，只能从未开始或进行中直接变更状态。[周期目标](../周期目标与统计视图.md)按日期记录，统计视图和 GraphQL 自动目标均不接受该工具覆盖。
- 纪念日查询 `type` 当前使用“纪念日／倒数日”；纪念日距离按下一次发生日期计算，倒数日按实际目标日期计算。
- 任务阶段 `status` 为 0 待开始、1 进行中、2 已完成。优先级 `priority` 为 0 普通、1 中、2 高。关注 `isStarred` 与步骤勾选 `isCompleted` 使用数字 0／1。新任务默认普通且未关注。

## 参数与结果契约

- ID 入参统一使用字符串，禁止经过 JavaScript Number 转换；必填、正整数 ID 格式、分页和数值范围会进入 inputSchema，工具执行时也进行 Bean Validation。
- 阅读、观影、目标和视频查询使用 `page/pageSize`，默认 1／10，最多 100。`task_list` 和 `task_project_list` 采用相同分页规则。
- `task_list` 和 `task_project_list` 返回 `items/total`；阅读、观影、目标和视频工具的分页结果仍为 `records/total`。应根据具体工具结果读取，不混用。
- `task_update` 至少提供一个非 null 的更新字段，`goal_progress_update` 至少提供 `currentValue/status` 中的一项；这些跨字段规则见工具说明，服务端也会校验。可选字段不能自动填成枚举第一项。
- MCP `tools/call` 返回 `content` 与 `isError`，业务值在文本内容中，不套用 HTTP `{ code, message, data }`。工具接入与业务 REST 共用 Bearer 用户身份。

## 普通业务 MCP 密码确认（待实现）

若某项普通业务 MCP 操作需要密码确认，工具向客户端返回待确认结果，引导用户到已登录的 AIO Life 页面输入密码。服务端将短时、一次性确认与当前账号、凭据及具体操作绑定，通过后才可执行。密码只提交到 AIO Life 的验证接口，工具参数及对话均不传密码。独立 Query MCP 沿用只读凭据和账号归属校验。

## 尚未单独注册的专用工具

- `time_record_recommend`：推荐时间段与分类。
- `time_record_delete`：删除时迹。
- `time_record_save` 的阅读／观影关联、运动明细增强（显式起止时间已经支持）。
- 独立里程碑工具：不能把里程碑当作目标的子任务。

这些名称未注册为专用工具。可用 `api_search` 搜索对应的 REST 操作，按实际详情选择查询或写入。原方案列为“待新增”的目标、纪念日和 B 站工具现已实现，以上表为准。

## 维护与验证

新增工具在 `@McpToolProvider` 类中定义 `@McpTool` 方法，复用 Service／业务规则；注册器当前支持零参或单 DTO 参数，参数说明使用 `@McpDescription`。不要照搬早期 Controller 加 `@McpOperation` 的草案。

实际调用按“发现目录 → 读取 inputSchema → 只读核对目标 → 明确写入 → 检查 isError 与业务内容”进行；工具返回字符串不能只凭 HTTP 200 判定成功。测试覆盖用户隔离、二级锁、长 ID、零值、分页及写入失败恢复。源码目录和测试结果、真实客户端、生产部署分别报告。
