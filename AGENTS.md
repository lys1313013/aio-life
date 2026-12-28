# AIO Life 跨仓库规范

主仓库维护项目文档、编排配置和开发入口。Web、后端、移动端、Query 和浏览器插件各自使用独立 Git 仓库，主仓库不跟踪子仓库或其 commit 指针。

## 测试时机

- 用户明确要求测试或不测试时按其要求执行。纯文档改动只检查差异和引用。范围小、风险低且结果明确的改动，默认只审阅相关代码与差异，不主动跑测试、构建、全量静态检查、E2E 或浏览器验收。
- 改动范围较大、涉及复杂交互、核心业务逻辑或跨模块联动，或对实现结果没有把握时，必须在交付或提交前主动进行针对性测试，必要时实际验收。按影响范围和风险选择用例，覆盖受影响的关键流程和易出错的边界。仅靠代码审阅或单元测试无法确认的交互和布局，需在运行页面验证。
- 排查故障时先运行能回答当前问题的最小用例或检查，证据不足再扩大范围。修复后只复验受影响部分，不重复已通过且未受影响的检查。
- 常规自动化验证交给推送后的 GitHub Actions，不能用待运行的 CI 代替交付前应做的针对性测试。仅本地提交不会触发 CI，不为触发测试自行推送。按实际结果说明验证范围，未运行、未覆盖或未确认的项目不得报告通过。
- `aio-life-server` 推送成功后，立即按本次后端完整 SHA 跟踪[后端打包与发布](aio-life-server/AGENTS.md#推送后打包检查)至结束，与其余仓库推送并行。即使统一推送中途退出也要继续跟踪，报告运行链接和结果。失败时自动定位、修复并重新推送验证，直到成功或遇到明确阻塞。
- 各端的测试命令、验收场景和覆盖要求均遵循上述时机。按改动同步维护测试、契约和必要生成物，保留现有 Git hooks、统一推送检查、迁移与部署流程。

## 任务执行与交付

- 默认中文沟通，结论先行，简洁直接。代码、命令、变量名和路径保持英文。先明确目标和可验证的结果，发现错误假设、遗漏、副作用或更好的方案时直接说明。
- 修改前确认所属仓库，阅读其 `AGENTS.md` 及目标目录内适用的规范。遵守现行契约、架构和安全边界，在任务范围内自主选择实现。保留未提交工作，只改相关文件。
- 交付说明改动、实际验证结果、未验证项及剩余风险。发现失败先查原因，不降低检查标准。
- 提交、推送分别按用户授权执行。各仓库单独提交，涉及 `aio-life-server` 改动时先完成后端提交，再提交其他仓库。多仓库推送必须走[本地统一推送与联合检查](docs/API参数规范.md#本地统一推送与联合检查)，由统一入口先推后端，不得逐仓手推。参与仓库、前置条件、跳过 hooks 和失败恢复以该入口为准。
- [文档目录](docs/README.md)按主题索引。现行契约集中维护，需求草案与历史验收标注日期和适用范围，历史结果不能作为本次验证。
- 敏感配置通过环境变量注入，命名和默认值见后端配置。凭据、Token、证书和签名文件不得提交。
- AIO Life API Skill 只维护 `aio-life-server/src/main/resources/skills/aio-life-api/`，本地通过符号链接引用，禁止复制维护。仅收录通用调用规则与公开接口信息，排除凭据、私有部署地址、个人业务数据及本机配置。

## 仓库与规范入口

各端开发和验证命令在所属仓库执行。具体工具链、测试策略和平台预算见下表。

| 仓库 | 开发入口 | 重点 |
| --- | --- | --- |
| [Web](aio-life-front/README.md) | [Web 规范](aio-life-front/AGENTS.md) | Vue Vben Admin、Ant Design Vue、pnpm。请求客户端、类型边界、附件、路由权限与页面验收 |
| [后端](aio-life-server/README.md) | [Server 规范](aio-life-server/AGENTS.md) | Java 21、Spring Boot、Redis、Sa-Token、MinIO。分层、鉴权、数据访问和部署。不恢复已移除的 LLM 会话、消息和模型密钥业务 |
| [移动端](aio-life-mobile/README.md) | [Mobile 规范](aio-life-mobile/AGENTS.md) | uni-app x Vapor、`src/main.ts`、`.uvue` 和组合式 API。先对照 Web，再适配触底分页、请求竞争、间距和排版。不得放宽包体预算、删除检查或关闭 Vapor |
| [Query](aio-life-query/README.md) | [Query 规范](aio-life-query/AGENTS.md) | Java 21 独立只读服务、MyBatis、PostgreSQL 18+ |
| [浏览器插件](aio-life-chrome-plugin/README.md) | [插件规范](aio-life-chrome-plugin/AGENTS.md) | Manifest V3，不在统一推送脚本范围内 |

以下脚本在主仓库执行。拉取前确保各目标仓库位于 `main` 且工作区干净，不为拉取丢弃修改。Query 环境准备见[本地 Query 配置](README.md#本地-query-配置)。

```bash
./scripts/setup-repositories.sh   # 克隆缺失的 Web、后端、移动端和 Query 仓库
./scripts/pull-latest-main.sh     # 快进拉取 Web、后端和移动端的 origin/main
./start.sh                        # 启动后端、Web、移动端 H5 和 Query
```

## 数据结构与迁移

- 系统尚未正式上线，只维护当前数据结构和接口契约，不保留旧数据格式、旧客户端、旧参数或旧缓存的兼容分支。
- 结构变更必须提供已有库可执行的增量，同步实体和两端调用方。日常新增高于现有最新版本的 Flyway `V` 迁移，已执行脚本保持不变。完整 `B` 基线由用户择时生成，保留已有库升级所需增量。历史 SQL 清理仅限当时已整理的脚本。
- 关系型业务仅支持 PostgreSQL 18+，禁止数据库外键，关联完整性由应用层维护。后端生产代码中的 PostgreSQL 业务读写统一走 MyBatis-Plus / MyBatis Mapper，Controller、Service、Guard 不写 SQL。关系图谱中的 Neo4j 访问遵循后端图数据库实现。
- [隔离验证](aio-life-server/AGENTS.md#隔离验证)与[目标库迁移](aio-life-server/AGENTS.md#目标库迁移)分开执行。仅要求验证迁移脚本时，不得改动目标库。只有用户已授权数据库变更且已核实目标库时，才能执行实际迁移。
- [数据库表结构](aio-life-server/docs/数据库表结构.md)、[SQL 规范](aio-life-server/docs/SQL脚本规范.md)和[数据库初始化与验证](aio-life-server/docs/数据库初始化与验证.md)规定字段、中文注释、结构预检、独立迁移和已有库升级。

## 跨端 API 契约

- 所有更新遵循[业务更新字段语义](docs/API参数规范.md#业务更新字段语义)。局部更新省略保留，显式 `null` 清空可空字段，不可空则拒绝，`0`、`false` 正常写入，集合用 `[]` 清空。完整替换和专用动作要声明范围及必传项。后端按字段是否出现写入，Web 和移动端只提交本次操作涉及的字段。

- 业务后端 JSON 成功响应为 `{ code: 0, message: null, data: ... }`，须检查整数 `0`，HTTP 200 不足以判断成功。文件预览和下载（含导出文件）成功时按接口处理二进制流，错误响应按接口约定处理。[独立 Query](aio-life-query/README.md) 与 [MCP 工具](docs/需求/MCP接口需求方案.md)遵循各自协议。
- 对外 ID 从接口、路由、表单、组件 key 到比较和提交始终用 `string`，禁止转数字。未覆盖序列化器的 `Long/long` 输出字符串，`Integer/int` 输出数字。`PageResp.total` 经 `CountSerializer` 输出 `number | null`。
- 客户端按实际 JSON 声明类型，不能凭字段名猜测。字符串数值在读取边界解析，类型断言不转换值，数量不能用真假值判断。详见 [Web 数值规则](aio-life-front/AGENTS.md#long-响应与数值判断)。
- 业务接口按[分页与筛选契约](docs/API参数规范.md#分页与筛选)选参数。页码分页只用 `page/pageSize`，从第 1 页开始，公共每页上限 200，业务上限更小时从其规定。游标分页沿用接口的 `cursor`、`beforeId` 或 `lastDate` 等游标及 `pageSize`，不把游标转成页码。独立 Query 明细使用 `limit/offset`。
- 需要完整列表时逐页获取，不用超大页绕过限制。失败保留已有结果，重试失败页，不跳页。
- 页码分页有明确总数时按总数判断结束。总数未知时，默认非空页继续、空页停止，只有接口保证短页即末页时才能提前停止。游标分页按接口约定从响应字段或末条记录取得下一页游标，并按该接口的结束条件停止。
- 本地日期为 `yyyy-MM-dd`，本地日期时间为 `yyyy-MM-dd HH:mm:ss`。时迹 `startMinute/endMinute` 是当天零点起的闭区间分钟数。请求必填、可空、范围以服务端 DTO 的有效校验为准，路径 ID 显式必填。
- 只使用[规范参数名](docs/API参数规范.md)。请求 DTO、GET 查询参数或 Controller 返回 VO 变更时，按[契约生成与验证](docs/API参数规范.md#契约生成与验证)同步并检查 Web、移动端类型及字段白名单，禁止手改生成文件。

## Web 与移动端共同 UI 规范

新增、调整或评审页面和组件前，必须阅读并遵守 [UI 设计与交互规范](docs/UI设计与交互规范.md)。共同规则和验收清单只在该文档维护。平台特有的交互与实现分别见 [Web 页面实现](aio-life-front/AGENTS.md#页面实现)、[移动端交互](aio-life-mobile/AGENTS.md#移动端交互)和[移动端组件与主题](aio-life-mobile/AGENTS.md#复用组件与主题)。
