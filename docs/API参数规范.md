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

- 默认部署允许单文件最大 10 MiB。应用和网关的 multipart 请求总上限为 11 MiB，包含表单字段与边界。外层代理也需允许该请求大小。
- 编辑多图记录时以附件 ID 列表为准。预览未完成或失败时保留原附件，只有用户明确移除时才从提交列表中删除对应 ID。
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

设备、衣物和闪念列表先筛选，再将已固定到首页（`isPinned=1`）的记录排在未固定记录之前，最后对排好序的完整结果分页。默认排序和指定的排序分别在两组内生效。设备和衣物按喜爱度或价格排序时，未评分或未填价格的记录排在各自组末，零元正常排序。

闪念 `GET /thought/query` 组内按更新时间、ID 倒序。只切换固定状态不改变内容更新时间。

设备 `GET /device/query` 可传 `status` 按单个设备状态码精确筛选，不传时显示所有状态。可传 `sort`（`RATING_DESC`、`RATING_ASC`、`PRICE_DESC`、`PRICE_ASC`）。指定排序同值时按购买日期（空值最后）、ID 倒序。不传 `sort` 时使用[个人列表顺序](#个人列表顺序)。`GET /device/statistics` 不传 `status` 或 `sort`，保留当前搜索、日期和价格范围内各分类的完整统计。

衣橱 `GET /wardrobe/items` 按 `page/pageSize` 分页，默认 1/30，上限 200。可选 `categoryId`、`keyword`（名称、颜色、品牌）、重复参数 `season=春&season=秋`（匹配任一季）和 `sort`（`RATING_DESC`、`RATING_ASC`、`PRICE_DESC`、`PRICE_ASC`）。指定排序同值时按创建时间、ID 倒序。不传 `sort` 时使用[个人列表顺序](#个人列表顺序)。返回 `items`、数字 `total` 和 `totalValue`，后两者统计所有匹配衣物，跨季只计一次。`seasonCount` 返回关键词和分类范围内各季件数，不受已选季节限制。第一页的 `usedCategoryIds` 为当前账号已使用且可见的分类 ID 字符串数组，不受关键词、分类、季节或分页范围影响，后续页为 `null`。

收支明细复用 `GET /income/query` 和 `GET /expense/query`。响应中的 `total` 为匹配笔数，`totalAmount` 为匹配明细的金额合计，以保留两位小数的十进制字符串返回。收入按税前金额 `grossAmount` 汇总，支出按记账金额 `bookkeepingAmount` 汇总。两项汇总及 `items` 共用当前用户和筛选条件。金额排序传 `sort=AMOUNT_ASC` 或 `AMOUNT_DESC`，排序后再分页。超末页保留汇总，筛选无匹配时返回 `0` 和 `"0.00"`。

支出明细的 `startTime`（含）、`endTime`（含）、`endTimeBefore`（不含）使用本地日期时间。范围覆盖一整天时包含该日所有支出。只覆盖部分时段的日期，仅计入明确落在时段内的记录。按日期升序或降序时，同一天内有时刻的按相同方向排列，只记日期的排在当天最后，同值按 ID 倒序。

Web 和移动端消息中心先读取会话摘要，选中后再读取消息。用户会话的 `peer` 为对方的字符串 ID，系统通知固定为 `system`。消息中心是登录后的固定入口，不设独立菜单锁。周报仍按来源业务检查权限和锁。

- `GET /message/conversations` 按最后一条可见消息 ID 降序分页，`page` 从 1 开始，`pageSize` 默认 30、最大 50。可选 `keyword` 最多 80 个字符，按昵称、对方 ID 或「系统通知」字面匹配，昵称不区分大小写。`unreadOnly=true` 只查有未读来信的会话。筛选先于分页，`total` 为 `null`，空页或短页为末页。
- 摘要包含 `userId`、`username`、`avatarUrl`、`lastMessageId`、`lastMessage`、`time`、`unreadCount`。两个 ID 为字符串，未读数为整数。周报摘要仅显示期次标题。会话未全部加载时，全局未读数通过 `GET /message/unread-count` 取得。
- `GET /message/conversations/{peer}/messages` 返回消息数组，`pageSize` 默认 30、最大 50。首屏或传 `beforeId` 时按 ID 降序返回，后者只取小于游标的记录。传 `afterId` 时只取大于游标的记录并按 ID 升序返回。两个游标互斥。满页时取原始数组末条的 `id` 续查同方向，空页或短页停止本轮读取。去重、反转和本地发送回执不影响下一页游标。
- `PUT /message/conversations/{peer}/read` 的查询参数 `throughId` 指定已读上界，包含该条。两端传已展示的最新消息 ID，避免把并发新到的消息一并标记。省略表示整个会话。`DELETE /message/conversations/{peer}` 删除本人的整段会话。

普通用户删除私聊会话或通过 `DELETE /message/{id}` 删除单条私信，只清除本人视角下的相应记录。会话摘要、消息历史、消息列表和未读计数按同一可见范围计算，对方的消息及已读状态保持不变。之后收到或发出的新消息正常展示，已清除的历史不会重新出现。系统通知按收件人删除，管理员全局删除和账号注销清理按各自规则执行。

任务看板通过 `GET /tasks` 与 `GET /tasks/projects` 分别逐页读取任务和项目，均使用 `page/pageSize`，上限 200，按创建时间、ID 倒序。每项任务直接包含有序 `steps` 和可空的 `projectId/projectName`。项目的 `totalCount/completedCount` 为本人全部有效任务的数量。两端在本地按阶段、项目、关键词、关注筛选并按需按计划日排序。系统首页 `GET /tasks/watched` 直接返回已关注且未完成的任务数组。

- `POST /tasks`、`POST /tasks/projects` 创建。任务的 `steps` 必填，无步骤传空数组。新步骤不传 ID。阶段 `status` 为 0 待开始、1 进行中、2 已完成，`priority` 为 0 普通、1 中、2 高，`isStarred/isCompleted` 为 0 或 1。
- `PUT /tasks/{id}`、`PUT /tasks/projects/{id}` 带 `version` 完整编辑，空值清除可选字段。任务移出项目清空 `projectId`，已有步骤保留字符串 ID，缺少的步骤逻辑删除。计划日与截止日独立可空。起止时刻必须在计划当天，允许只传开始时刻。清空排期时同时清空起止时刻。
- `PUT /tasks/{id}/state` 带 `version` 和至少一种目标状态，传 `status`、`isStarred` 或成对的 `stepId/isCompleted`。成功以返回的任务和新版本为准。版本过期须保留草稿，重新加载后再处理。
- `POST /tasks/{id}/delete`、`POST /tasks/projects/{id}/delete` 仅提交 `version`。删除任务同时逻辑删除步骤，删除项目解除其任务归属并递增受影响任务的版本，不删除任务。

独立 Query 校验 `dataset=catalog` 的凭据和账号后，从当前网关发布的 Schema 生成完整目录。升级时同批部署 Query 网关与业务后端，或先部署新版 Query 网关再部署新版业务后端。随后更新客户端。

`GET /household/items/statistics` 与生活用品列表共用 `keyword` 和 `status` 条件，返回本人全部匹配用品及各已用分类的统计，不受分页影响。`typeId` 为空字符串表示全部，含未分类用品。一级分类包含自身和子分类。每件用品计入 `count`，`amount` 按购买单价求和。没有匹配记录时两项均为 0，有记录但均未填价格时金额为 `null`。

### 个人列表顺序

以下列表分别为每个用户保存顺序，Web 和移动端共用。设备、衣物、订阅的已固定项始终在前。拖入「已固定」会固定到首页，拖入「未固定」会取消固定。组内拖动只改变顺序。首页卡片和分类仍按各自规则展示。

| 列表 | 读取 | 调整顺序 | 首次拖拽前的组内顺序 |
| --- | --- | --- | --- |
| 设备 | `GET /device/query` | `PUT /device/order` | 购买日期倒序，空日期最后 |
| 衣物 | `GET /wardrobe/items` | `PUT /wardrobe/items/order` | 创建时间倒序 |
| 搭配 | `GET /wardrobe/outfits` | `PUT /wardrobe/outfits/order` | 内容更新时间倒序，不分固定组 |
| 订阅 | `GET /membership/list` | `PUT /membership/order` | 未过期、终生、已过期，有到期日的组内按到期日升序 |
| 生活用品 | `GET /household/items` | `PUT /household/items/order` | ID 倒序，不分固定组 |

初始顺序同值时按 ID 倒序。首次调整后，服务端保存本人该列表全部有效记录的顺序，新增记录排在所在组最前。修改购买日、到期日、搭配内容或订阅过期不会重新排列已编号记录。设备和衣物可临时按价格或喜爱度查看，搭配可临时按喜爱度查看。取消临时排序即可继续调整个人顺序。清空筛选不会清除个人顺序。

以上排序操作共用 [ItemMoveReq](../aio-life-server/src/main/java/top/aiolife/core/pojo/req/ItemMoveReq.java)。必传 `id` 和 `after`，指定的记录都必须是本人有效记录。

- 在目标记录旁插入时传 `targetId`，不能与 `id` 相同。`after: false` 表示插到目标之前，`true` 表示插到之后。设备、衣物、订阅跟随目标的固定状态，客户端同时提交目标组的 `isPinned`（固定为 `1`，未固定为 `0`）。若目标已换组则拒绝保存。例如 `{"id":"9007199254740993","targetId":"9007199254740994","after":false,"isPinned":1}`。
- 可见范围内目标组为空时，省略 `targetId` 并指定 `isPinned`，`after: false` 插到该组全量列表的开头，`true` 插到末尾。拖入空的「已固定」用 `{"id":"9007199254740993","isPinned":1,"after":true}`，拖入空的「未固定」用 `{"id":"9007199254740993","isPinned":0,"after":false}`。
- 搭配、生活用品必须传 `targetId`，不传 `isPinned`。

顺序和固定状态在同一事务内保存。筛选、分页只决定可见范围，未移动的记录保持原相对顺序。成功响应的 `data` 是本人该模块全部有效记录按新顺序排列的字符串 ID 数组。客户端同步已加载记录的顺序和移动项的固定状态，失败时一并回退。排序值由服务端内部维护，普通表单不读写排序值，不提供重置操作。

### 衣橱搭配

`GET /wardrobe/outfits` 使用 `page/pageSize`，默认 1/20，上限 200。可选 `itemId` 反查衣物、`keyword` 搜名称、场景及所选衣物信息、重复 `scene` 精确匹配任一场景（如 `scene=通勤&scene=约会`）、重复 `season` 匹配任一季。不传 `sort` 时使用[个人列表顺序](#个人列表顺序)。临时排序只支持 `RATING_DESC` 或 `RATING_ASC`，未评分排最后，同分按更新时间、ID 倒序。

返回 `items`、数字 `total` 和 `scenes`。第一页的 `scenes` 在应用衣物、关键词、季节后，忽略当前场景和分页，将每套搭配的场景逐项展开，按最近使用去重。后续页为 `null`。同一搭配命中多个场景只计一次。客户端只展示返回的场景，无匹配场景时隐藏该行。移除失效选项，全部失效时退回全部。

`PUT /wardrobe/outfits/order` 仅移动搭配在列表中的位置，不改变内容版本、更新时间、场景顺序、选品或画布。搭配响应中的只读布尔值 `hasCustomOrder` 表示该套搭配是否已有个人顺序。编辑已编号搭配后保留原位，未编号的搭配按最近更新排在已编号搭配之前。

`GET /wardrobe/outfits/{id}`、`POST /wardrobe/outfits` 与 `PUT /wardrobe/outfits/{id}` 均返回完整搭配。列表和详情的每条明细包含 `item`（现有衣物 VO）、`flatLayout` 和 `wearLayout`。创建必传非空 `items`，每项只传 `itemId` 字符串和这两份布局。选品必须是本人的有效衣物，同款不同件可共存，同一 ID 不能重复。两份布局用画布百分比记录中心和宽高，取景与图层规则见[搭配明细表](../aio-life-server/docs/数据库表结构.md#wardrobe_outfit_item--搭配选品与两种画布排版)。

更新必传正整数 `version`，省略字段保留，传 `items` 即完整替换选品顺序及两种排版。搭配名称 `name` 选填，最多 100 个字符。新建留空或更新时传 `null`、空字符串或纯空白，均保存为 `null`，展示时隐藏名称。`scene` 为字符串数组，如 `["通勤","约会"]`，每项最多 50 字，去除首尾空白后按提交顺序去重。禁止空白项、`null` 元素和「其他」「全部」。更新时传数组整体替换，`[]` 或 `null` 清空，未选时返回 `null`。`season` 传春夏秋冬数组，`[]` 或 `null` 清空。`remark` 可显式清空，`rating` 为 0～5，`displayMode` 为 `WEAR` 或 `FLAT`。删除使用 `DELETE /wardrobe/outfits/{id}?version=当前版本`。版本冲突时保留草稿，不覆盖或自动重试。删除搭配保留衣物，被有效搭配引用的衣物需先从搭配移除。

## 日期与时间

- 日期：`2026-10-22`，格式 `yyyy-MM-dd`。
- 本地日期时间：`2026-10-22 10:30:00`，格式 `yyyy-MM-dd HH:mm:ss`。客户端不要对本地时间自动添加时区或转成 UTC。
- 支出的 `expenseDate` 是归账日期，格式 `yyyy-MM-dd`。当天的 `expenseTime` 选填，格式 `HH:mm:ss`。`POST /expense` 和 `POST /expense/saveBatch` 每笔均须提供日期。只记日期时省略时刻，查询结果同样省略。`00:00:00` 表示确切的零点。
- `PUT /expense` 可单独更新日期或时刻。省略字段保留原值，`expenseTime: null` 仅清除时刻，`expenseDate: null` 拒绝。手动新增默认今天、时间留空，选定时分后秒填 `00`。连续录入沿用日期、清空时刻。账单导入保留原始时分秒，编辑其他字段不重写时刻。
- 待办日期时间严格使用空格格式，不接收 ISO 本地时间或带时区格式。
- 时迹的 `startMinute/endMinute` 是从当天零点起的分钟数，沿用闭区间语义，不适用日期时间字符串格式；`durationMinutes` 由服务端计算，不接受请求写入。

## 必填、可空与校验

- `/api-key` 下的列表、生成、修改备注和删除均要求本人账号登录会话。API Key 和切换身份的会话不能管理密钥。生成时仅返回一次完整密钥，列表只返回掩码。
- 收入、支出的私人分类及公共基础分类必须有名称。个人覆盖公共分类时可用 `null` 继承公共名称。历史记录缺少有效分类名称时，年、月汇总以「未命名分类」展示并保留金额。
- 创建 DTO 对实际业务必填字段执行非空、非空白校验；更新 DTO 保留局部修改语义，不因复用创建模型而要求重传全部字段。
- `undefined` 或字段缺失表示未提交，显式 `null` 仅在接口支持清空时使用，空数组表示明确提交空集合。前后端都不能将三者混为一谈。
- 层级父字段的根节点统一使用显式 `null`，不使用 `0`、`'0'` 等哨兵值；需要同时表达“根”和“继承”时，用独立布尔字段，不能复用父字段的 `null`。
- 可选数值仍需范围校验。例如运动数量允许不填，但传入值必须非负；关联 ID 必须有效，不能靠数据库异常代替参数检查。
- 关系图谱人物的学校名称按学段返回。小学 `primarySchool`、初中 `juniorHighSchool`、高中 `highSchool` 使用文字。本科 `undergraduateSchool`、硕士 `mastersSchool` 和博士 `doctoralSchool` 可通过对应的 `undergraduateSchoolId`、`mastersSchoolId` 和 `doctoralSchoolId` 关联现有高校目录，ID 使用字符串。有关联时以高校目录的正式名称为准。直接填写名称时，保存会关联在目录中唯一匹配的正式校名，其他名称按文字保存。更新时同时清空该学段的名称和 ID 即清除学校。
- 人物表单使用 `GET /relationships/universities/search?keyword=...` 搜索现有高校目录。人物详情点击已关联的学校时，通过 `GET /relationships/universities/{id}` 获取学校和当前用户的关联人物。同一个人在同校的多个学段汇总展示。已有学校通过 [Neo4j 增量迁移](../aio-life-server/neo4j/migrations/README.md) 按唯一正式名称建立关联。
- 人物新增和更新接受 `companies` 数组，人物详情按提交顺序返回该数组。同一公司可记录多段经历。每条经历的 `name` 和布尔值 `ongoing` 必填。`ongoing: true` 表示至今，`endDate` 须省略或传 `null`。`ongoing: false` 时，空的结束日期表示日期未填写。`startDate` 可独立省略或传 `null`。填写日期时使用 `yyyy-MM-dd`，结束日期不得早于开始日期。更新时省略 `companies` 保留原记录，传数组替换全部记录，传空数组清空。
- 校验必须在 HTTP 入参边界生效；嵌套对象和列表需要级联校验，公共分页也必须检查范围，不能只有未被触发的注解。
- 参数格式、类型、缺失或范围错误使用参数错误业务码和可读提示，客户端仍须检查业务码，不能仅判断 HTTP 状态。

## 业务更新字段语义

业务资源默认局部更新。接口使用 `PUT` 或其他 HTTP 方法都按操作语义选取请求模型。必填 ID、版本号和必要业务字段仍须提交。字段是否必填与是否允许清空分别定义。

| 调用方的意图 | Web、移动端发送的 JSON | 服务端行为 |
| --- | --- | --- |
| 没有编辑 | 省略属性，构造请求时可用 `undefined` | 保留现有值，包含集合和关联，不套用创建默认值 |
| 清空可空字段 | `null` | 置空或解除该关联。需要重置为业务默认值时，在字段契约中写明 |
| 清空不支持清空的字段 | 禁止发送 `null` | 返回参数错误，本次更新不生效 |
| 设置数值或开关 | 原样传入，包括 `0` 和 `false` | 通过范围校验后写入 |
| 修改文本 | 传字符串 | 空串按文本约束处理，不能通用地折算为未提交；清除可空值优先用 `null` |
| 清空可清空的集合 | `[]` | 清空该集合。只有明确支持的字段才接受 `null` |
| 替换集合 | 完整数组，保留已有项 ID | 校验每个元素和归属后整体替换。不能跳过坏行后删除未匹配的记录 |

例如编辑设备时，`{"purchasePrice":0,"endDate":null}` 表示把价格设为零并清空结束日期，购买日期和图片保持不变。单独更新图片时只传 `fileId`。

- **请求构造**　局部操作只发送目标字段。隐藏、未加载、从未编辑的字段不能用表单默认值或整行旧快照回填。显式删除要保留 `null` 或 `[]`，禁止用真假值过滤请求。两端按生成类型区分 `field?: T` 和 `field?: T | null`。需要比较表单时，给生成的 `changedFields` 传入独立、按相同规则规范化的初始与当前 JSON 快照，再附上必传字段并按 DTO 白名单过滤。日期对象先格式化，嵌套值不能与编辑中表单共用引用。
- **后端处理**　可空字段通过 [UpdateFields](../aio-life-server/src/main/java/top/aiolife/core/web/UpdateFields.java) 或专用标记区分省略和显式值。DTO 转换必须保留出现记录。可省略但不接受 `null` 的属性可用 `@JsonSetter(nulls = Nulls.FAIL)`，必填属性使用实际生效的校验。先合并已提交字段与现值，再校验日期、金额和关联约束。在同一事务内只写本次提交及规则明确要求联动的字段，显式置空不得依赖 ORM 忽略空值的策略。
- **完整替换与专用动作**　任务和项目完整编辑、银行卡整卡保存、生活用品、订阅平台管理、查询关系配置、当前端快捷导航等需要完整输入的操作须声明替换范围。关键集合显式必传，缺失不得默认为清空。状态切换、排序、批量操作、外部账号绑定及配置中的专用重置指令按对应 DTO 执行，不能借此覆盖操作范围以外的字段。
- **回归用例**　对同一条有旧值的记录分别覆盖省略、显式清空、替换和非法值。核对保存后重新读取的值，以及未涉及的字段和关联。集合还需验证空数组和坏行整笔拒绝。保存失败返回非零业务码，两端保留用户输入。

### 完整保存和专用操作

- 编辑任务提交版本与完整步骤 `steps`，状态变更单独提交版本与目标状态。整卡编辑提交 `tagIds` 和 `coverFileIds`，无内容时传 `[]`，省略排序保留原位置，留空卡号保留原卡号。生活用品和订阅平台管理按完整表单保存，未填可选项可能清空原值。查询关系配置提交完整映射和条件，传空字符串清除说明。
- 快捷导航、隐藏菜单、菜单锁与通知偏好必须提交对应数组。前三者传 `[]` 清空对应配置，通知偏好传 `[]` 恢复默认，非空仅修改列出的业务和渠道。系统配置必须提供 `configValue`，普通值允许 `null`，专用配置按各自完整 JSON 规则校验。
- 字典个人覆盖项的可继承字段清空后恢复公共值。时迹分类的父级使用 `parentId: null` 表示根节点，恢复继承使用 `inheritParent`。关联设备的绑定与解绑、第三方账号的解绑走各自专用操作。

- [周期目标预览](周期目标与统计视图.md)使用完整草稿。新建调用 `POST /goals/period/preview`，编辑调用 `POST /goals/{id}/period/preview` 以带入原目标的历史，两者都不保存。
- [个人运动分类排序](需求/运动类型与时迹时长联动.md)调用 `POST /userDictData/reSort`，一次提交同级移动的来源、目标及方向。

### 局部更新与游标示例

- 人物关系更新和删除均通过 `/relationships/{id}` 定位单条关系，`id` 为详情中的关系 elementId。省略字段保留原值，描述和标签可以用 `null` 清空，关系类型和方向不接受 `null`。
- 设备更新省略 `fileId` 保留图片，传 `null` 解除关联。`purchaseDate`、`endDate` 和 `purchasePrice` 均可传 `null` 清空，日期先合并再校验。设备名称、购买价格与购买／结束日期的约束适用于独立创建、随支出新建及后续编辑。
- 更新阅读和观影记录时，只改状态应省略 `fileId` 和 `coverImgUrl`，保留现有封面。显式传 `fileId: null` 解除自定义封面关联，传上传返回的 UUIDv4 替换。[插件采集](../aio-life-server/docs/浏览器采集接口.md)上传的 `bizType` 包括 `read_cover`、`movie_cover`、`device_cover`、`wardrobe_item_cover` 和 `household_item_cover`。
- `PUT /expense`、`PUT /income/{incomeId}` 和 `PUT /device/{id}` 保存成功返回 `code=0, data=true`，未更新到本人有效记录时返回非零业务码，客户端保留编辑内容。
- 管理员通过 `PUT /user-center` 更新用户时只提交 `id` 及变更字段。仅改昵称时省略角色、登录名和邮箱。登录密码与二级密码分别通过专用动作校验并更新各自字段。
- `PUT /password/{id}` 仅提交变更字段。修改密码时同时提交 `salt`、`previousPassword` 和 `password`，修改或清空备注时同时提交 `salt`、`previousRemark` 和 `remark`。原备注为空时显式提交 `previousRemark: null`。各字段使用详情的原密文校验，见[密码库编辑规则](密码库.md#编辑记录)。
- 时迹新增、更新的 `exercises` 每项必须为非空对象且包含正数 ID 字符串 `exerciseTypeId`，无效明细整笔拒绝。更新时省略列表保留原明细，改期时已有明细跟随移动。传数组时完整替换并保留已有项 ID，显式 `[]` 或 `null` 清空。明细行省略次数按 0 保存，次数不接受 `null`。
- `GET /timeRecord/{id}` 返回 `exerciseVersion`，即使明细为空也会返回。通过 `PUT /timeRecord/{id}` 提交 `exercises`（含清空）须原样带回本次编辑打开时读取的版本。版本过期返回 HTTP 409，整笔拒绝，保留草稿并提示重新核对。禁止自动换成新版本重放旧列表。新增时迹或省略明细时不提交版本。
- 闪念新增和编辑均支持多行备注 `remark`。新增时默认空字符串，编辑时省略该字段保留原备注，传 `""` 或 `null` 清空。列表和首页查询都返回 `remark`。
- 订阅计费周期 `billingCycle` 默认为 `month`。周（`week`）、两周（`two_weeks`）分别按 7、14 天计费，以每月 30 天折算。月（`month`）、两月（`two_months`）、季（`quarter`）、半年（`half_year`）、年（`year`）、两年（`two_years`）、三年（`three_years`）、五年（`five_years`）分别按 1、2、3、6、12、24、36、60 个月平摊，月均四舍五入到分。
- [订阅状态与统计](会员维护需求方案.md#到期状态与费用)在剩余 0 至 7 天时按 `autoRenew` 分组。值为 0 时返回 `expiring`，值为 1 时返回 `renewing`。`GET /membership/stats` 分别返回 `expiringCount` 和 `renewingCount`，本月剩余日期分别统计为 `expiringThisMonthCount` 和 `renewingThisMonthCount`，数量均为 JSON 整数。
- 终生订阅使用 `billingCycle: "lifetime"`，保留一次性支付金额 `price`。新建或切换为终生时，服务端清空到期日 `expiryDate`，将 `monthlyAmount` 和 `autoRenew` 置为 0。响应中的 `expiryDate` 和 `remainingDays` 均为 `null`，状态为 `active`。其他周期必须有到期日，从终生切回时须一并提交。
- 更新订阅只需提交 `id` 与变更字段。仅修改备注保留现有日期和费用；修改价格或周期且未指定月均金额时，按更新后的价格及周期重新计算。
- 收入金额 `grossAmount`、税额 `taxAmount`、支出交易金额 `transactionAmount`、记账金额 `bookkeepingAmount` 和退款金额 `refundAmount` 以元为单位，整数部分最多 8 位，小数部分最多 2 位。新增、批量导入和更新时均拒绝超精度值，不自动舍入。
- 新增收入必须提交 `grossAmount/incomeDate/incomeTypeId`；新增支出和批量导入的每笔记录必须提交 `bookkeepingAmount/expenseDate/expenseTypeId/payTypeId`。未记录的原始交易金额 `transactionAmount` 保持为空，更新时显式传 `null` 可清除。
- `payTypeId` 使用正整数字符串。新增、批量导入及改选只接受本人可用的 `pay_type` 基础项 ID，公共预设按本人的覆盖状态判断，不能传覆盖记录 ID。更新省略保留，禁止显式传 `null`。停用后原支出可保留该方式，不能新选。已有支出引用（含软删除）时禁止删除支付方式或将其改成其他字典类型。个人隐藏公共方式只影响本人，不删除公共项。
- 支出新增、批量新增、更新和查询使用可选的 `refundAmount` 记录原交易累计退款（人民币元，非负，最多两位小数）。正数需提供或已有足额的 `transactionAmount`。更新时省略保留，传 `null` 清空，`0` 代表未退款。表单默认按交易金额减退款填写记账金额，允许手动调整。统计仅使用 `bookkeepingAmount`，跨账单单列的负支出不再重复抵扣。
- 支付宝手机账单导入 `POST /expense/saveBatch` 时，将已折叠进原交易的完整退款单号传入 `alipayRefundIds`，例如原交易 `T001` 对应 `["T001_A","T001_B"]`。独立负支出只传本行完整单号，例如 `transactionId: "T001_A"` 对应 `["T001_A"]`。每个单号最长 100 字符，无批次明细时省略此字段。新增时按同一用户有效支出核对，重复或同一原单已有无法核对批次的累计退款时整批拒绝，保留预览供核对。不同批次可分别入账。后续局部编辑不改写批次。
- [运动分类](需求/运动类型与时迹时长联动.md)以 `exercise_type` 的 `maxLevel=2` 为准。录入和历史回显用 `GET /exerciseRecord/types` 一次获取当前用户目录。一级无 `parentId`，二级的 `parentId` 指向分组。返回值含停用项，`isEnabled` 已计入父级状态。可选的 `recentRank/frequentRank` 为从 1 开始的数字。分类管理沿用字典分页接口，不传 `parentId` 查一级，传入时查该组子项。
- 独立运动新增、改选和时迹新增明细只能提交有效的二级 `exerciseTypeId`。查询 `/exerciseRecord/query`、`/exerciseRecord/statistics`、`/exerciseRecord/statistics/light` 和 `/exerciseRecord/statistics/summary` 时，`exerciseTypeId` 可传一级 ID 筛选整组，传二级 ID 则精确匹配。
- 每日运动汇总 `GET /exerciseRecord/dashboardSummary` 使用返回的 `lastDate` 作为下一页游标，`pageSize` 默认 7，范围 1–30。当日仅一个运动项目时，`totalCount` 为该项目的合计数量；多个项目时返回 `null`，逐项读取 `items[].count`。

## 菜单搜索关键词

- Web 菜单管理通过 `POST /menu/admin` 和 `PUT /menu/admin/{id}` 保存菜单顶层的 `searchKeywords` 字符串数组。新建省略时默认 `[]`，更新省略保留，`[]` 清空，拒绝 `null`、空白词和空元素。每个菜单最多提交 50 个词，每词经 NFKC 规范化并去除首尾空白后长度为 1 至 64，忽略大小写去重并保留首项。
- `GET /menu/admin/tree`、`GET /menu/all` 和 `GET /quick-nav/candidates` 返回 `searchKeywords`。打开搜索时请求 `GET /menu/search-keywords`，传 `client=web|mobile` 和可选的上次 `version`。版本基于当前端、角色和账号绑定筛选后的菜单 ID 与关键词内容计算。同版本返回 `{ version, items: null }`，有变化时 `items` 为完整的 `{ menuId, searchKeywords }` 列表，空列表表示无授权菜单。切换登录会话丢弃上次版本，校验失败保留已有配置。
- 输入过程在本地匹配，仅搜索当前入口可见的菜单。名称全匹配、关键词全匹配、名称包含、关键词包含、上级分组依次优先，同级保留菜单顺序。空格分隔多个词时须全部命中。搜索不增加菜单权限或绕过菜单锁，点击沿用原菜单跳转。例如「记一笔」打开支出菜单。

## 菜单账号绑定条件

- `GET /userbinds/list` 默认只返回启用的绑定。账号绑定管理传 `includeDisabled=true` 获取全部记录，按布尔字段 `enabled` 显示状态。新增和已有绑定默认启用，停用后仍占用该平台，解绑后才能重新添加。
- `PUT /userbinds/{id}/enabled` 仅提交必填布尔字段 `enabled`。停用保留账号、凭证和同步信息，菜单和业务查询按无可用绑定处理。编辑账号不改变启用状态。

- 菜单管理通过 `meta.requiredBindingPlatform` 配置显示条件。省略该键表示不限制，有值时只能是 `github`、`leetcode`、`csdn`、`shanbay`、`duolingo`、`douban` 或 `weread` 中的一个。子菜单继承父级条件。
- `/menu/all`、`/menu/preferences`、`/quick-nav/candidates` 和 `/quick-nav/my` 按当前用户已保存的绑定和现有菜单权限筛选。GitHub 等用户名平台检查已保存的用户名，微信读书检查已保存的 API Key。解绑期间保留该菜单的个人隐藏偏好与快捷项配置。
- `/menu/visuals` 有缺少绑定而不可进入的路径时返回 `bindingRequiredPaths`，供两端处理直达链接。只有通过角色和端展示校验的路径才进入该列表。菜单锁和业务接口沿用各自校验。

## 菜单解锁状态

- `GET /auth/secondary-lock/menus` 返回锁定菜单的字符串 ID。存在菜单锁时，Web 和移动端在加载配置时通过 `GET /auth/secondary-lock/unlocks` 查询当前会话的授权。返回的 `data` 以原始锁定菜单路径为键、剩余毫秒数为值，例如 `{"/relationship": 120000}`。没有有效授权时返回 `{}`。
- 查询不续期。客户端扣除请求耗时，父子菜单同时上锁时须全部有效，按最早到期时间收起内容。查询失败时保留手动验证入口。切换登录会话后丢弃旧结果，业务接口仍由后端校验。

### 支出标签

- 标签管理只从支出新增或编辑表单进入，返回保留草稿。管理操作独立保存。创建启用标签后选中，取消记账不删除标签，连续录入下一笔时清空选择。列表支持展示、筛选、统计和批量关联已有标签。
- `GET /expense/tags` 返回本人适用于支出的全部标签，按排序值和 ID 升序，包含停用项。`POST /expense/tags` 必填 `name`、`scope`、`bizTypes`，可选 `color`、`icon`、`remark`、`isEnabled`（默认 1）。名称去除首尾空白后用户内唯一，限 50 字符。全局显式提交 `GLOBAL` 和 `[]`，适用于本人当前与未来接入的模块。指定业务提交 `SELECTED` 和非空业务编码数组，目前仅开放 `["expense"]`。
- `PUT /expense/tags/{id}` 局部修改，范围以更新后的整组字段校验。仅颜色、图标、备注可传 null。停用允许回显、筛选和移除，禁止新关联。`DELETE /expense/tags/{id}` 仅删除无有效引用的标签。`PUT /expense/tags/order` 用 `tagIds` 完整替换可见标签顺序，包含停用项。
- 支出新增、批量导入和编辑的 `tagIds` 为字符串 ID 数组，按提交顺序去重。省略时新增无标签、更新保留，传 `[]` 清空，拒绝 null。明细返回 `tags` 数组，包含 `id/name/icon/color/isEnabled`。`PUT /expense/tags/batch` 必传 `expenseIds`（1 至 200 笔）、非空 `tagIds` 及 `action`（ADD 追加或 REMOVE 移除），按当前关联增量写入，整批成功后返回各笔 `id/tags`。
- `GET /expense/query` 使用重复参数 `tagIds`。指定标签时 `tagMatchMode` 支持 ANY（默认，任意）、ALL（全部）、EXCLUDE（排除任意命中）。有无标签用 TAGGED 或 UNTAGGED，不传 ID。无限制时省略两项。明细、笔数和合计每笔只计一次。
- `GET /expense/tags/summary` 按可选的 `year`（省略代表全部年份）返回有支出的 `tagId/name/color/icon/expenseCount/totalAmount`，按记账金额降序，笔数为数字，金额为两位小数字符串。每个标签各计入整笔金额，禁止跨标签累加。看板年份与明细筛选独立，标签统计跟随看板年份。

## 契约生成与验证

新增支出 `POST /expense` 可选传入 `deviceId`（已有设备 ID 字符串）或 `newDevice`（`DeviceCreateReq`），两者互斥；均为空时只记账。支出、新设备和关联关系在同一事务保存，失败全部回滚；关联时校验设备归属。批量新增沿用同一字段语义。Web 与移动端新增表单先暂存选择，取消不写入，连续录入成功后清空设备选择；已有支出继续通过 `/expense/{expenseId}/device` 管理关联。

`scripts/generate-api-contracts.py` 从后端请求模型和 Controller 返回类型生成 Web、移动端字段白名单及 TypeScript 类型。请求侧：默认校验组中的 `@NotNull/@NotBlank/@NotEmpty` 对应必填、不可空字段；有默认值的字段可省略但不能显式置空。响应侧：按 `ApiResponse<T>` 生成 `T` 的接口，`PageResp<T>` 与 `List<T>` 只取元素类型；字段使用 `CountSerializer` 时生成数字类型。类上标注 `@JsonInclude(NON_NULL)` 时字段可省略，否则字段始终存在、非原始类型再标注 `| null`；`Void`、标量、`Map` 和 `JsonNode` 不生成模型。无条件必填与仅限特定校验组的限制不能混淆。

类级和方法级映射按完整注解读取，支持多行、`value` / `path`、路径数组和同文件中直接赋字符串字面量的 `static final String` 常量。新增其他路径表达式时同步扩展解析器和回归测试，避免生成空路径。联合检查先运行解析测试，再比对两端生成物。

GET 白名单优先按绑定注解生成。`@RequestParam` 使用 `value` / `name` 别名，未指定时使用参数名。`@QueryParams` 展开 DTO 字段，类名无需以 `Query` 结尾，`CommonQuery<T>` 另含 `page` 和 `pageSize`。无法提取任何 DTO 字段或遇到未命名的 `@RequestParam Map` 时，生成器会指出 Controller 和路径并停止。此时应明确声明查询字段或扩展解析器并补充回归用例。

```bash
python3 scripts/generate-api-contracts.py
python3 scripts/generate-api-contracts.py --check
python3 -m unittest discover -s scripts -p 'test_api_contracts.py'
```

生成的类型不替代后端运行时校验，字段白名单也不执行数值转换。动态 JSON 接口保留其专有校验，不生成空 DTO 丢弃输入。

### 本地统一推送与联合检查

本文统一维护跨仓库交付的详细步骤与失败处理。入口覆盖后端、本地存在的独立 Query、Web、移动端及主仓库，不包含浏览器插件。有后端改动时，先审查并提交后端，再分仓提交其余改动。全部提交完成后，在主仓库执行：

```bash
python3 scripts/push-repositories.py
# 明确要求跳过 Git hooks 时使用；脚本本身不运行业务测试或构建。
python3 scripts/push-repositories.py --skip-hooks
```

- 入口要求后端、Web、移动端及本地存在的 Query 独立仓库位于 `main` 且工作区干净，主仓库的生成器、推送入口和工作流修改也必须先提交。已有未提交修改会保留，不自动暂存、清理或提交业务文件；需要保留其他任务改动时，在独立的干净交付副本中执行。
- 使用 `git pull --ff-only` 更新仓库，然后生成 Web `apps/web-antd/src/api/payload.ts` 和 Mobile `src/services/api-payload.ts`；只自动提交这两个生成文件，没有差异时不创建提交。需要预先安装 Web 依赖及 GitHub CLI，并完成本机 Git、`gh` 登录。
- 脚本先推送后端，再依次推送本地存在的 Query、Web、移动端和主仓库。后端新提交推送成功后，执行者立即按完整 SHA 开始跟踪[后端打包与发布](../aio-life-server/AGENTS.md#推送后打包检查)，同时让脚本继续推送其余仓库。
- 确认全部所选仓库的远端 `main` 与本次提交一致后，脚本才执行本地 `--check` 并触发只读 CI。任一推送失败或远端版本改变都会停止脚本，不强推、不回滚已推送提交。后端已推送时继续跟踪其打包与发布，处理故障后可重跑入口。
- 契约 CI 仅通过 `workflow_dispatch` 接收主仓库、后端、Web 和移动端这四个完整 commit SHA，按固定版本检出并检查，运行摘要保留版本记录；Query 不参与 DTO 契约生成，其自身 CI 独立执行。联合检查不会在所选仓库尚未推送完成时抢先执行，也不会因为重跑而改读最新 `main`。
- 云端只使用 `contents: read` 的内置 Token，不生成提交、不推送代码、不需要跨仓库写入密钥。联合检查仅证明生成契约一致，不替代各端业务验证或部署。
