# API 参数规范

本文适用于 `aio-life-server` 的 HTTP 业务接口及 Web、Mobile、浏览器插件调用。MCP 工具的分页为 `page/pageSize`、ID 入参为 string；结果包装与部分分页返回结构仍不同，见[接口范围](需求/MCP接口需求方案.md)。独立 `aio-life-query` 的 REST 响应仍使用 `rscode/result/data`，GraphQL 使用 `data/errors/extensions`，分页使用 `limit/offset`；以其 [README](../aio-life-query/README.md) 为准，不套用业务后端协议。

本规范适用于 Web、移动端与后端的业务接口。系统尚未正式上线，接口仅接受当前规范格式，两个客户端同步更新，不保留旧参数或旧响应兼容。

## ID 与基本类型

- 业务 ID 在 JSON、路由、查询参数、表单和组件 key 中始终使用字符串，不经 `Number`、`parseInt` 或一元 `+` 转换。数值主键使用十进制字符串；UUID 等非数值标识保留原格式。
- 附件对外标识统一为 `attachment.file_key`：带连字符的小写 UUIDv4。上传响应 `AttachmentVO.id`、业务字段 `fileId/avatarFileId/coverFileId/fileIds` 及预览下载参数都使用它；内部 bigint `attachment.id` 与 `import_job.result_attachment_id` 不对外暴露，不提供数字附件标识兼容入口。公开图片仍按内容哈希寻址，私有文件逐次校验归属和业务权限。
- 关系图谱的关系 ID 使用 Neo4j `elementId` 字符串，创建结果、人物详情及更新路径使用同一标识；调用方原样保存和传递，不解析其内部格式。旧的数字关系 ID 不再作为接口标识；这是已有关系的原生标识读取方式调整，不新增图数据库字段。
- 必须定位已有资源的路径 ID 为必填，不能构造 `/undefined` 或空路径。创建请求不携带系统生成的 ID、用户归属或审计字段。
- 第三方协议的数字字段、题目序号和业务数量不机械改成字符串。金额按接口声明使用十进制字符串或数字，不能把类型断言当作运行时转换。

## 图片加载

- 私有附件、共享作品封面和管理员存储预览统一由客户端内部图片加载入口读取。只向当前配置的 AIO Life API 下相应接口发送 `Authorization: Bearer` 请求头。服务端直接返回图片内容，Web 和移动 H5 的鉴权传输拒绝重定向。附件缺失（无 ID 或接口返回 `404`）时可读取已提供的共享封面，鉴权失败按原错误处理。
- 已发布的内部公共图片与第三方图片统一走公共图片入口，第三方地址使用 HTTPS，读取时不附加 AIO Life Bearer Token，浏览器不发送 Referrer。文件选择器、二维码和 Canvas 在本地生成的图片直接使用本地临时源。
- Web 公共入口使用 `PublicImage` / `getPublicImageUrl`，鉴权入口使用 `AuthImage` / `useAuthImageUrl`。移动端使用 `publicImageUrl` / `useImageSource`，需要直接取得临时文件时使用 `authFileUrl`。

## 分页与筛选

- 页码分页仅接受 `page/pageSize`，不接收 `current/size/get/perPage` 别名。`page >= 1`，`1 <= pageSize <= 200`。消息用户页上限 50，卡面及活动日志等已有更严格上限继续保留。
- 页码分页有明确总数时按总数判断结束。`total` 为 `null` 表示总数未知，不能当作 0。此时默认非空页继续、空页停止。只有接口保证短页（返回条数少于请求的 `pageSize`）即末页时，才按短页停止。
- 游标分页使用业务约定的游标参数和 `pageSize`，不能把游标伪装成页码。对象存储和微信读书最近阅读把返回的 `nextCursor` 作为下次的 `cursor`，为空时停止。运动汇总按 `hasMore` 判断是否继续，续页传返回的 `lastDate`。消息历史按下文的末条消息 ID 续页。
- GET 筛选字段与分页参数平铺在 URL 中；数组使用重复参数，不发送 GET 请求体或嵌套 `condition`。
- 完整列表通过逐页收集获得，不能使用负数、零或超大页大小取消分页。失败保留已加载内容和失败页的页码或游标，重试不能跳页。
- 分页查询必须具有稳定顺序，业务排序字段相同时追加唯一 ID；偏移使用不会溢出的计算，超末页返回空列表，不构造空 `IN` 查询。

收支明细复用 `GET /income/query` 和 `GET /expense/query`。响应中的 `total` 为匹配笔数，`totalAmount` 为匹配明细的金额合计，以保留两位小数的十进制字符串返回。收入按税前金额 `grossAmount` 汇总，支出按记账金额 `bookkeepingAmount` 汇总。两项汇总及 `items` 共用当前用户和筛选条件。金额排序传 `sort=AMOUNT_ASC` 或 `AMOUNT_DESC`，排序后再分页。超末页保留汇总，筛选无匹配时返回 `0` 和 `"0.00"`。

Web 消息中心通过 `GET /message/conversations` 读取会话摘要，再通过 `GET /message/conversations/{peer}/messages` 读取选中会话，系统会话的 `peer` 为 `system`。历史消息按 ID 降序返回数组。满页时取原始数组末条消息的 `id` 作为下一页的 `beforeId`，空页或短页停止。会话级已读和删除分别使用 `PUT /message/conversations/{peer}/read` 和 `DELETE /message/conversations/{peer}`。

任务看板通过 `GET /tasks` 与 `GET /tasks/projects` 分别逐页读取任务和项目，均使用 `page/pageSize`，上限 200，按创建时间、ID 倒序。每项任务直接包含有序 `steps` 和可空的 `projectId/projectName`。项目的 `totalCount/completedCount` 为本人全部有效任务的数量。两端在本地按阶段、项目、关键词、关注筛选并按需按计划日排序。系统首页 `GET /tasks/watched` 直接返回已关注且未完成的任务数组。

- `POST /tasks`、`POST /tasks/projects` 创建。任务的 `steps` 必填，无步骤传空数组。新步骤不传 ID。阶段 `status` 为 0 待开始、1 进行中、2 已完成，`priority` 为 0 普通、1 中、2 高，`isStarred/isCompleted` 为 0 或 1。
- `PUT /tasks/{id}`、`PUT /tasks/projects/{id}` 带 `version` 完整编辑，空值清除可选字段。任务移出项目清空 `projectId`，已有步骤保留字符串 ID，缺少的步骤逻辑删除。计划日与截止日独立可空。起止时刻必须在计划当天，允许只传开始时刻。清空排期时同时清空起止时刻。
- `PUT /tasks/{id}/state` 带 `version` 和至少一种目标状态，传 `status`、`isStarred` 或成对的 `stepId/isCompleted`。成功以返回的任务和新版本为准。版本过期须保留草稿，重新加载后再处理。
- `POST /tasks/{id}/delete`、`POST /tasks/projects/{id}/delete` 仅提交 `version`。删除任务同时逻辑删除步骤，删除项目解除其任务归属并递增受影响任务的版本，不删除任务。

独立 Query 校验 `dataset=catalog` 的凭据和账号后，从当前网关发布的 Schema 生成完整目录。升级时同批部署 Query 网关与业务后端，或先部署新版 Query 网关再部署新版业务后端。随后更新客户端。

## 日期与时间

- 日期：`2026-10-22`，格式 `yyyy-MM-dd`。
- 本地日期时间：`2026-10-22 10:30:00`，格式 `yyyy-MM-dd HH:mm:ss`。客户端不要对本地时间自动添加时区或转成 UTC。
- 待办日期时间严格使用空格格式，不接收 ISO 本地时间或带时区格式。
- 时迹的 `startMinute/endMinute` 是从当天零点起的分钟数，沿用闭区间语义，不适用日期时间字符串格式；`durationMinutes` 由服务端计算，不接受请求写入。

## 必填、可空与校验

- 创建 DTO 对实际业务必填字段执行非空、非空白校验；更新 DTO 保留局部修改语义，不因复用创建模型而要求重传全部字段。
- `undefined` 或字段缺失表示未提交，显式 `null` 仅在接口支持清空时使用，空数组表示明确提交空集合。前后端都不能将三者混为一谈。
- 层级父字段的根节点统一使用显式 `null`，不使用 `0`、`'0'` 等哨兵值；需要同时表达“根”和“继承”时，用独立布尔字段，不能复用父字段的 `null`。
- 可选数值仍需范围校验。例如运动数量允许不填，但传入值必须非负；关联 ID 必须有效，不能靠数据库异常代替参数检查。
- 关系图谱人物的学校名称按学段返回。小学 `primarySchool`、初中 `juniorHighSchool`、高中 `highSchool` 使用文字。本科 `undergraduateSchool`、硕士 `mastersSchool` 和博士 `doctoralSchool` 可通过对应的 `undergraduateSchoolId`、`mastersSchoolId` 和 `doctoralSchoolId` 关联现有高校目录，ID 使用字符串。有关联时以高校目录的正式名称为准。直接填写名称时，保存会关联在目录中唯一匹配的正式校名，其他名称按文字保存。更新时同时清空该学段的名称和 ID 即清除学校。
- 人物表单使用 `GET /relationships/universities/search?keyword=...` 搜索现有高校目录。人物详情点击已关联的学校时，通过 `GET /relationships/universities/{id}` 获取学校和当前用户的关联人物。同一个人在同校的多个学段汇总展示。已有学校通过 [Neo4j 增量迁移](../aio-life-server/neo4j/migrations/README.md) 按唯一正式名称建立关联。
- 人物新增和更新接受 `companies` 数组，人物详情按提交顺序返回该数组。同一公司可记录多段经历。每条经历的 `name` 和布尔值 `ongoing` 必填。`ongoing: true` 表示至今，`endDate` 须省略或传 `null`。`ongoing: false` 时，空的结束日期表示日期未填写。`startDate` 可独立省略或传 `null`。填写日期时使用 `yyyy-MM-dd`，结束日期不得早于开始日期。更新时省略 `companies` 保留原记录，传数组替换全部记录，传空数组清空。
- 校验必须在 HTTP 入参边界生效；嵌套对象和列表需要级联校验，公共分页也必须检查范围，不能只有未被触发的注解。
- 参数格式、类型、缺失或范围错误使用参数错误业务码和可读提示，客户端仍须检查业务码，不能仅判断 HTTP 状态。

### 局部更新与游标示例

- 人物关系更新和删除均通过 `/relationships/{id}` 定位单条关系，`id` 为详情中的关系 elementId。更新仅写入提交的非 null 字段，可用空字符串清空描述或标签。
- 设备更新省略 `fileId` 保留图片，传 `null` 解除关联。设备名称、购买价格与购买／结束日期的约束适用于独立创建、随支出新建及后续编辑。
- 闪念新增和编辑均支持多行备注 `remark`。新增时默认空字符串，编辑时省略该字段保留原备注，传 `""` 或 `null` 清空。列表和首页查询都返回 `remark`。
- 订阅计费周期 `billingCycle` 默认为 `month`。周（`week`）、两周（`two_weeks`）分别按 7、14 天计费，以每月 30 天折算。月（`month`）、两月（`two_months`）、季（`quarter`）、半年（`half_year`）、年（`year`）、两年（`two_years`）、三年（`three_years`）、五年（`five_years`）分别按 1、2、3、6、12、24、36、60 个月平摊，月均四舍五入到分。
- 更新订阅只需提交 `id` 与变更字段。仅修改备注保留现有日期和费用；修改价格或周期且未指定月均金额时，按更新后的价格及周期重新计算。
- 新增收入必须提交 `grossAmount/incomeDate/incomeTypeId`；新增支出必须提交 `bookkeepingAmount/expenseTime/expenseTypeId`。未记录的原始交易金额 `transactionAmount` 保持为空，更新时显式传 `null` 可清除。
- 每日运动汇总 `GET /exerciseRecord/dashboardSummary` 使用返回的 `lastDate` 作为下一页游标，`pageSize` 默认 7，范围 1–30。

## 菜单账号绑定条件

- 菜单管理通过 `meta.requiredBindingPlatform` 配置显示条件。省略该键表示不限制，有值时只能是 `github`、`leetcode`、`csdn`、`shanbay`、`duolingo`、`douban` 或 `weread` 中的一个。子菜单继承父级条件。
- `/menu/all`、`/menu/preferences`、`/quick-nav/candidates` 和 `/quick-nav/my` 按当前用户已保存的绑定和现有菜单权限筛选。GitHub 等用户名平台检查已保存的用户名，微信读书检查已保存的 API Key。解绑期间保留该菜单的个人隐藏偏好与快捷项配置。
- `/menu/visuals` 有缺少绑定而不可进入的路径时返回 `bindingRequiredPaths`，供两端处理直达链接。只有通过角色和端展示校验的路径才进入该列表。菜单锁和业务接口沿用各自校验。

## 契约生成与验证

新增支出 `POST /expense` 可选传入 `deviceId`（已有设备 ID 字符串）或 `newDevice`（`DeviceCreateReq`），两者互斥；均为空时只记账。支出、新设备和关联关系在同一事务保存，失败全部回滚；关联时校验设备归属。批量新增沿用同一字段语义。Web 与移动端新增表单先暂存选择，取消不写入，连续录入成功后清空设备选择；已有支出继续通过 `/expense/{expenseId}/device` 管理关联。

`scripts/generate-api-contracts.py` 从后端请求模型和 Controller 返回类型生成 Web、移动端字段白名单及 TypeScript 类型。请求侧：默认校验组中的 `@NotNull/@NotBlank/@NotEmpty` 对应必填、不可空字段；有默认值的字段可省略但不能显式置空。响应侧：按 `ApiResponse<T>` 生成 `T` 的接口，`PageResp<T>` 与 `List<T>` 只取元素类型；字段使用 `CountSerializer` 时生成数字类型。类上标注 `@JsonInclude(NON_NULL)` 时字段可省略，否则字段始终存在、非原始类型再标注 `| null`；`Void`、标量、`Map` 和 `JsonNode` 不生成模型。无条件必填与仅限特定校验组的限制不能混淆。

```bash
python3 scripts/generate-api-contracts.py
python3 scripts/generate-api-contracts.py --check
python3 -m unittest discover -s scripts -p 'test_api_contracts.py'
```

生成的类型不替代后端运行时校验，字段白名单也不执行数值转换。动态 JSON 接口保留其专有校验，不生成空 DTO 丢弃输入。

### 本地统一推送与联合检查

本文统一维护跨仓库交付的详细步骤与失败处理。入口覆盖后端、本地存在的独立 Query、Web、移动端及主仓库，不包含浏览器插件。先在对应仓库审查并提交业务修改，再在主仓库执行：

```bash
python3 scripts/push-repositories.py
# 明确要求跳过 Git hooks 时使用；脚本本身不运行业务测试或构建。
python3 scripts/push-repositories.py --skip-hooks
```

- 入口要求后端、Web、移动端及本地存在的 Query 独立仓库位于 `main` 且工作区干净，主仓库的生成器、推送入口和工作流修改也必须先提交。已有未提交修改会保留，不自动暂存、清理或提交业务文件；需要保留其他任务改动时，在独立的干净交付副本中执行。
- 使用 `git pull --ff-only` 更新仓库，然后生成 Web `apps/web-antd/src/api/payload.ts` 和 Mobile `src/services/api-payload.ts`；只自动提交这两个生成文件，没有差异时不创建提交。需要预先安装 Web 依赖及 GitHub CLI，并完成本机 Git、`gh` 登录。
- 推送后端、本地存在的 Query、Web、移动端和主仓库，确认全部所选仓库的远端 `main` 与本次提交一致后，才执行本地 `--check` 并触发只读 CI。任一推送失败或远端版本改变都会停止，不强推、不回滚已推送提交；处理后可重跑入口。
- 契约 CI 仅通过 `workflow_dispatch` 接收主仓库、后端、Web 和移动端这四个完整 commit SHA，按固定版本检出并检查，运行摘要保留版本记录；Query 不参与 DTO 契约生成，其自身 CI 独立执行。联合检查不会在所选仓库尚未推送完成时抢先执行，也不会因为重跑而改读最新 `main`。
- 云端只使用 `contents: read` 的内置 Token，不生成提交、不推送代码、不需要跨仓库写入密钥。联合检查仅证明生成契约一致，不替代各端业务验证或部署。
