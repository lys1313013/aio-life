# AIO Life 前后端代码复审 · 2026-12-26 晚

> **后续修复进展**　2026-12-26 在本地工作树处理了 R01、R02、R04、R06、R08、R09、R10，尚未部署。下文保留修复前的评审和复现记录。R03、R05、R07 不在本轮修复范围内。
>
> 管理员编辑和密码库改为按字段提交，登录密码与二级密码分别校验旧值。时迹完整替换明细须回传原版本。支付宝导入按退款单号去重，已有库先执行[退款批次迁移](../../../aio-life-server/sql/migrations/V20261226_02__expense_alipay_refund_ids.sql)，再同步更新后端、Web 与移动端，详见[接口规范](../../API参数规范.md#业务更新字段语义)。设备编辑页切后台保留写入等待。飞书在发送前逐条核对并领取任务，已提交到外部的请求无法撤回。

## 修复前的评审结论

**建议先修复 10 项 P1，再发布受影响功能。** 最优先的是管理员角色被旧表单恢复、密码相关写入互相覆盖、账目重复冲减和时迹明细丢失。这些路径可以返回成功，用户却得到错误数据。隔离验证中未触及真实账号或业务库，没有证据表明生产环境已发生事故。

| 优先级 | 数量 | 处理建议 |
| --- | ---: | --- |
| P1 | 10 | 涉及权限状态、重要数据覆盖、误删、重复写入或已取消的外部投递。先修复并按真实写入结果回归。 |
| P2 | 25 | 明确的错误状态、参数边界或随数据量放大的成本。优先处理身份切换、失效引用和错误结果。 |
| P3 | 1 | 生成器与接口语义不一致。当前未找到直接使用格式化日期接口的业务页面。 |

[11 个异常复现与专项测试记录](verification.md) · [前次报告](../2026-12-26-project-code-review/README.md)

主审与 9 个子智能体按当前工作树交叉核对主仓库契约脚本、业务后端、Web、移动端及独立 Query，包含未提交修改。采用风险抽查，未逐行覆盖所有模块，未评审浏览器插件和部署链路。编号为本次复审所用，不能与前次问题数量相加。

## 架构判断与整改顺序

1. **先收窄更新范围。** 现有接口已区分省略与清空，但部分页面会把打开时的整份数据交回后端，个别服务也用完整实体回写。R01、R02、R07、R08、R16、R17 应先做字段差异提交和定向写入。R04 的全量替换及敏感字段并发修改还需要版本校验。锁只控制写入顺序，无法判断用户是否看过新版本。
2. **让后端保证业务规则。** 退款需要稳定的退款批次标识，时迹和运动需要一致的改期、删除规则，关联对象写入与删除需要共同的事务保护。R05、R06、R14、R20、R22、R23 都不能只靠页面检查维持一致性。
3. **区分读请求、写回执和待投递任务的生命周期。** 页面进入后台可丢弃过期查询，写请求需保留处理结果。切换账号时旧请求不得再改变新账号状态。出队投递前核对当前状态，见 R09–R12、R15、R18。
4. **用结果验收接口与性能。** 生成文件与生成器一致时也可能同时遗漏参数。对 R26–R36 应独立断言实际请求、最终状态、查询次数和执行计划。已有分层检查通过，本轮优先处理以上可验证的问题。

## 前次重点问题的复核

- 旧报告 F01 的顶部通知已改为按会话隔离，本次 3 项相关测试通过。F02 已按当前管理员角色过滤，本轮隔离测试覆盖撤权、名单变更和重试。两项均不沿用旧版阻断结论，未重新跑完整浏览器换号。
- F03 已校验接收人快照，但同一批次内取消再重绑仍有 R10。F14 的相同新增请求重试已有去重，F15 的编辑覆盖仍见 R08。F25、F35、F36、F57、F66 分别对应 R07、R05、R14、R29、R33。
- 本次另行复现了 R01、R03、R04、R06、R09、R20 等场景。“本次发现”不表示本次未提交改动引入。其余未列出的旧项状态不作推断。

## P1　优先处理的 10 项

### R01　管理员只改昵称，也可能恢复已撤销的角色

两名管理员同时打开同一用户。甲将角色从管理员改为普通用户，乙仍在旧窗口修改昵称。Web 只对比了邮箱，发送的 `role` 和 `username` 仍是旧值。服务端把这些字段当作有意更改，重新写入。[用户表单 L100](../../../aio-life-front/apps/web-antd/src/views/system/user/form-modal.vue#L100) · [管理端更新 L53](../../../aio-life-server/src/main/java/top/aiolife/sso/api/UserCenterController.java#L53) · [用户写入 L216](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L216)

**改法与验收**　编辑时保存独立初始值，按差异提交。角色变更单独比对预期版本。用两名管理员交错保存，最终应同时保留新昵称和降权结果。

### R02　登录密码和二级密码更新会回写同一用户的旧字段

两条路径均先读完整用户，验证并计算新值后调用 `updateById`。实体对用户名和邮箱禁止普通更新，角色和两种密码仍可写。并发修改时，后提交者可能恢复另一种密码的旧值或撤销期间的角色调整。此处仅指普通改密和设置二级密码。[登录改密 L250](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L250) · [二级改密 L497](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L497) · [可更新字段 L42](../../../aio-life-server/src/main/java/top/aiolife/sso/pojo/entity/UserEntity.java#L42)

**改法与验收**　每条路径仅更新对应密码与审计字段，校验当前版本或在事务内读取最新状态。双会话交错改密和调整角色，应保留所有独立修改。隔离库已复现 Mapper 旧字段回写，未实测双线程改密。

### R03　Web 只改时迹标题可能清空原描述

日列表没有描述，编辑器先用列表行初始化空字符串，详情稍后返回时，同 ID 分支同步了标题和运动明细，遗漏了描述。保存时父组件拿空字符串与完整详情比较，发出 `description: null`。[列表投影 L28](../../../aio-life-server/src/main/java/top/aiolife/record/service/TimeRecordDayCache.java#L28) · [打开与补详情 L153](../../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeTrackerModal.vue#L153) · [同 ID 同步 L367](../../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeSlotEditForm.vue#L367) · [差异提交 L285](../../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeTrackerModal.vue#L285) · [清空字段 L384](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L384)

**改法与验收**　等完整详情到达再初始化编辑表单，或对未编辑字段补值。用延迟详情验证只改标题时请求省略描述，用户主动清空才发 `null`。

### R04　旧时迹草稿会删除另一端刚新增的运动组

两端都读到运动组 A。手机新增 B 并保存，Web 再改 A 的次数。Web 保存前只刷新时间占用，仍提交仅含 A 的全量明细。服务端拿到父记录锁后，将当前库中未出现在请求里的 B 逻辑删除。[客户端提交 L267](../../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeTrackerModal.vue#L267) · [锁定父记录 L361](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L361) · [收集旧明细 L469](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L469) · [删除剩余项 L533](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L533)

**改法与验收**　全量替换需带读取时的版本，所有明细变动更新该版本。也可明确传新增、修改和删除的 ID。重放上述顺序，保留 B 或提示冲突并保留草稿，显式删除 B 仍应生效。

### R05　运动单独改期后，删除原时迹仍会删掉它

从运动页把关联明细改到次日，服务端只修改运动日期，保留原 `timeRecordId`。按条或按日删除原时迹时，仍按关联 ID 删除明细。[Web 编辑 L112](../../../aio-life-front/apps/web-antd/src/views/my-hub/exercise/form-drawer.vue#L112) · [移动编辑 L345](../../../aio-life-mobile/src/pages/records/exercise.uvue#L345) · [运动更新 L233](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExerciseRecordServiceImpl.java#L233) · [时迹删除 L554](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L554)

**改法与验收**　建议关联运动随时迹改期，单独改期由后端拒绝并在前端引导。若业务需要拆出，应增加明确的解除关联动作。验证独立运动、随时迹改期、原日期整日删除。

### R06　重叠导入支付宝账单会重复冲减同一退款

一月原交易 `T001` 支出 100 元，二月退款 `T001_A` 为 30 元。两月一起导入得到 `T001 = 70`，折叠时丢掉退款批次号。再导入二月单月账单得到 `T001_A = -30`。两次的交易号不同，唯一索引允许两条同时存在，合计只有 **40 元**。[退款折叠 L213](../../../aio-life-front/apps/web-antd/src/views/my-hub/expense/importParser.ts#L213) · [预览提交 L704](../../../aio-life-front/apps/web-antd/src/views/my-hub/expense/import.vue#L704) · [批量查重 L80](../../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java#L80) · [唯一索引 L2022](../../../aio-life-server/sql/migrations/V20261110_01__postgresql_schema.sql#L2022)

**改法与验收**　保留每一笔退款的来源、原交易号和退款批次号，按用户和来源在同一事务内去重或核销。两种导入顺序都应只冲减一次，累计为 70 元。另测多次部分退款与重复批次。

### R07　修改收支备注会覆盖另一端已保存的金额

Web 支出表单仅在标签变化时删除未修改的金额等字段，收入表单总会发金额、日期和类型。旧窗口只改备注，仍可把另一端登记的退款 30 元改回 0，记账金额从 70 元改回 100 元。[支出表单 L319](../../../aio-life-front/apps/web-antd/src/components/finance-entry/ExpenseFormModal.vue#L319) · [收入表单 L142](../../../aio-life-front/apps/web-antd/src/components/finance-entry/IncomeFormModal.vue#L142) · [支出写入 L136](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExpenseServiceImpl.java#L136) · [收入写入 L106](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/IncomeServiceImpl.java#L106)

**改法与验收**　统一按规范化初值计算差异，保留明确的 `0`、`null` 和空集合。回归两端分别改金额与备注，含未改标签、只改标签、主动清零。数据库复验覆盖支出，收入核对到请求和服务代码。

### R08　密码库只改标题也会覆盖另一端的新密码

两端编辑时都会重新生成并提交密码和备注密文，还会回写收藏等字段。服务端只对比稳定的记录标识 `salt`，没有比较读取版本。同一条记录即使已经换过密码，旧窗口仍能把旧内容写回。[Web 保存 L167](../../../aio-life-front/apps/web-antd/src/views/password-manager/PasswordModal.vue#L167) · [移动保存 L311](../../../aio-life-mobile/src/pages/vault/index.uvue#L311) · [记录校验与更新 L86](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/PasswordVaultServiceImpl.java#L86)

**改法与验收**　标题、分类等元数据只提交变更项。敏感字段更新需校验记录版本，发生冲突时保留用户本次输入并提示重新核对。双端先改密码再改标题，最终用合成样例确认仍能读到新密码。新增重试去重另有覆盖。

### R09　移动端新建设备切后台后可重复保存

原 POST 发出后切后台，`scope.wait` 取消页面等待，`finally` 释放保存状态，服务端仍可完成首次新增。回到原页再次保存可触发第二个 POST，每次创建都会分配新 ID。[设备保存 L155](../../../aio-life-mobile/src/pages/goods/device-edit.uvue#L155) · [页面等待 L15](../../../aio-life-mobile/src/services/records/page-scope.ts#L15) · [服务端新增 L107](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/DeviceServiceImpl.java#L107)

**改法与验收**　沿用已有的 [waitWrite L26](../../../aio-life-mobile/src/services/records/page-scope.ts#L26)，恢复原会话后只消费一次回执。回执可能丢失时再加服务端幂等标识。模拟慢响应后切后台、返回和换号，成功只产生一条设备，失败可重试。页面脚本模拟观察到两次提交，隔离服务两次请求生成两条记录，未实测真机。

### R10　飞书已取消的待发消息仍可能被发送

重试任务先把最多 50 条记录读到内存。若处理第一条期间第二条的用户解绑后又绑回同一接收人，数据库已将第二条标记为取消，内存副本却能通过配置匹配。发送后按 ID 回写还可能覆盖取消状态。[取消待投递 L199](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java#L199) · [批量读取与发送 L423](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java#L423) · [结果回写 L496](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java#L496) · [绑定约定 L57](../../../docs/飞书通知渠道方案.md#L57)

**改法与验收**　发出前按待发状态和绑定版本原子领取，回写须匹配该次领取。用首条发送回调触发后一条解绑重绑，后一条应保持取消，外部发送器调用次数为零。此场景是同一接收人重新绑定，未发现改投其他账号的证据。

## P2　身份、数据完整性和异步状态

下表的“模拟”指执行实际代码并替换网络、平台或外部依赖。“源码”表示沿调用链核对，没有运行对应操作。

| 编号 | 触发条件与影响 | 代码证据 | 建议与验收 |
| --- | --- | --- | --- |
| R11 | 旧会话的 401 晚于新账号登录返回，会清空新令牌并再次打开登录框。 | 模拟 · [认证拦截器 L61](../../../aio-life-front/packages/effects/request/src/request-client/preset-interceptors.ts#L61) · [重认证 L50](../../../aio-life-front/apps/web-antd/src/api/request.ts#L50) | 请求携带本地会话版本，仅当前版本可触发重新认证。覆盖旧、当前及并发 401。 |
| R12 | 过期弹窗从 A 切换到 B 后更新了用户与权限码，但旧菜单、动态路由仍在，守卫因 `isAccessChecked` 跳过重建。仅确认客户端错配。 | 模拟 · [登录 L72](../../../aio-life-front/apps/web-antd/src/store/auth.ts#L72) · [路由守卫 L99](../../../aio-life-front/apps/web-antd/src/router/guard.ts#L99) | 身份变化时重置菜单、路由和标签页，重新获取 B 的可见菜单后再显示。分别测试换号和原账号续登。 |
| R13 | 未预期异常的日志已脱敏，响应却直接返回异常原文。GitHub 绑定凭据格式错误导致构建请求头失败时，内部异常可能带上头值。未观察到跨账号读取。 | 源码与本地 JDK 21 行为核对 · [请求构建 L69](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GithubServiceImpl.java#L69) · [异常处理 L71](../../../aio-life-server/src/main/java/top/aiolife/core/exception/ExceptionHandle.java#L71) | 未知错误返回固定文案和追踪标识，明确的业务错误单独处理。用合成占位值断言响应和日志不回显输入。 |
| R14 | 父目标缺少有效性、本人归属和环检查，删除父项也未处置子项。MCP 聚合只按父 ID 过滤，异常关联会把其他账号的子项计入个数和完成数。 | 源码 · [目标写入 L64](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GoalServiceImpl.java#L64) · [父级更新 L125](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GoalServiceImpl.java#L125) · [删除 L190](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GoalServiceImpl.java#L190) · [聚合 L78](../../../aio-life-server/src/main/java/top/aiolife/record/mcp/GoalMcpTools.java#L78) | 在现有用户写锁下校验整条父链，统计增加用户条件，明确父项删除规则。验证两账号、已删除父项、自环和多级环。 |
| R15 | 反馈追加评论或管理员回复时，截图未上传完就发送。发送只快照已有文件 ID，随后卸载上传组件，迟到的截图丢失。 | 模拟 · [上传 L136](../../../aio-life-front/apps/web-antd/src/components/ImageUpload.vue#L136) · [发送 L67](../../../aio-life-front/apps/web-antd/src/composables/use-feedback-detail.ts#L67) · [用户端 L471](../../../aio-life-front/apps/web-antd/src/views/my-hub/feedback/index.vue#L471) · [管理端 L384](../../../aio-life-front/apps/web-antd/src/views/system/feedback/index.vue#L384) | 按草稿记录待完成上传数，按钮和发送函数都校验。验证粘贴图片后立即发送、上传失败和切换工单。 |
| R16 | 闪念在编辑器里只切换固定状态仍提交正文和备注，会重写内容时间，并可能覆盖另一端新正文。 | 请求模拟 · [表单 L114](../../../aio-life-front/apps/web-antd/src/views/my-hub/think/ThinkModal.vue#L114) · [排序与写入 L40](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ThoughtServiceImpl.java#L40) | 只发送固定字段，核对正文、备注及内容时间均保留。 |
| R17 | 手机只重命名衣橱分类也发送旧 `parentId` 和图标，能撤销 Web 刚完成的迁移或换图。 | 模拟 · [手机组包 L41](../../../aio-life-mobile/src/pages/goods/services/wardrobe/contract.ts#L41) · [服务端 L224](../../../aio-life-server/src/main/java/top/aiolife/wardrobe/service/impl/WardrobeCategoryServiceImpl.java#L224) | 参照 [Web 差异计算 L26](../../../aio-life-front/apps/web-antd/src/views/wardrobe/categories/category-edit.ts#L26)，不发送未改字段。另测移至根级时显式传空。 |
| R18 | 深链新建设备时先建表单。选项请求中切后台，取消错误被忽略，返回时已有表单又跳过加载，类型和状态可一直为空。 | 模拟 · [加载 L84](../../../aio-life-mobile/src/pages/goods/device-edit.uvue#L84) · [恢复 L194](../../../aio-life-mobile/src/pages/goods/device-edit.uvue#L194) | 独立维护选项是否就绪，恢复补查且保留已填信息。失败提供重试。 |
| R19 | 移动管理端 40 条字典每页 20 条。把首条排序改到末尾，局部排序后按去重数推页，实测请求页为 `1,2,2,2,2`，停在 39 条，漏原第 21 条。 | 模拟 · [推页 L270](../../../aio-life-mobile/src/pages/admin/index.uvue#L270) · [保存 L387](../../../aio-life-mobile/src/pages/admin/index.uvue#L387) · [服务端排序 L243](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/UserDictDataServiceImpl.java#L243) | 排序跨页时从受影响的最早页重新对齐，区分已请求页与已显示条数。检查完整 40 个唯一 ID 和停止条件。 |
| R20 | 两端都通过空档检查后，后端只验证单条起止范围。闭区间 `[120,128]` 和 `[128,135]` 均可保存，第 128 分钟被重复计算。 | 隔离库 · [Web 预查 L268](../../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeTrackerModal.vue#L268) · [新增 L310](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L310) · [校验 L442](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L442) | 按用户、日期串行核对相交区间，编辑排除自身。验证共享端点被拒，第二段从 129 开始可保存，改期也生效。 |
| R21 | 运动汇总先查日期再查聚合。间隙内删除或移走当天最后一条，日期仍在，分组不存在，取 `keySet()` 或 `size()` 可能空指针。 | 源码 · [两次查询与取值 L103](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExerciseRecordServiceImpl.java#L103) | 用同一条查询或一致快照完成按日分页和聚合，补日期有值、聚合为空的测试，核对游标连续性。 |
| R22 | 普通系统字典类型仍有明细时可删除，新增或移入明细缺少目标类型校验。按类型码查询会丢失这些记录，重建同码类型也不会恢复原 ID。 | 源码 · [新增与修改 L80](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/SysDictServiceImpl.java#L80) · [删除 L171](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/SysDictServiceImpl.java#L171) · [列表关联 L19](../../../aio-life-server/src/main/java/top/aiolife/record/mapper/ISysDictDataMapper.java#L19) | 写明细和删类型共用类型行锁，拒绝删除仍有引用的类型。双窗口验证先删后保存。 |
| R23 | 账目新增和改选缺少收支分类有效性检查，删除已被使用的私人分类也未检查收支引用，历史账目可能只显示 ID 或未命名分类。 | 源码 · [支出 L48](../../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java#L48) · [收入 L87](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/IncomeServiceImpl.java#L87) · [删除检查 L363](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/UserDictDataServiceImpl.java#L363) | 校验分类所属、类型及启用状态，与删除共用锁。已有引用可停用，历史账目应保留名称。 |
| R24 | 飞书获取令牌时遇到 429 或 5xx，非成功响应抛出的异常被归为永久配置错误，通知直接失败。 | 源码 · [令牌 L235](../../../aio-life-server/src/main/java/top/aiolife/record/notification/FeishuAppClient.java#L235) · [异常分类 L158](../../../aio-life-server/src/main/java/top/aiolife/record/notification/FeishuAppClient.java#L158) · [重试判定 L481](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java#L481) | 区分临时故障和无效凭据，模拟 429、503 进入退避重试，无效配置停止。 |
| R25 | 活跃时间同步对逐条和整批异常都只写警告。手动任务全失败仍可能显示成功，自动调度也收不到失败信号。满批还会逐个更新、逐个确认。 | 源码 · [同步 L34](../../../aio-life-server/src/main/java/top/aiolife/sso/autotask/UserLastActiveSyncTask.java#L34) · [执行记录 L78](../../../aio-life-server/src/main/java/top/aiolife/scheduling/service/ScheduledJobExecutionService.java#L78) | 成功项才确认，保留失败项并汇总报告。覆盖局部失败、全失败、重试期间又有新活跃时间。 |

## P2　目标、接口参数与返回值

| 编号 | 触发条件与影响 | 代码证据 | 建议与验收 |
| --- | --- | --- | --- |
| R26 | 12 月 26 日将持续多周的目标结束日提前到 12 月 20 日，周要求从 10 改为 20。列表按新规则处理，详情按旧修订回放，12 月 14 至 20 日同一周可出现两种要求。 | 源码推演 · [修订边界 L38](../../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycleLog.java#L38) · [日期截断 L75](../../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycle.java#L75) · [列表与详情 L119](../../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycleService.java#L119) | 先确定展示日期，再按该日期统一选择规则。回归提前结束与修改要求同时发生，比较同一周期的目标值和进度。 |
| R27 | 移动端将统计视图切换至 GraphQL，旧均值 `9.995`、`10.004` 仍参与两位小数校验，预览和保存被拒。通过校验后该字段本来就会被删除。 | 纯函数复现 · [统计精度 L145](../../../aio-life-server/src/main/java/top/aiolife/statistics/service/StatisticQueryService.java#L145) · [切换来源 L47](../../../aio-life-mobile/src/pages/tasks/services/goal-editor.ts#L47) · [校验顺序 L24](../../../aio-life-mobile/src/services/records/contracts.ts#L24) | 校验前移除不属于该来源的计算值，仅手动当前值走小数位校验。回归两种精度及切回手动模式。 |
| R28 | GraphQL 目标按大于等于判断，完成 199/200 时，Web 和移动端列表都显示进行中、100%，后端预览为 99%。 | 两端纯函数复现 · [Web L27](../../../aio-life-front/apps/web-antd/src/api/core/goal-progress.ts#L27) · [移动 L11](../../../aio-life-mobile/src/services/goal-progress.ts#L11) · [服务端 L17](../../../aio-life-server/src/main/java/top/aiolife/record/service/ProgressMeasure.java#L17) | 未达标时统一封顶 99%。验证 `gte` 低于、等于目标，以及 `gt` 恰等于目标。 |
| R29 | Query 预检接受非整数或超范围的字符串 ID，执行 SQL 时却要转为 `bigint`。主表和关联字段均受影响。 | 编译及 SQL 生成复现 · [参数检查 L199](../../../aio-life-query/src/main/java/top/aiolife/query/QueryCompiler.java#L199) · [生成 SQL L136](../../../aio-life-query/src/main/java/top/aiolife/query/mapper/QuerySql.java#L136) | 根据字段 `sqlType` 校验十进制文本和范围。保留大于 JS 安全整数的合法字符串和复合文本 ID，预检与执行返回相同参数错误。未实测 HTTP 返回码。 |
| R30 | 月收入按同一类型求和，单笔允许负值，合计可能超过八位整数。Web 和 Query 都会拒绝按 `-10.00`、`120000000.00` 筛选，后者可由两笔 6000 万产生。 | Web 函数和 Query 编译复现 · [收入校验 L20](../../../aio-life-server/src/main/java/top/aiolife/record/pojo/req/IncomeCreateReq.java#L20) · [月汇总 L6](../../../aio-life-query/src/main/resources/sql/income-month.sql#L6) · [Web L94](../../../aio-life-front/apps/web-antd/src/views/data-query/workbench/visual-query.ts#L94) · [Query L193](../../../aio-life-query/src/main/java/top/aiolife/query/QueryCompiler.java#L193) | 按聚合结果的符号、精度定义月额筛选，两端共用边界样例。若业务禁止负收入，需同时统一录入约束。 |

## P2　性能

| 编号 | 实际工作量或测量结论 | 代码证据 | 建议与验收 |
| --- | --- | --- | --- |
| R31 | 同一发送人的 20 条未读消息，冷缓存下模拟观察到 20 次头像信息请求。`Promise.all` 的每个分支都在请求完成后才写缓存。 | [Web 通知 L60](../../../aio-life-front/apps/web-antd/src/layouts/useHeaderNotifications.ts#L60) · [消息字段 L12](../../../aio-life-server/src/main/java/top/aiolife/sso/pojo/vo/MessageVO.java#L12) | 同一会话按发送人复用进行中的 Promise，失败时移除。验证同一人只查一次，换号清空。 |
| R32 | 支出批量删除逐 ID 锁定。200 个不同 ID 对应 200 次锁查询，另有写操作。为源码计数。 | [删除 L173](../../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java#L173) · [现有批量锁 L57](../../../aio-life-server/src/main/java/top/aiolife/record/mapper/IExpenseMapper.java#L57) · [请求上限 L19](../../../aio-life-server/src/main/java/top/aiolife/record/pojo/req/CommonReq.java#L19) | 复用按 ID 排序的批量锁，保留归属过滤。满批验证一次锁查询及与设备绑定并发时的锁顺序。 |
| R33 | 目标列表全量取回再逐目标计算。20 个有效自动周期目标、各 3 个有效条件，会调用 60 次视图读取和 60 次聚合，另有权限检查。为 Mapper 调用推算。 | [列表 L64](../../../aio-life-server/src/main/java/top/aiolife/record/api/GoalController.java#L64) · [逐条件计算 L150](../../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycleService.java#L150) · [视图与聚合 L122](../../../aio-life-server/src/main/java/top/aiolife/statistics/service/StatisticQueryService.java#L122) | 按需分批获取，单请求批量读视图，合并同用户、同范围和同条件的统计。保留实时权限判断，用调用次数及结果一致性验收。 |
| R34 | 飞书首次配置时服务端查询可见名单并串行逐人查详情，保存后 Web 再拉一次。若两次都读取 500 人，详情请求上界为 1,000 次。未请求真实飞书。 | [保存配置 L145](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java#L145) · [逐人查询 L67](../../../aio-life-server/src/main/java/top/aiolife/record/notification/FeishuAppClient.java#L67) · [再次加载 L195](../../../aio-life-front/apps/web-antd/src/views/_core/profile/notification-setting.vue#L195) | 保存只取判断绑定所需数据，选择器分批取昵称。用 100 人模拟名单核对请求次数和首屏等待。 |
| R35 | 单月收入只在外层月份表达式过滤。隔离库 6 万行样本，原计划顺序扫描过滤 59,552 行，补原始日期边界后走索引，两个查询合计相同。 | [派生表 L6](../../../aio-life-query/src/main/resources/sql/income-month.sql#L6) · [拼接过滤 L62](../../../aio-life-query/src/main/java/top/aiolife/query/mapper/QuerySql.java#L62) · [日期索引 L2056](../../../aio-life-server/sql/migrations/V20261110_01__postgresql_schema.sql#L2056) | 为月份条件推导等价原始日期范围并保留外层过滤。验证非月首边界、跨年与不同数据分布，详见验证记录。 |

## P3　生成契约

**R36　时迹日期范围白名单漏掉必填日期，另一路接受无效分页。** 生成器只按 `*Query` 等模式识别对象，遗漏 `@QueryParams TimeRecordDateRangeMcpReq`。实调 Web 的 `pickQuery`，传入两日期得到 `{}`，移动端同样生成空白名单。方法未标 `@Valid`，解析器不会触发日期上的必填校验。普通范围方法有 `page/pageSize`，服务只读 `condition`，第 2 页仍会查完整范围。未找到使用格式化端点的在用页面，故列为契约风险。

按 `@QueryParams` 识别对象并校验，完整范围读取使用专用请求类。测试应独立断言日期字段存在、缺失日期被拒、普通范围不暴露未实现的分页。[生成器 L239](../../../scripts/generate-api-contracts.py#L239) · [两个方法 L66](../../../aio-life-server/src/main/java/top/aiolife/record/api/TimeRecordController.java#L66) · [校验触发 L74](../../../aio-life-server/src/main/java/top/aiolife/core/query/QueryParamsArgumentResolver.java#L74) · [Web 白名单 L3724](../../../aio-life-front/apps/web-antd/src/api/payload.ts#L3724) · [移动白名单 L3724](../../../aio-life-mobile/src/services/api-payload.ts#L3724)
