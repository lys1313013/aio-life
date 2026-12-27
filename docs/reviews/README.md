# 评审待办

**建议先处理三条可能丢数据的路径。** Web 只改时迹标题可能清空描述，关联运动单独改期后可能随原时迹被删，收支只改备注可能覆盖退款。使用通用 MCP、共用导出存储或停用过图谱的环境，应同时检查下表中的权限和清理风险。

2026-12-27 核对六仓代码。12 月 26 日全项目评审用 F 编号，晚间复审用 R 编号。两轮 104 个编号中，36 个已转入[回归用例](regression.md)，其余 68 个按相同问题合并为 **60 项**，其中 P1 有 13 项、P2 有 45 项、P3 有 2 项。F23、F26 只保留尚未覆盖的部分。两项原 P0 的通知隔离已有修复，部署状态另查。

下表第二列链接到负责该行为的代码，第三列是修复后的验收条件。优先级沿用原评审，合并项取较高等级。依据包括原复现记录、当前源码与专项回归，未逐项重跑旧复现，不能据此推断生产发生过事故。

## P1 · 数据、权限与发布

| 编号 | 需要处理 | 验收用例 |
| --- | --- | --- |
| R03 | [Web 时迹编辑](../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeSlotEditForm.vue)收到同 ID 的迟到详情时漏填描述 | 日列表无描述，详情返回 `KEEP`，只改标题时请求省略描述，回读仍为 `KEEP`。主动清空才传 `null`。 |
| F35 / R05 | [关联运动](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExerciseRecordServiceImpl.java)独立改期后仍归原时迹 | 拒绝单独改期或显式解除关联。验证随时迹改期、删除原日、独立运动改期，不能误删已拆出的记录。 |
| F25 / R07 | [Web](../../aio-life-front/apps/web-antd/src/components/finance-entry/ExpenseFormModal.vue) 和 [移动端](../../aio-life-mobile/src/pages/finance/services/finance-entry.ts)编辑收支备注会带回旧金额 | A 将支出 100 改为 70、退款 30，B 的旧表单只改备注，回读仍为 70 和 30。收入同测，覆盖改标签、清零及清空。 |
| F26 | [无交易号支出](../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java)连同新设备提交后，回执彻底丢失再提交缺少服务端去重 | 丢弃首次成功回执，重放同一笔只留一笔支出和一台设备。主动新增相同金额的另一笔仍可保存。仅切后台已有用例。 |
| F16 | [荣誉置顶](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/HonorRecordServiceImpl.java)会写回旧标题和公开状态 | A 读取后 B 改为私密并改名，A 再置顶。回读同时保留私密、新标题和置顶。 |
| F36 / R14 | [父目标](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GoalServiceImpl.java)缺归属与环检查，[MCP 子项统计](../../aio-life-server/src/main/java/top/aiolife/record/mcp/GoalMcpTools.java)缺用户条件 | 拒绝他人父项、已删除父项、自环和多级环。明确删父行为，异常跨账号子项不计入总数或完成数。 |
| F34 | [公共时迹分类删除](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeTrackerCategoryServiceImpl.java)与[时迹写入](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java)未共同锁定分类 | 两事务交错删除分类与新增时迹，提交后不能有有效时迹指向失效分类。 |
| F08 | [MCP 分发](../../aio-life-server/src/main/java/top/aiolife/docs/mcp/ApiDispatcher.java)按路径检查，嵌套创建设备缺少设备菜单校验 | 锁住设备菜单，单笔或批量支出涉及设备时要求解锁，纯记账正常。 |
| F07 | [二级密码失败计数](../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java)分开读写会丢失并发增量 | 同账号并发五次错误进入限制，校验到期、成功重置和账号隔离。 |
| F18 | 不同库共用同桶同前缀时，[导出清理](../../aio-life-server/src/main/java/top/aiolife/export/service/ExportWorker.java)会把别库产物视为孤立文件 | 先查环境是否隔离。双库模拟同桶，A 的两小时前有效文件在 B 清理后仍可下载，归属不明不删除。 |
| F19 | 曾启用 Neo4j 的环境停用图谱后，[注销流程](../../aio-life-server/src/main/java/top/aiolife/sso/service/AccountErasureService.java)可能提前结束 | 停用期间注销，恢复后可继续清理。失败可重试，重复执行不影响其他账号。 |
| F20 | [公开注销说明](../../aio-life-server/src/main/resources/legal/policies.json)未区分解除附件关联与保留原件 | 对照私有和共享附件分别核实注销结果，统一保留范围、删除申请和处理说明。不得恢复无归属的全桶清理。 |
| F56 | [Web](../../aio-life-front/.github/workflows/docker.yml) 和 [后端发布](../../aio-life-server/.github/workflows/docker-publish.yml)缺少更新 `latest` 前的主线版本校验 | 分支、旧标签手动构建和先触发后完成的旧构建均不能覆盖主线新镜像。 |

## P2 · 身份、通知和消息

| 编号 | 需要处理 | 验收用例 |
| --- | --- | --- |
| F12 / R11 | [Web 与 Query 请求](../../aio-life-front/apps/web-antd/src/api/request.ts)和 [H5 多标签会话](../../aio-life-mobile/src/services/session.ts)可能用旧错误清除新登录 | A 的 401 晚于 B 登录或同号续登，新会话保留。当前会话过期仍需认证，多请求只提示一次。 |
| R12 | [过期弹窗换号](../../aio-life-front/apps/web-antd/src/store/auth.ts)未重建菜单、动态路由和标签页 | 权限不同的 A 换 B，旧页面不可见，B 只见自己的菜单。另测原账号续登。 |
| R13 | [未预期异常](../../aio-life-server/src/main/java/top/aiolife/core/exception/ExceptionHandle.java)仍把异常原文返回客户端 | 用含模拟敏感值的未知异常，响应和日志均不回显输入，保留可追踪标识，业务错误仍可读。 |
| F11 | [菜单锁全量保存](../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java)并发清空再插入会合并配置 | 两次并发提交不同集合，结果只能是完整的一份或明确冲突，覆盖空集与交集。 |
| F13 | [MBTI 同一测试](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/MbtiResultServiceImpl.java)两次并发保存可能重复 | 同一用户同一测试双提交只留一个有效结果，另一个用户不受影响。 |
| R15 | [反馈发送](../../aio-life-front/apps/web-antd/src/composables/use-feedback-detail.ts)未等截图上传结束 | 个人和管理页粘贴后立即发送，未上传完不提交。失败可重试，切换工单不串图。 |
| F48 | [撤销与管理处理](../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java)按旧状态提交 | 用两个窗口撤销和处理同一待办，仅一个动作成功，失败方不得发出成功通知。 |
| F49 | [反馈渠道偏好](../../aio-life-front/apps/web-antd/src/views/_core/profile/notification-setting.vue)与[实际通知](../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java)不一致 | 逐一开关站内信和邮件，核对新反馈、追加评论与回复的实际调用，未支持渠道不展示可用开关。 |
| R24 | [飞书令牌获取](../../aio-life-server/src/main/java/top/aiolife/record/notification/FeishuAppClient.java)把临时错误当作永久配置失败 | 模拟 429、503 进入退避重试，无效配置停止，重试前仍校验绑定。 |
| F50 | [旧会话发信](../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/MessageServiceImpl.java)未复核已注销的收件人 | 打开会话后对方注销，发送明确失败且不落无人接收的消息。 |
| F51 | [Web 私信](../../aio-life-front/apps/web-antd/src/views/message/components/ChatWindow.vue)标读后旧摘要恢复未读，重试误翻页 | 延迟摘要后标读，未读不回升。满 30 条时标读失败，重试只补标读。 |
| F52 | [移动会话](../../aio-life-mobile/src/pages/messages/services/use-inbox.ts)全部与未读缓存不同步 | 另一端读 A、新收 B，刷新全部再切未读只显示 B。 |
| R25 | [活跃同步](../../aio-life-server/src/main/java/top/aiolife/sso/autotask/UserLastActiveSyncTask.java)逐条或整批失败仅记日志 | 局部失败只确认成功项，全失败任务报告失败。重试期间新活跃时间不得丢失。 |

<a id="business"></a>

## P2 · 业务写入与展示

| 编号 | 需要处理 | 验收用例 |
| --- | --- | --- |
| R20 | [时迹服务](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java)只校验单条起止，未防重叠 | 同用户同日已有闭区间 [120,128]，拒绝 [128,135]，允许 [129,135]。并发新增、改期同测，编辑排除自身。 |
| F41 / R21 | [运动汇总](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExerciseRecordServiceImpl.java)两次查询间最后一条记录移走可能取到空分组 | 首查有日期、聚合为空时不报错，下一页不重不漏。 |
| R26 | [周期目标](../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycleService.java)提前结束又改规则，列表与详情可套用不同修订 | 将结束日提前到上周日，周要求从 10 改 20。列表与详情对同一周应给出相同要求和进度。 |
| R27 | [移动切换目标来源](../../aio-life-mobile/src/pages/tasks/services/goal-editor.ts)把旧统计均值带入手动精度校验 | 带 9.995、10.004 分别切到 GraphQL，预览和保存省略当前值，切回手动仍校验精度。 |
| R28 | [Web](../../aio-life-front/apps/web-antd/src/api/core/goal-progress.ts) 与 [移动端](../../aio-life-mobile/src/services/goal-progress.ts)的 GraphQL 目标未达标却显示 100% | `gte` 的 199/200 显示 99%，200/200 显示 100%。`gt` 恰等于门槛仍为 99%。与后端预览一致。 |
| F29 / R23 | [收支写入](../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java)与[分类删除](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/UserDictDataServiceImpl.java)未统一检查类型、归属及历史引用 | 错误类型、他人分类、已删分类不能新选。引用中不可删除，已停用项只改备注仍保留历史名称。 |
| R22 | [系统字典类型](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/SysDictServiceImpl.java)可在仍有明细时删除 | 禁止删除有引用的类型。先删类型再保存或移入明细均拒绝，并发时不留孤立行。 |
| R19 | [移动管理字典](../../aio-life-mobile/src/pages/admin/index.uvue)跨页排序后按去重数量推页会漏项 | 40 项每页 20，首项移至末尾，重新对齐受影响页，最终取得 40 个唯一 ID 并停止。 |
| R16 | [Web 闪念编辑](../../aio-life-front/apps/web-antd/src/views/my-hub/think/ThinkModal.vue)只切换固定也提交正文和备注 | 另一端刚编辑正文，旧表单只改固定状态。回读保留正文、备注、内容时间。 |
| R17 | [手机衣橱分类改名](../../aio-life-mobile/src/pages/goods/services/wardrobe/contract.ts)附带旧父级和图标 | Web 已移动或换图，手机改名后保持新父级和图标，主动移到根级才传空。 |
| R18 | [移动新建设备](../../aio-life-mobile/src/pages/goods/device-edit.uvue)加载选项时切后台，返回后可能只有空表单选项 | 深链进入，类型加载中离开，回来补取选项并保留输入。失败可重试。 |
| F21 | [文件访问](../../aio-life-server/src/main/java/top/aiolife/record/service/FileAccessService.java)把临时存储不可用返回为 404 | 缺失返回 404，依赖故障可重试，已开始传输的中断独立记录，不泄露存储详情。 |
| F22 | [移动导出](../../aio-life-mobile/src/pages/data-export/index.uvue)删除成功后旧列表仍可下载 | 删除第 22 条并让旧刷新迟到，当前列表移除下载入口，其他页保持正确。 |
| F24 | [衣柜上传取消](../../aio-life-mobile/src/pages/goods/services/wardrobe/photo.ts)清理失败提示自动回收，实际没有该任务 | 失败如实提示，可重试清理本人的未绑定附件，不删除已绑定或其他账号文件。 |
| F54 | [GitHub 贡献](../../aio-life-server/src/main/java/top/aiolife/record/service/CodingPlatformService.java)只取前 100 人且[首屏请求](../../aio-life-front/apps/web-antd/src/views/coding/github/index.vue)串行 | 当前用户排第 101 时仍能查到贡献，缺失与零分开显示，记录首屏请求次数。 |
| F57 / R29 | [Query 预检](../../aio-life-query/src/main/java/top/aiolife/query/QueryCompiler.java)未验证 BIGINT 文本及范围 | 主表与关联 ID 的非法值在预检和执行均报参数错误。合法长 ID、复合文本 ID 保留原值。 |
| F58 | [业务端签发的短期凭据](../../aio-life-server/src/main/java/top/aiolife/sso/query/QueryAccessController.java)与[默认 Query 鉴权](../../aio-life-query/src/main/java/top/aiolife/query/AccessClient.java)不一致 | 统一公开协议和默认入口，验证实际签发、执行、过期、撤销，保留登录态和 API Key 行为。 |
| R30 | [Web](../../aio-life-front/apps/web-antd/src/views/data-query/workbench/visual-query.ts) 和 [Query](../../aio-life-query/src/main/java/top/aiolife/query/QueryCompiler.java)用单笔限制过滤月收入合计 | 按月汇总样例覆盖 `-10.00`、`120000000.00`，两端一致，超精度仍拒绝。 |
| F59 | [插件切换分 P](../../aio-life-chrome-plugin/bilibili/content.js)旧上报覆盖新进度 | 第 1 P 未就绪，切第 2 P 并记录 110 秒，迟到的旧零秒事件不能覆盖新进度。 |
| F60 | [插件编辑生活用品](../../aio-life-chrome-plugin/capture/background.js)补全并回写旧字段 | 读取后另一端把位置从 A 改 B，插件只改名称，回读仍为 B。 |
| F61 | [插件自定义地址](../../aio-life-chrome-plugin/shared/config.js)允许手动令牌走远程 HTTP | 非回环明文地址在请求前拒绝附带令牌，验证 HTTPS、回环开发地址和切换地址。 |

## P2 · 性能与资源

这些项按真实数据量和调用次数排期。历史样本用于构造对照，不能直接推算线上耗时。

| 编号 | 需要处理 | 验收用例 |
| --- | --- | --- |
| F23 | [荣誉列表](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/HonorRecordServiceImpl.java)仍逐条查附件。Web 预览失败已不阻塞列表 | 对比 1 条与 100 条，批量取得附件与对象信息，验证归属、顺序与无图记录。 |
| F53 | [移动 H5 设备图片](../../aio-life-mobile/src/pages/goods/devices.uvue)筛选后旧 Blob URL 留到卸载 | 连续四轮各 30 条不同设备，淘汰不再引用的图片，迟到下载也释放，保留仍在使用的预览。 |
| F64 | [导出目录](../../aio-life-server/src/main/java/top/aiolife/export/service/ExportApplicationService.java)重复读取同一用户和菜单授权 | 多数据集共用本次请求的权限快照，比较授权查询次数。下一次请求撤权立即生效。 |
| F65 | [反馈分页](../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java)逐行查用户、附件和评论数 | 满页与单条对比 Mapper 调用次数，检查多附件、无评论和无权限场景。 |
| F66 / R33 | [目标列表](../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycleService.java)逐条件重复读取视图、权限并聚合 | 20 个目标各 3 条条件，对比相同和不同范围，减少重复调用，结果与撤权行为不变。 |
| F67 | [稀疏运动趋势](../../aio-life-server/src/main/java/top/aiolife/record/mapper/IExerciseRecordMapper.java)按项目重复扫描历史 | 隔离库中混入高频记录与 10 个稀疏项目，对比执行计划、扫描行数及各项目最近五次结果。 |
| F68 | [衣柜分类写锁](../../aio-life-server/src/main/java/top/aiolife/wardrobe/mapper/WardrobeCategoryMapper.java)阻塞无关用户 | 两个用户同时改各自私有分类应互不阻塞，共享分类与层级约束仍有效。 |
| R31 | [顶部通知](../../aio-life-front/apps/web-antd/src/layouts/useHeaderNotifications.ts)相同发送人并行请求头像 | 20 条同发送人消息冷启动只请求一次，失败可重试，换号清缓存。 |
| R32 | [批量删支出](../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java)逐 ID 取锁 | 200 个不同 ID 用有序批量锁，验证归属、与设备绑定的锁顺序和失败回滚。 |
| R34 | [飞书首次配置](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java)串行查可见人员详情，保存后页面重查 | 模拟 100 人，比较保存和打开选择器的请求数、首屏等待及绑定结果。 |
| R35 | [月收入查询](../../aio-life-query/src/main/resources/sql/income-month.sql)仅在聚合外层按月份过滤 | 对比原始日期范围下推前后的执行计划与结果，覆盖非月首边界、跨年和不同数据分布。 |

## P3 · 契约生成

| 编号 | 需要处理 | 验收用例 |
| --- | --- | --- |
| F62 | [生成器](../../scripts/generate-api-contracts.py)将常量路由解析为空，生成和检查会一起漏报 | 独立断言真实路径非空且同方法不重复，隐藏路由不进入公开契约。 |
| R36 | [时迹范围查询](../../aio-life-server/src/main/java/top/aiolife/record/api/TimeRecordController.java)格式化接口的日期白名单为空，普通接口暴露无效分页 | 两端 `pickQuery` 保留起止日期，缺日期后端拒绝，完整范围查询不暴露未实现的分页。 |

## 早期记录与环境核实

以下不计入 12 月 26 日两轮评审的数量。9 月的复用评估中仍有三处实现差异，需分别确定业务口径或安排回归。

| 范围 | 当前差异与复核方式 |
| --- | --- |
| B 站视频 | [REST 统计](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/BVideoServiceImpl.java)直接相减，[MCP](../../aio-life-server/src/main/java/top/aiolife/record/mcp/BVideoMcpTools.java)将剩余秒数下限设为零。普通新增与标记为已完成时补齐时长的逻辑也不同。用总时长 100 秒、已看 110 秒和未填已看时长分别比对。 |
| GitHub 卡片 | [修改平台绑定](../../aio-life-server/src/main/java/top/aiolife/record/service/impl/UserThirdPartyAccountServiceImpl.java)只按原平台清缓存。先缓存 GitHub 不可见，再把允许切换的其他平台改为有效 GitHub 绑定，核对[卡片可见性](../../aio-life-server/src/main/java/top/aiolife/record/provider/impl/GithubCardProvider.java)是否立即更新。 |
| 微信读书 | [首页](../../aio-life-server/src/main/java/top/aiolife/record/client/WeReadClient.java)和[同步](../../aio-life-server/src/main/java/top/aiolife/record/weread/WereadClient.java)仍各自封装同一网关的阅读明细请求。对比 401、429、超时和上游错误脱敏，统一公共请求逻辑时保留同步游标与卡片缓存差异。 |

另有部署、历史数据与性能核实项。

- 7 月、10 月的[跨域来源](../../aio-life-server/src/main/java/top/aiolife/config/CorsConfig.java)与[登录 Cookie](../../aio-life-server/src/main/java/top/aiolife/sso/service/LoginSessionService.java)仍需结合部署核实。检查携带凭据时是否只放行受信来源，并检查代理最终返回的 Cookie 属性。核对 [Web 生产统计脚本](../../aio-life-front/apps/web-antd/index.html)是否仍需加载，检查实际页面的 CSP 与响应头。
- 分环境核实历史固定密码账号、密钥轮换、旧日志保留与存量密文处理。核对[支付宝退款迁移](../../aio-life-server/sql/migrations/V20261226_02__expense_alipay_refund_ids.sql)和无批次历史退款，新请求去重不会自动修复旧账。
- 11 月 12 日的[执行记录](2026-11-12-database-design/README.md)中，两次时迹计数相差 8 条。若要核实须查当时的备份与统计口径，不能直接推断丢失记录。
- Query [同步审计](../../aio-life-query/src/main/java/top/aiolife/query/QueryAudit.java)保留落盘保证，先测目标卷锁等待与 P95。其他字段、日志保留和索引决策见[数据库待确认事项](../../aio-life-server/docs/数据库设计审查与字段规范.md#待确认事项)。
- [目标原型用例](2026-12-19-goal-progress-v5/README.md)保留候选设计。移动端平台差异见[迁移核查目录](../mobile-migration/README.md)。

## 维护与追溯

处理完成后从上表移除已解决的行为，保留所属仓库的回归测试。部分修复写清剩余条件。复核时从主仓查阅清理前版本，例如 `git show 0508ab9:docs/reviews/2026-12-26-project-code-review/findings.md`。11 月 25 日、12 月 5 日及 12 月 12 日的逐项对照在同一版本的 `2026-12-26-project-code-review/verification.md`，晚间复审原文见 `2026-12-26-frontend-backend-review/README.md`。子仓库代码链接需本地检出对应仓库。
