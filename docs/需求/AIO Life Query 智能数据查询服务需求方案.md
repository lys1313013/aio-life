# AIO Life Query 查询范围与调用方式

独立 Query 通过 Java 21、GraphQL Java 和 MyBatis 直接读取 PostgreSQL 18+。业务后端处理登录、权限和写入。Query 仅开放已发布的模型，不接受用户 SQL。运行方式和完整限制见 [Query README](../../aio-life-query/README.md)。

## 选择入口

| 场景 | 使用方式 |
| --- | --- |
| Web 查询工作台与模型总览 | [Web 接入](../../aio-life-front/docs/data-query.md)使用 REST，开发代理前缀为 `/query-api`。先读模型目录，再按需读取字段、关系和 Schema |
| 一次性目标自定义进度 | [业务后端](../目标自定义查询进度.md)携带当前凭据调用 Query 的 `POST /graphql`。一次性目标也可选择业务端统计视图 |
| 周期目标及统计视图 | [业务后端直接计算](../周期目标与统计视图.md)，使用业务接口和统计视图的筛选、日期及权限规则 |
| MCP 只读查询 | [Query MCP](../../aio-life-query/README.md#mcp)通过 `/mcp` 提供目录、详情、预检和执行。普通业务读写使用[业务 MCP](MCP接口需求方案.md)的 `/api/mcp` |

[统一网关](../../README.md#镜像编排)的 Web 入口只转发 `/query-api/api/v1/` 下的 Query 请求。GraphQL 和 MCP 使用各自可达的服务入口。REST 检查字符串 `rscode === '0'`，GraphQL 检查 `data` 和 `errors`，MCP 还需检查工具的 `isError`。

## 模型与数据边界

- [发布清单](../../aio-life-query/src/main/resources/datasets.json)定义时迹、运动、阅读、影视、影视榜单、视频、活动和月收入。仅能使用[声明的关系](../../aio-life-query/src/main/resources/relationships.json)与允许的字段、筛选和统计方式。新增数据源时同步维护 SQL、授权、示例和验证。
- 每次只查询一个根字段。要求日期范围时，使用 `_gte` 和 `_lt` 表示左闭右开区间，最长 366 天。影视榜单按榜单标识查询全部观看历史。明细按 `limit/offset` 分页，具体上限见[数据集规则](../../aio-life-query/README.md#当前数据集)。
- 业务后端核验 Bearer 登录凭据或 API Key、应用及数据集权限。Query 根据授权结果限制当前用户、有效记录和可读字段，使用专用列级只读账号访问数据库。Redis 管理频率和并发，审计按日写入独立目录。详见[权限链路](../../aio-life-query/README.md#权限链路)。
- 本地按[源码启动说明](../../README.md#本地-query-配置)准备数据库和 Redis。发布使用[统一编排](../../README.md#蓝绿发布与回退)或[独立部署](../../aio-life-query/docs/Docker与GitHubActions.md#部署)，同一环境选择一套编排。

## 历史选型

[单体看板评估](https://github.com/lys1313013/aio-life/blob/c15b53eff41fbce5729a3e068232016297ff39f5/docs/graphql-permission-design.md)和[2026-10-05 的 Hasura / Connector 方案](https://github.com/lys1313013/aio-life/blob/c15b53eff41fbce5729a3e068232016297ff39f5/docs/需求/AIO%20Life%20Query%20智能数据查询服务需求方案.md)均已被替代。2026-12-24 起的 [Query 实现](https://github.com/lys1313013/aio-life-query/commit/70cecc6b73d3b4d95a4385466de8fe4376701216)不再部署独立查询引擎、Connector 或认证 Webhook。
