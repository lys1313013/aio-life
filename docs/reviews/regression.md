# 评审回归用例

[返回待办](README.md) · 2026-12-27 整理。按受影响的行为选择测试。链接指向各仓的可执行用例，表中给出输入和预期结果。列入索引不代表本次执行过所有用例。F23 和 F26 的已处理场景与剩余风险分开维护。

## 账号与通知

| 来源 | 触发与断言 | 回归入口 |
| --- | --- | --- |
| F01 | 过期时立即清空通知。换号后新请求失败、旧头像或标读回执晚到，均不显示旧正文。同一响应混有已读或他人消息也不能为其请求头像。 | [Web 通知](../../aio-life-front/apps/web-antd/src/layouts/useHeaderNotifications.test.ts) |
| F02 | 管理员降权后仍在名单，新增、评论和重试均不给该成员投递，普通用户仍能收到自己反馈的回复。 | [反馈收件人](../../aio-life-server/src/test/java/top/aiolife/feedback/FeedbackRecipientsIntegrationTest.java) |
| F03、R10 | 改绑或关闭渠道后旧消息不投递。同批首条发送期间下一条解绑再绑回，下一条仍取消，过期租约的回执无效。 | [重试与租约](../../aio-life-server/src/test/java/top/aiolife/feedback/FeedbackRecipientsIntegrationTest.java) |
| F04、F05 | 委托和切换身份不能管理密钥。本人生成时仅显示一次，列表脱敏，改备注保留摘要和到期时间。随机源另查 [SecureRandom 调用](../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/ApiKeyServiceImpl.java)，格式断言无法证明随机源。 | [密钥 HTTP](../../aio-life-server/src/test/java/top/aiolife/sso/api/ApiKeyHttpTest.java) |
| R01、F06、R02 | 降权后旧窗口只改昵称不能恢复角色。两种改密各自匹配旧值，保留另一种密码和角色。 | [用户表单](../../aio-life-front/apps/web-antd/src/views/system/user/form-modal.test.ts)、[移动管理](../../aio-life-mobile/tests/admin-contract.test.mjs)、[后端回读](../../aio-life-server/src/test/java/top/aiolife/sso/service/CredentialRevocationTest.java) |
| F09 | 记住账号后重启，普通存储不保留登录密码，旧版密码键清除。 | [移动登录](../../aio-life-mobile/tests/remembered-login.test.mjs) |
| F10、F45 | 微信读书与 GitHub 模拟重定向或上游失败不得返回成功数据。昨晚补读后新明细覆盖早先的零值。真实证书、主机名和超时需独立验证。 | [第三方响应](../../aio-life-server/src/test/java/top/aiolife/record/service/impl/GithubServiceImplTest.java)、[连续阅读](../../aio-life-server/src/test/java/top/aiolife/record/provider/impl/ReadCardProviderTest.java) |
| F46、F47 | 工单 A 草稿和图片不发往 B，旧详情和发送完成也不覆盖 B。管理员分页传入关键词、类型和状态后均绑定到查询条件。 | [Web 草稿](../../aio-life-front/apps/web-antd/src/composables/use-feedback-detail.test.ts)、[HTTP 参数](../../aio-life-server/src/test/java/top/aiolife/core/query/QueryHttpContractTest.java) |
| F63 | 默认 200 条一批，只有一个待同步用户时仅更新和确认一次。单条写失败留待重试，其他用户正常确认。 | [活跃同步](../../aio-life-server/src/test/java/top/aiolife/sso/autotask/UserLastActiveSyncTaskTest.java) |

## 密码库、附件和账本

| 来源 | 触发与断言 | 回归入口 |
| --- | --- | --- |
| F14 | 新增请求成功但丢失回执，重发相同密文只留一行。同一标识不同内容、删除后重放均拒绝。 | [Web 重发](../../aio-life-front/apps/web-antd/src/views/password-manager/PasswordModal.test.ts)、[数据库回读](../../aio-life-server/src/test/java/top/aiolife/record/api/PasswordVaultControllerIntegrationTest.java) |
| F15、R08 | 一端改密码，另一端只改标题时省略密文。修改同一敏感字段时校验原密文，冲突不覆盖新值。 | [后端字段冲突](../../aio-life-server/src/test/java/top/aiolife/record/service/impl/PasswordVaultUpdateTest.java)、[Web 编辑](../../aio-life-front/apps/web-antd/src/views/password-manager/PasswordModal.test.ts)、[移动编辑](../../aio-life-mobile/tests/vault-unlock.test.mjs) |
| F17、F23（页面） | 慢图或预览失败不阻塞荣誉列表。粘贴新图保留旧 ID，明确移除才解绑。 | [图片上传](../../aio-life-front/apps/web-antd/src/components/ImageUpload.test.ts)、[荣誉页面](../../aio-life-front/scripts/e2e/honor-attachments.mjs) |
| F55 | 10 MiB 文件附带表单可抵达模拟上游，11 MiB 文件加表单超过网关总限制返回 413。应用单文件上限单独核对。 | [隔离网关](../../scripts/test-gateway.sh) |
| F26（前后台）、R09 | 无交易号支出带新设备、独立新建设备分别模拟切后台。回执在后台或返回后到达均只发一次，明确失败保留草稿供重试。 | [支出编辑](../../aio-life-mobile/tests/expense-editor-save.test.mjs)、[设备编辑](../../aio-life-mobile/tests/device-editor-save.test.mjs)、[页面生命周期](../../aio-life-mobile/tests/page-scope-lifecycle.test.mjs) |
| R06 | 支出 100、退款 30，合并与单独批次重叠导入只能核销一次。并发同批次只成功一次，已有库升级保留历史金额。 | [Web 解析](../../aio-life-front/apps/web-antd/src/views/my-hub/expense/importParser.test.ts)、[移动导入](../../aio-life-mobile/tests/domains-import.test.mjs)、[支出事务](../../aio-life-server/src/test/java/top/aiolife/database/DeviceExpenseIntegrationTest.java)、[隔离迁移](../../aio-life-server/tools/flyway/src/test/java/top/aiolife/migration/ExpenseAlipayRefundMigrationIT.java) |
| F27、F28 | 两个同名分类金额 30、70，汇总为 100。收支基础分类拒绝空名，历史异常名称不阻断月、年统计。 | [分类合计](../../aio-life-front/apps/web-antd/src/views/my-hub/components/transaction-totals.test.ts)、[字典与统计](../../aio-life-server/src/test/java/top/aiolife/record/service/impl/UserDictDataOverrideLockTest.java) |
| F30 | 收支新增与更新都拒绝 1.005 等超精度值，明示 0 不能丢。 | [后端精度](../../aio-life-server/src/test/java/top/aiolife/record/api/LedgerAmountValidationTest.java)、[Web 表单](../../aio-life-front/apps/web-antd/src/components/finance-entry/FinanceFormPreservation.test.ts)、[移动金额](../../aio-life-mobile/tests/domains-finance.test.mjs) |
| F31、F32 | 批删取消时不写入，确认后才删除。新增和删除后看板与明细一致，控制台参数不含模拟交易备注。 | [支出看板](../../aio-life-front/scripts/e2e/expense-dashboard.mjs) |

## 时迹、运动与目标

| 来源 | 触发与断言 | 回归入口 |
| --- | --- | --- |
| F33 | 删除无引用私人分类或 CBTI 人格后按 ID 重查不可见，原人格图片不再可访问，其他人格保留。 | [分类删除](../../aio-life-server/src/test/java/top/aiolife/record/api/TimeTrackerCategoryControllerIntegrationTest.java)、[人格图片](../../aio-life-server/src/test/java/top/aiolife/record/service/CbtiPersonalityImageIntegrationTest.java) |
| R04 | 手机新增一组后，Web 用旧版本替换或清空运动明细应冲突，父记录不变。只改标题省略明细，显式清空需原版本。 | [持久化](../../aio-life-server/src/test/java/top/aiolife/record/service/impl/TimeRecordExercisePersistenceTest.java)、[Web 草稿](../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeTrackerModal.test.ts)、[移动草稿](../../aio-life-mobile/tests/time-editor-loading.test.mjs) |
| F43 | 未知关联类型、他人或已删除的阅读和影视均拒绝。本人已开始的项目可继续关联，主动清空两个关联字段。 | [时迹回读](../../aio-life-server/src/test/java/top/aiolife/record/api/TimeRecordControllerIntegrationTest.java) |
| F42、F44 | 未来运动不打断连续天数，同日只计一次。个人排序跨页冲突整批回滚，成功后刷新缓存。 | [运动项目](../../aio-life-server/src/test/java/top/aiolife/record/api/ExerciseTypeIntegrationTest.java)、[排序事务](../../aio-life-server/src/test/java/top/aiolife/record/api/ExerciseOrderIntegrationTest.java) |
| F37、F38 | 平均值 9.995 未到 10，10.004 严格超过 10。分组只统计记录数和天数，数量求和或平均须限定单个二级项目。 | [真实聚合](../../aio-life-server/src/test/java/top/aiolife/record/api/StatisticGoalIntegrationTest.java)、[Web 限制](../../aio-life-front/apps/web-antd/src/views/task-center/goal/cycle.test.ts)、[移动限制](../../aio-life-mobile/tests/goal-cycle.test.mjs) |
| F39、F40 | 编辑预览沿用原目标暂停与手动记录且不落库。交换筛选顺序、重复条件或多写小数尾零不能重复计入同一指标。 | [目标预览与保存](../../aio-life-server/src/test/java/top/aiolife/record/api/StatisticGoalIntegrationTest.java) |
| 目标原型 | 三天各记 25+15、10+20、30 分钟。每天累计满 30 分钟有 3 天，单次满 30 分钟只有 1 天。先排除不足 20 分钟的记录，则每日为 25、20、30。 | [正式统计服务](../../aio-life-server/src/test/java/top/aiolife/record/api/StatisticGoalIntegrationTest.java)、[候选口径演算](2026-12-19-goal-progress-v5/README.md) |

## 早期审查保留的用例

| 范围 | 触发与断言 | 回归入口 |
| --- | --- | --- |
| 身份与日志 | 注册与管理员建号按输入保存密码摘要，登录限流在签发前执行。找回密码或删号撤销旧会话，日志不记录凭据、验证码和邮件正文。 | [登录](../../aio-life-server/src/test/java/top/aiolife/sso/wechat/PasswordLoginCompatibilityTest.java)、[撤销](../../aio-life-server/src/test/java/top/aiolife/sso/service/CredentialRevocationTest.java)、[日志](../../aio-life-server/src/test/java/top/aiolife/security/CredentialLoggingTest.java) |
| 密码库 | 损坏封装、错误主密码和不同账号不能解锁，退出或注销后清除内存密钥。 | [Web 密钥](../../aio-life-front/apps/web-antd/src/utils/vault-key.test.ts)、[退出](../../aio-life-front/apps/web-antd/src/store/password-vault-reset.test.ts)、[移动密钥](../../aio-life-mobile/tests/vault-crypto.test.mjs)、[移动解锁](../../aio-life-mobile/tests/vault-unlock.test.mjs) |
| 菜单与写入 | 父子菜单锁变更立即生效，未知工具拒绝。修改他人记录不能触发关联写入，业务记录更新失败不得绑定附件。 | [锁策略](../../aio-life-server/src/test/java/top/aiolife/security/SecondaryLockBoundaryTest.java)、[读取](../../aio-life-server/src/test/java/top/aiolife/sso/service/SecondaryLockMenuResolverTest.java)、[写入归属](../../aio-life-server/src/test/java/top/aiolife/security/PermissionMutationTest.java)、[分类归属](../../aio-life-server/src/test/java/top/aiolife/security/CategoryOwnershipTest.java) |
| 文件 | 伪装内容不按可执行页面预览，未授权请求不读对象，非允许来源封面在下载前拒绝。相同字节分属不同用户，上传回滚不误删。 | [预览](../../aio-life-server/src/test/java/top/aiolife/record/api/FilePreviewSecurityTest.java)、[封面](../../aio-life-server/src/test/java/top/aiolife/record/service/impl/CoverUploadSecurityTest.java)、[共享对象](../../aio-life-server/src/test/java/top/aiolife/record/service/impl/AttachmentServiceImplTest.java) |
| 导出 | 票据仅一次有效且绑定会话、用途和范围。拒绝他人、过期和已撤权下载。回读 Excel 时大 ID 和公式文本保真。 | [票据](../../aio-life-server/src/test/java/top/aiolife/export/ExportAuthorizationTest.java)、[下载](../../aio-life-server/src/test/java/top/aiolife/export/ExportSecurityTest.java)、[文件](../../aio-life-server/src/test/java/top/aiolife/export/ExcelExportWriterTest.java)、[PostgreSQL](../../aio-life-server/src/test/java/top/aiolife/database/PersonalDataExportIntegrationTest.java) |
| 契约 | 未变字段省略，清空、零和 `false` 独立验证。长 ID 往返保留字符串，分页总数允许数字或空。 | [生成器](../../scripts/test_api_contracts.py)、[响应边界](../../aio-life-server/src/test/java/top/aiolife/core/ApiBoundaryContractTest.java)、[Web](../../aio-life-front/apps/web-antd/src/api/parameter-contract.test.ts)、[移动端](../../aio-life-mobile/tests/api-payload.test.mjs) |
| 导航与列表 | 导航保留大 ID 锁标记，旧刷新不复活已删卡面。账单删首条后继续分页不漏项，写入后统计同步，失败可重试。 | [导航](../../aio-life-front/apps/web-antd/src/router/navigation.test.ts)、[卡面](../../aio-life-front/apps/web-antd/src/views/system/bank-card-covers/index.test.ts)、[账单](../../aio-life-mobile/tests/finance-ledger-state.test.mjs) |
| 查询与任务 | Query 目录按一次授权过滤，换账号或撤权后重新判断。删项目保留独立任务，删任务同步处理步骤。 | [目录](../../aio-life-query/src/test/java/top/aiolife/query/LifeDatasetServiceTest.java)、[隔离](../../aio-life-query/tests/QueryIsolationEndToEndTest.java)、[任务](../../aio-life-server/src/test/java/top/aiolife/record/api/TaskControllerIntegrationTest.java)、[并发删除](../../aio-life-server/src/test/java/top/aiolife/database/PostgresqlRegressionIntegrationTest.java) |
| 反馈附件 | 管理员回复保留 UUIDv4，拒绝内部数字 ID。绑定后的图片仅允许有效反馈的参与者和管理员读取。 | [移动回复](../../aio-life-mobile/tests/admin-contract.test.mjs)、[预览授权](../../aio-life-server/src/test/java/top/aiolife/database/PostgresqlRegressionIntegrationTest.java) |
| 内容与消息 | MBTI 换号后旧响应失效，外部文案按文本显示。私信按会话翻页，活动列表批读附件。 | [测评](../../aio-life-front/apps/web-antd/src/views/_core/profile/mbti-setting.test.ts)、[消息](../../aio-life-server/src/test/java/top/aiolife/sso/api/MessageConversationHttpIntegrationTest.java)、[活动](../../aio-life-server/src/test/java/top/aiolife/record/service/EventRecordListAttachmentsTest.java) |
| 阅读统计 | 周月年边界、缺日补零、未绑定、失败重试和加载高度分开验证。 | [服务](../../aio-life-server/src/test/java/top/aiolife/record/service/WereadStatsServiceTest.java)、[Web](../../aio-life-front/apps/web-antd/src/views/dashboard/home/components/WereadStatsCard.test.ts)、[移动 H5](../../aio-life-mobile/tests/e2e/home-weread-stats.spec.js) |
| 京东与衣橱 | 图库只取商品图片，封面按业务类型上传，保留 UUID。衣物清空字段与省略字段分别回读。 | [图库](../../aio-life-chrome-plugin/tests/jd-images.test.js)、[上传](../../aio-life-chrome-plugin/tests/background.test.js)、[移动衣物](../../aio-life-mobile/tests/wardrobe-contract.test.mjs)、[衣物更新](../../aio-life-server/src/test/java/top/aiolife/wardrobe/WardrobeUpdateFieldsTest.java) |
| 数据库 | 已有库增量升级、重复迁移和回滚与空库分别验证。部分唯一索引下重复写入、逻辑删除和导出表登记独立检查。 | [迁移](../../aio-life-server/tools/flyway/src/test/java/top/aiolife/migration/PostgresqlMigrationIT.java)、[真实 SQL](../../aio-life-server/src/test/java/top/aiolife/database/PostgresqlRegressionIntegrationTest.java)、[导出登记](../../aio-life-server/src/test/java/top/aiolife/export/ExportDatasetRegistryTest.java) |

## 运行方式

在所属仓库按改动范围选择。后端先按[隔离验证要求](../../aio-life-server/AGENTS.md#开发与验证)准备临时 PostgreSQL 18、Redis 和专用 MinIO，关闭调度并初始化空库。不能把测试配置当作环境隔离证明。Web 浏览器脚本与移动端 H5 另按各仓说明准备模拟接口。

| 仓库 | 单项示例 |
| --- | --- |
| 后端 | `mvn -B -ntp test -Dtest=StatisticGoalIntegrationTest,FeedbackRecipientsIntegrationTest` |
| Web | `pnpm exec vitest run --dom apps/web-antd/src/layouts/useHeaderNotifications.test.ts` |
| 移动端 | `node --test tests/expense-editor-save.test.mjs tests/device-editor-save.test.mjs` |
| 插件 | `node --test tests/jd-images.test.js tests/background.test.js` |
