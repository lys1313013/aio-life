# AIO Life 评审发现与验收条件

[回到评审报告](README.md) · [按优先级查找](README.md#priority)

编号按主题固定，优先级见各条标题。代码链接指向本次工作区，行号对应 2026-12-26 快照。主仓库 R，后端 B（Java 主代码 S，测试 T），Web F（应用源码 W），移动端 M，独立 Query Q，Chrome 插件 C。子仓库须在本地同级检出，主仓库远程网页不含它们的源码。

模拟和隔离结果只覆盖所列层级。源码确认表示路径成立，未声称线上发生过。各条最后一段均为建议和后续验收条件。

## 账号、通知与凭据

<a id="f01"></a>

### 01 · P0 · 换号后一度显示上个账号的通知正文

**浏览器复现**　模拟 A 打开消息页，提交消息时接口返回 401。在弹窗改登 B，B 的消息接口只返回空列表。点击铃铛，通知请求延迟 4.2 秒时，B 能看到 A 的通知标题和正文，空响应到达后消失。布局将结果写入共享的 notifications，换号没有立即清理，迟到结果也不检查当前身份。主聊天区已重新加载，两次过期时机均未复现旧私信持续可见。

**修复与验收**　令身份切换先清空通知、未读数与头像缓存，所有在途响应按会话代次丢弃。验收同号重登、跨号重登、旧响应迟到与 B 请求失败，全程不显示 A 的内容。

[W · basic.vue 107-159](../../../aio-life-front/apps/web-antd/src/layouts/basic.vue#L107-L159) · [W · basic.vue 179-191](../../../aio-life-front/apps/web-antd/src/layouts/basic.vue#L179-L191) · [W · auth.ts 72-90](../../../aio-life-front/apps/web-antd/src/store/auth.ts#L72-L90) · [F · notification.vue 52-57](../../../aio-life-front/packages/effects/layouts/src/widgets/notification/notification.vue#L52-L57) · [F · notification.vue 122-145](../../../aio-life-front/packages/effects/layouts/src/widgets/notification/notification.vue#L122-L145)

<a id="f02"></a>

### 02 · P0 · 撤销管理员角色后仍收到新反馈

**服务模拟**　接收名单保留已降为 user 的账号 42。以模拟账号 21 提交新反馈，实际服务向 42 调用了站内信发送器，内容含标题及提交者名称，也进入飞书通知逻辑。查看详情要求 admin，发送前只检查账号存在且未删除。

**修复与验收**　名单保存、立即发送和异步出队都按当前精确角色和有效名单核验。双账号撤权后保持原配置，验证新反馈和评论均不再发给前管理员，现任管理员照常收到。

[S · FeedbackAdminController.java 36](../../../aio-life-server/src/main/java/top/aiolife/feedback/api/FeedbackAdminController.java#L36) · [S · FeedbackServiceImpl.java 272-276](../../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java#L272-L276) · [S · FeedbackServiceImpl.java 291-322](../../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java#L291-L322) · [S · SystemNotificationSender.java 29-39](../../../aio-life-server/src/main/java/top/aiolife/record/notification/SystemNotificationSender.java#L29-L39)

<a id="f03"></a>

### 03 · P1 · 飞书待发通知会改投后来绑定的接收人

**服务模拟**　发给 A 的反馈入队后，改绑 B 并关闭反馈渠道。实际重试方法向模拟客户端传入 B，仍含旧标题。载荷没有接收端版本，出队时取最新配置，只有首页提醒重新核对业务偏好。

**修复与验收**　保存接收端版本，改绑时作废旧投递，出队时校验当前渠道及业务偏好。更换应用、解绑重绑、仅关反馈后三类旧消息均不得送出。

[S · NotificationRequest.java 3-10](../../../aio-life-server/src/main/java/top/aiolife/record/notification/NotificationRequest.java#L3-L10) · [S · FeishuNotificationServiceImpl.java 356-383](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java#L356-L383) · [S · FeishuNotificationServiceImpl.java 400-449](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java#L400-L449)

<a id="f04"></a>

### 04 · P1 · 委托凭据管理缺少账号会话限制

**源码确认**　API Key 认证后取得用户身份，密钥列表、生成、修改和删除只接收用户 ID。未另设菜单锁等限制时，短期授权可产生独立期限的密钥，撤销原授权不联动。

**修复与验收**　在凭据管理入口复用账号会话校验，核对历史签发记录。验证账号会话正常管理，委托身份只能执行已授权的业务操作，撤销及时生效。

[S · ApiKeyInterceptor.java 63-67](../../../aio-life-server/src/main/java/top/aiolife/sso/interceptor/ApiKeyInterceptor.java#L63-L67) · [S · ApiKeyController.java 36-63](../../../aio-life-server/src/main/java/top/aiolife/sso/api/ApiKeyController.java#L36-L63) · [S · ApiKeyServiceImpl.java 59-75](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/ApiKeyServiceImpl.java#L59-L75) · [S · AuthService.java 25](../../../aio-life-server/src/main/java/top/aiolife/sso/service/AuthService.java#L25)

<a id="f05"></a>

### 05 · P1 · 后端 API Key 使用普通随机源

**本地依赖核实**　当前生成路径调用 fastSimpleUUID。本地锁定 Hutool 5.8.36 字节码显示该分支最终使用 ThreadLocalRandom。Web 密码生成器已经更换。

**修复与验收**　改用 SecureRandom 生成足量随机字节，保留脱敏和摘要存储。核对生成格式、一次展示、轮换和撤销，避免日志记录明文。

[B · pom.xml 207-209](../../../aio-life-server/pom.xml#L207-L209) · [S · ApiKeyServiceImpl.java 64](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/ApiKeyServiceImpl.java#L64) · [W · crypto.ts 35-51](../../../aio-life-front/apps/web-antd/src/utils/crypto.ts#L35-L51)

<a id="f06"></a>

### 06 · P1 · 普通改密会写回另一类密码和角色的旧值

**生成 SQL 核实**　两个请求先读同一账号，再分别更新登录密码和二级密码，后写者可恢复前一个旧值。真实 Mapper 生成的 SET 同含 password、secondary_password、role，用户名和邮箱已被排除。并发撤权也可能被旧角色覆盖。

**修复与验收**　限定更新列，锁定账号后校验或用版本条件更新。交错改两类密码及撤权，回读两项新值与最新角色，冲突明确失败。

[S · UserServiceImpl.java 250-262](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L250-L262) · [S · UserServiceImpl.java 497-516](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L497-L516) · [S · UserEntity.java 44-94](../../../aio-life-server/src/main/java/top/aiolife/sso/pojo/entity/UserEntity.java#L44-L94)

<a id="f07"></a>

### 07 · P1 · 二级密码失败计数在并发时丢失

**源码确认**　同账号多端同时验证失败，分离的读和写可能基于相同旧计数，只增加一次，偏离五次失败限制。

**修复与验收**　采用原子计数和过期时间更新，定义成功与并发失败顺序。并行五次失败应触发限制，验证到期和成功重置。

[S · UserServiceImpl.java 551-570](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L551-L570) · [R · 菜单锁需求方案.md 23](../../../docs/菜单锁需求方案.md#L23)

<a id="f08"></a>

### 08 · P1 · 通用 MCP 记账嵌套创建设备缺少关联菜单检查

**源码确认**　专用关联动作检查设备锁，通用分发只按路径推断来源。单笔或批量支出携带设备时能产生设备写入，未见对应的关联菜单检查。限同一账号的 MCP 业务边界，不泛化到普通 REST。

**修复与验收**　在分发与业务之间统一解析实际涉及的关联动作。锁定设备时测试新增和关联均需解锁，纯记账不受影响，批量中一条涉及设备也须校验。

[R · MCP接口需求方案.md 38](../../../docs/需求/MCP接口需求方案.md#L38) · [S · ApiDispatcher.java 85-117](../../../aio-life-server/src/main/java/top/aiolife/docs/mcp/ApiDispatcher.java#L85-L117) · [S · SecondaryLockPolicy.java 98-113](../../../aio-life-server/src/main/java/top/aiolife/sso/service/SecondaryLockPolicy.java#L98-L113) · [S · DeviceExpenseService.java 45-74](../../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java#L45-L74)

<a id="f09"></a>

### 09 · P1 · 移动端记住密码持久保存原始登录密码

**模拟存储**　仅在主动勾选后发生。通用存储写入、读回原始值，取消勾选可清除。会话清理与这份凭据分离，策略已有文档披露。

**修复与验收**　优先只记账号或使用平台安全凭据管理，升级清理旧键。验证取消、退出、换号和重启后普通存储中无可复用密码。

[M · remembered-login.ts 4-18](https://github.com/lys1313013/aio-life-mobile/blob/a83deeb655cd85393323af9081c8b6f35674724c/src/pages/login/services/remembered-login.ts#L4-L18) · [M · index.uvue 185-187](https://github.com/lys1313013/aio-life-mobile/blob/a83deeb655cd85393323af9081c8b6f35674724c/src/pages/login/index.uvue#L185-L187) · [M · session.ts 31-40](https://github.com/lys1313013/aio-life-mobile/blob/a83deeb655cd85393323af9081c8b6f35674724c/src/services/session.ts#L31-L40)

<a id="f10"></a>

### 10 · P1 · 微信读书与 GitHub 近期提交的 HTTPS 校验仍不完整

**本地依赖核实**　两个出站路径携带 Bearer，使用 Hutool 5.8.36 默认 HTTPS 配置。核对本地依赖字节码，默认主机名验证恒真、证书信任检查为空。GitHub 贡献日历已改用独立客户端，近期提交仍缺明确时限。未连接供应商。

**修复与验收**　统一采用执行系统信任链及主机名验证的客户端，限定连接和请求时间。隔离测试不受信证书、错误主机名、超时和错误日志脱敏。

[S · WeReadClient.java 50-55](../../../aio-life-server/src/main/java/top/aiolife/record/client/WeReadClient.java#L50-L55) · [S · GithubServiceImpl.java 65-76](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GithubServiceImpl.java#L65-L76) · [S · CodingPlatformService.java 36-55](../../../aio-life-server/src/main/java/top/aiolife/record/service/CodingPlatformService.java#L36-L55)

<a id="f11"></a>

### 11 · P2 · 并发全量保存菜单锁会合并两份配置

**PostgreSQL 双会话**　初始无锁，两事务先分别清空，再分别保存 [1]、[2]，有效菜单变为 [1,2]，与两次完整替换意图均不同。使用项目 DDL 和等价 SQL。

**修复与验收**　按用户串行替换或拒绝旧版本。两次并发提交后只能是一份完整集合，含空集合和交集场景。

[S · UserServiceImpl.java 596-626](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L596-L626) · [S · SaveSecondaryLockMenusReq.java 21](../../../aio-life-server/src/main/java/top/aiolife/sso/pojo/req/SaveSecondaryLockMenusReq.java#L21)

<a id="f12"></a>

### 12 · P2 · 旧会话的错误会清除新登录状态

**客户端模拟**　Web 普通请求和 Query 迟到的 401 令新账号 token 变空。移动 H5 两个会话实例共用存储时，旧标签清理也会移除新标签的会话键。

**修复与验收**　Web 以请求发起时的身份和代次决定是否失效，H5 校验持久会话归属并同步标签状态。换号、同账号续期后旧请求失败均不得登出当前账号。

[F · preset-interceptors.ts 61-71](../../../aio-life-front/packages/effects/request/src/request-client/preset-interceptors.ts#L61-L71) · [W · request.ts 50-61](../../../aio-life-front/apps/web-antd/src/api/request.ts#L50-L61) · [M · api.ts 109-112](../../../aio-life-mobile/src/services/api.ts#L109-L112) · [M · session.ts 31-39](../../../aio-life-mobile/src/services/session.ts#L31-L39)

<a id="f13"></a>

### 13 · P2 · 同一 MBTI 测试可并发保存两条结果

**PostgreSQL 双会话**　双标签恢复进度，查询均为空后写入同一用户、同一测试的不同主键，隔离表留下两行，后续单条读取可能失败。归属校验已存在。

**修复与验收**　整理重复项后添加有效记录唯一约束，原子写入。两次提交只留一行，查询稳定返回。

[S · MbtiResultServiceImpl.java 136-172](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/MbtiResultServiceImpl.java#L136-L172) · [W · mbti-setting.vue 339-369](../../../aio-life-front/apps/web-antd/src/views/_core/profile/mbti-setting.vue#L339-L369) · [B · V20261110_01__postgresql_schema.sql 1560-1594](../../../aio-life-server/sql/migrations/V20261110_01__postgresql_schema.sql#L1560-L1594)


## 密码库、附件、注销与导出

<a id="f14"></a>

### 14 · P1 · 密码库新增请求重试可能重复写入

**Web 模拟与 H2**　首次写入成功但响应丢失，同一弹窗重试沿用 salt。实际服务接受两行。此处保留原评审编号与当时等级，当前仍需关注重复创建问题。

**修复与验收**　为同一次新增提供稳定的幂等标识。模拟丢响应后重试，验证仅新增一行。

[W · PasswordModal.vue 155-196](../../../aio-life-front/apps/web-antd/src/views/password-manager/PasswordModal.vue#L155-L196) · [S · PasswordVaultServiceImpl.java 54-67](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/PasswordVaultServiceImpl.java#L54-L67)

<a id="f15"></a>

### 15 · P1 · 修改密码条目标题会覆盖另一端刚更新的密码

**H2 与源码**　两端读取同一条，A 先改密码，B 后改标题仍提交旧密码对应的密文。服务只检查不变的 salt。实际服务用合成密文交错提交，后写覆盖先写。

**修复与验收**　非敏感字段按差异写，密文更新携带明确版本前提。测试两端交错保存，必须保留最新密码或提示冲突。

[W · PasswordModal.vue 154-194](../../../aio-life-front/apps/web-antd/src/views/password-manager/PasswordModal.vue#L154-L194) · [M · index.uvue 308-323](../../../aio-life-mobile/src/pages/vault/index.uvue#L308-L323) · [S · PasswordVaultServiceImpl.java 72-93](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/PasswordVaultServiceImpl.java#L72-L93)

<a id="f16"></a>

### 16 · P1 · 荣誉置顶会回写旧的公开状态

**H2 双线程**　A 读取整行准备置顶，B 提交新标题并把公开改为私密。A 随后写回，真实 MyBatis 回读得到旧标题、公开 1、置顶 1。未验证外部用户是否能看到内容。

**修复与验收**　置顶操作只更新置顶和审计列，校验归属与有效状态。并发编辑后保留新标题和私密状态。

[S · HonorRecordServiceImpl.java 122-134](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/HonorRecordServiceImpl.java#L122-L134) · [M · honor-edit.uvue 119-125](../../../aio-life-mobile/src/pages/records/honor-edit.uvue#L119-L125) · [W · index.vue 302](../../../aio-life-front/apps/web-antd/src/views/my-hub/honor/index.vue#L302)

<a id="f17"></a>

### 17 · P1 · 编辑多图记录时追加图片可能解绑旧附件

**组件模拟**　旧图预览慢或失败时 fileList 被清空。粘贴新图后，即使旧预览返回，荣誉保存请求仅含新 ID。后端将遗漏附件的 bizId 置空，原文件未物理删除。

**修复与验收**　持久 ID 与预览状态分开维护，限制当前激活上传实例处理粘贴。覆盖慢图、失败、追加、主动删除并回读关联。

[W · ImageUpload.vue 52-68](../../../aio-life-front/apps/web-antd/src/components/ImageUpload.vue#L52-L68) · [W · ImageUpload.vue 130-175](../../../aio-life-front/apps/web-antd/src/components/ImageUpload.vue#L130-L175) · [W · index.vue 287-306](../../../aio-life-front/apps/web-antd/src/views/my-hub/honor/index.vue#L287-L306) · [S · HonorRecordServiceImpl.java 88-99](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/HonorRecordServiceImpl.java#L88-L99)

<a id="f18"></a>

### 18 · P1 · 不同库共享导出桶时可能误删有效文件

**服务模拟，按部署条件成立**　清理扫描 exports/，超过一小时且本库查不到引用便删除。模拟两个环境，B 的清理方法对 A 的两小时对象调用删除，20 分钟对照保留。默认导出有效期 24 小时。未核实线上是否共享桶，风险仅涉及导出产物。

**修复与验收**　绑定并验证环境独占桶或前缀，无法确认归属时停止删除。双库模拟同桶，任一环境清理都不得影响另一端可下载的文件。

[S · ExportWorker.java 195-206](../../../aio-life-server/src/main/java/top/aiolife/export/service/ExportWorker.java#L195-L206) · [S · MinioExportArtifactStore.java 35-53](../../../aio-life-server/src/main/java/top/aiolife/export/storage/MinioExportArtifactStore.java#L35-L53) · [S · MinioExportArtifactStore.java 84-103](../../../aio-life-server/src/main/java/top/aiolife/export/storage/MinioExportArtifactStore.java#L84-L103) · [S · ExportProperties.java 18-34](../../../aio-life-server/src/main/java/top/aiolife/export/config/ExportProperties.java#L18-L34)

<a id="f19"></a>

### 19 · P1 · 图谱停用期间注销会丢失后续清理依据

**服务模拟**　曾启用 Neo4j 的部署临时关闭模块，注销跳过图仓库，仍执行 finish 删除来源记录。重新启用后缺少重试依据，模拟已确认 finish 调用。

**修复与验收**　独立持久化各存储的清理进度。验证停用、恢复、失败重试和重复执行，其他账号数据始终不变。

[S · Neo4jConfig.java 24](../../../aio-life-server/src/main/java/top/aiolife/config/Neo4jConfig.java#L24) · [S · AccountErasureService.java 42-48](../../../aio-life-server/src/main/java/top/aiolife/sso/service/AccountErasureService.java#L42-L48) · [S · AccountErasureMapper.java 20-43](../../../aio-life-server/src/main/java/top/aiolife/sso/mapper/AccountErasureMapper.java#L20-L43)

<a id="f20"></a>

### 20 · P1 · 公开注销说明与附件原件保留行为不一致

**源码及文档**　对外说明称持续清理附件，仅共享系统资源被明确排除。实现清理用户关联而保留文件原件，未区分没有其他引用的私人文件。用户无法由当前文案判断保留范围。

**修复与验收**　明确原件保留、删除申请和处理路径，同步公开说明并对照注销实际结果。避免恢复基于孤立引用推断的全桶删除。

[B · policies.json 35](../../../aio-life-server/src/main/resources/legal/policies.json#L35) · [S · AccountErasureService.java 41](../../../aio-life-server/src/main/java/top/aiolife/sso/service/AccountErasureService.java#L41) · [B · 隐私政策与账号注销.md 29](../../../aio-life-server/docs/隐私政策与账号注销.md#L29)

<a id="f21"></a>

### 21 · P2 · 存储临时故障被当作文件不存在

**服务模拟**　模拟 MinIO 不可用，文件访问服务统一返回 404，客户端无法决定是否重试。

**修复与验收**　区分对象缺失、依赖故障和已开始传输后的中断。验收缺失为 404、可重试故障返回适当 5xx 并有脱敏记录。

[S · FileAccessService.java 33-36](../../../aio-life-server/src/main/java/top/aiolife/record/service/FileAccessService.java#L33-L36)

<a id="f22"></a>

### 22 · P2 · 移动端删除导出成功后仍显示可下载

**页面逻辑模拟**　删除期间旧刷新回包，或删除第 22 条后只重查第一页，服务端状态已删除而列表仍为 AVAILABLE。

**修复与验收**　按 ID 更新本地状态，丢弃早于写入的回包。慢刷新和第二页删除后都不再出现下载动作。

[M · index.uvue 72-106](../../../aio-life-mobile/src/pages/data-export/index.uvue#L72-L106) · [M · index.uvue 193-203](../../../aio-life-mobile/src/pages/data-export/index.uvue#L193-L203) · [M · index.uvue 347-349](../../../aio-life-mobile/src/pages/data-export/index.uvue#L347-L349)

<a id="f23"></a>

### 23 · P2 · 荣誉页一张预览失败会隐藏全部记录

**组件模拟**　两条记录中一张图 404，最终列表为空。101 个预览成功时，容量 100 的缓存已撤销一个仍在使用的 URL。后端列表还按记录和附件逐次查询。

**修复与验收**　文字先展示，可见图独立加载和重试，按引用释放，后端按页批读。复测单图失败与跨 100 张图片场景，记录仍可访问。

[W · index.vue 139-168](../../../aio-life-front/apps/web-antd/src/views/my-hub/honor/index.vue#L139-L168) · [W · file.ts 38-60](../../../aio-life-front/apps/web-antd/src/utils/file.ts#L38-L60) · [W · file.ts 93-113](../../../aio-life-front/apps/web-antd/src/utils/file.ts#L93-L113) · [S · HonorRecordServiceImpl.java 36-45](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/HonorRecordServiceImpl.java#L36-L45)

<a id="f24"></a>

### 24 · P2 · 衣柜取消上传后提示系统会回收，实际无相应任务

**源码确认**　取消草稿且附件清理失败时提示稍后自动回收，实际丢弃重试依据。未绑定附件自动回收已移除。

**修复与验收**　如实提示失败，按用户保留可重试的具体草稿键。验收手动重试只处理本人未绑定附件。

[M · photo.ts 84-107](../../../aio-life-mobile/src/pages/goods/services/wardrobe/photo.ts#L84-L107) · [B · 附件与来源表设计.md 50](../../../aio-life-server/docs/附件与来源表设计.md#L50)


## 收支与设备

<a id="f25"></a>

### 25 · P1 · 只改账本备注会覆盖另一端的退款和记账金额

**双端请求模拟**　两端打开原交易 100、记账 100、退款 0。A 更新为退款 20、记账 80，B 只改备注。Web 和移动端仍发记账 100、退款 0，原退款为空时还会发送 null。差异过滤依赖标签是否变化。收入也回写原金额和分类。

**修复与验收**　统一以独立快照规范化差异，部分更新仅提交本次字段。验收备注请求只含定位 ID 和备注，回读 80 和 20，保留显式 0、null 与空标签语义。

[W · ExpenseFormModal.vue 316-342](../../../aio-life-front/apps/web-antd/src/components/finance-entry/ExpenseFormModal.vue#L316-L342) · [M · finance-entry.ts 22-60](../../../aio-life-mobile/src/pages/finance/services/finance-entry.ts#L22-L60) · [M · finance-entry.ts 72-96](../../../aio-life-mobile/src/pages/finance/services/finance-entry.ts#L72-L96) · [S · ExpenseServiceImpl.java 118-174](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExpenseServiceImpl.java#L118-L174) · [S · IncomeServiceImpl.java 100-113](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/IncomeServiceImpl.java#L100-L113)

<a id="f26"></a>

### 26 · P1 · 移动端切后台后可能重复记账和创建设备

**页面逻辑模拟**　新增无交易号支出，隐藏页面后第一次 POST 成功但回执被丢弃。恢复时草稿仍在且按钮可点，再保存捕获两次相同请求。服务端的交易号查重不覆盖此情况。未实际写两笔。

**修复与验收**　读请求取消和写入结果分开管理，按草稿保留在途状态并增加服务端幂等。隐藏、返回、网络中断和重试后仅留一笔及一个设备。

[M · page-scope.ts 10-45](../../../aio-life-mobile/src/services/records/page-scope.ts#L10-L45) · [M · expense-edit.uvue 170-188](../../../aio-life-mobile/src/pages/finance/expense-edit.uvue#L170-L188) · [S · DeviceExpenseService.java 46-99](../../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java#L46-L99)

<a id="f27"></a>

### 27 · P1 · 同名收支分类使柱状图少算

**Web 函数模拟**　服务端按分类 ID 分组，图表按名称去重后取首个值。同月两个 ID 均名餐饮，金额 30 和 70，柱图只显示 30，合计与饼图均为 100。

**修复与验收**　以 ID 标识系列并区分同名，若产品要求合并名称则统一累加。月、年、停用和同名分类下，各图表与明细总数一致。

[S · IExpenseMapper.java 41-55](../../../aio-life-server/src/main/java/top/aiolife/record/mapper/IExpenseMapper.java#L41-L55) · [S · IIncomeMapper.java 26-38](../../../aio-life-server/src/main/java/top/aiolife/record/mapper/IIncomeMapper.java#L26-L38) · [W · TransactionDashboard.vue 141-175](../../../aio-life-front/apps/web-antd/src/views/my-hub/components/TransactionDashboard.vue#L141-L175) · [W · TransactionDashboard.vue 526-540](../../../aio-life-front/apps/web-antd/src/views/my-hub/components/TransactionDashboard.vue#L526-L540)

<a id="f28"></a>

### 28 · P1 · 空标签分类会让收支统计失败

**Java 方法模拟**　创建 DTO 的 Pattern 接受 null，服务仅对特定类型强制名称。用模拟字典缓存放入空名私人分类，收支映射的 toMap 均抛空指针，即使该分类没有账目。停用分类还可能丢历史名称。

**修复与验收**　基础分类必填名称，个人覆盖允许继承。查询兼容存量缺名并含停用项，补无账目、历史停用和个人覆盖用例。

[S · UserDictDataCreateReq.java 29-36](../../../aio-life-server/src/main/java/top/aiolife/record/pojo/req/UserDictDataCreateReq.java#L29-L36) · [S · UserDictDataServiceImpl.java 283-341](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/UserDictDataServiceImpl.java#L283-L341) · [S · IncomeServiceImpl.java 162-166](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/IncomeServiceImpl.java#L162-L166) · [S · ExpenseServiceImpl.java 215-219](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExpenseServiceImpl.java#L215-L219)

<a id="f29"></a>

### 29 · P2 · 收支分类可以留下无效引用

**源码确认**　打开录入表后另一端删除私人分类，再保存缺少与支付方式同等的分类归属、类型和有效性校验。删除也未统一检查历史引用，可能形成无分类名称的账目。

**修复与验收**　写入和删除共用引用校验与锁顺序。验证并发删分类、错误字典、他人私有分类、原停用项仅改备注。

[S · DeviceExpenseService.java 45-66](../../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java#L45-L66) · [S · ExpenseServiceImpl.java 118-174](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExpenseServiceImpl.java#L118-L174) · [S · UserDictDataServiceImpl.java 352-363](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/UserDictDataServiceImpl.java#L352-L363) · [S · UserDictDataServiceImpl.java 434-437](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/UserDictDataServiceImpl.java#L434-L437)

<a id="f30"></a>

### 30 · P2 · 金额输入超过两位小数时前后端舍入不同

**移动函数模拟**　输入 1.005，无退款，联动结果为记账 1，原额仍发 1.005。DTO 未统一限制原金额精度，数据库为 NUMERIC(10,2)，存在一分钱偏差。

**修复与验收**　前后端拒绝超精度金额，合法输入以十进制计算。回归 1.005、0、负支出及两位小数边界。

[M · finance-entry.ts 4-53](../../../aio-life-mobile/src/pages/finance/services/finance-entry.ts#L4-L53) · [W · ExpenseFormModal.vue 45-51](../../../aio-life-front/apps/web-antd/src/components/finance-entry/ExpenseFormModal.vue#L45-L51) · [S · ExpenseCreateReq.java 29-39](../../../aio-life-server/src/main/java/top/aiolife/record/pojo/req/ExpenseCreateReq.java#L29-L39) · [B · V20261110_01__postgresql_schema.sql 1977-1978](../../../aio-life-server/sql/migrations/V20261110_01__postgresql_schema.sql#L1977-L1978)

<a id="f31"></a>

### 31 · P2 · Web 批量删除支出没有确认，控制台输出整行交易

**处理函数模拟**　选多行点击删除直接记录明细、请求批删并刷新，设备关联也被清除。单行已有确认。未执行实际删除。

**修复与验收**　增加笔数及合计确认，取消不发请求，移除交易日志，重复点击只提交一次。

[W · index.vue 545-550](../../../aio-life-front/apps/web-antd/src/views/my-hub/expense/index.vue#L545-L550) · [W · index.vue 696-728](../../../aio-life-front/apps/web-antd/src/views/my-hub/expense/index.vue#L696-L728) · [S · DeviceExpenseService.java 173-180](../../../aio-life-server/src/main/java/top/aiolife/record/service/DeviceExpenseService.java#L173-L180)

<a id="f32"></a>

### 32 · P2 · 新增和删除支出后看板未同步

**处理函数模拟**　新增和删除只触发表格 reload，编辑才触发看板更新。同一年内明细已变但合计仍旧。看板年份独立选择符合已有契约。

**修复与验收**　变动涉及当前看板区间时刷新对应汇总，避免旧请求覆盖。验证新增、单删、批删和跨年切换。

[W · index.vue 559-563](../../../aio-life-front/apps/web-antd/src/views/my-hub/expense/index.vue#L559-L563) · [W · index.vue 599-623](../../../aio-life-front/apps/web-antd/src/views/my-hub/expense/index.vue#L599-L623) · [W · ExpenseFormModal.vue 356-370](../../../aio-life-front/apps/web-antd/src/components/finance-entry/ExpenseFormModal.vue#L356-L370)


## 时迹、运动、目标与统计

<a id="f33"></a>

### 33 · P1 · 删除私人时迹分类和 CBTI 人格返回成功，记录仍有效

**PostgreSQL 实际 Mapper**　两处把带逻辑删除标记的实体交给 updateById，MyBatis-Plus 3.5.15 从 SET 排除了该列。两次均影响 1 行，提交后独立回读均为 is_deleted=0。人格还会另外撤销附件公开状态，可能留下无图记录。缓存测试仅模拟更新成功。

**修复与验收**　改用显式逻辑删除并带上归属、状态和审计条件，核对行数后同事务处理附件。验收提交后重查消失、重复操作明确失败、附件失败回滚。

[S · BaseEntity.java 25-26](../../../aio-life-server/src/main/java/top/aiolife/core/pojo/entity/BaseEntity.java#L25-L26) · [S · TimeTrackerCategoryServiceImpl.java 426-438](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeTrackerCategoryServiceImpl.java#L426-L438) · [S · CbtiServiceImpl.java 337-352](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/CbtiServiceImpl.java#L337-L352)

<a id="f34"></a>

### 34 · P1 · 删除公共分类与录入时迹并发时会留下无效关联

**PostgreSQL 双会话**　A 锁分类后查无引用，B 用普通读看到有效分类并写入时迹，随后 A 删除。按项目 SQL 顺序交错后，存在 1 条有效时迹指向失效分类。与上一项私人分类删除路径不同。

**修复与验收**　新增、改选与删除按固定顺序锁定相关分类并在锁内复查。验证两种事务先后顺序，最终不出现无效引用。

[S · TimeTrackerCategoryServiceImpl.java 586-600](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeTrackerCategoryServiceImpl.java#L586-L600) · [S · TimeRecordServiceImpl.java 252-262](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L252-L262) · [S · TimeRecordServiceImpl.java 302-312](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L302-L312)

<a id="f35"></a>

### 35 · P1 · 关联运动可单独改日期，随后被原时迹覆盖或删除

**跨端源码确认**　在 A 日时迹创建运动，两端运动表单可改为 B 日。后端仅改运动日期，仍保留 timeRecordId。A 日时迹按关联 ID 读出，统计却计入 B 日。再次保存整组会改回 A 日，删除原时迹也会处理关联运动。

**修复与验收**　关联明细日期由父时迹维护，服务端原子拒绝独立改期，客户端提示入口。验证独立运动可改期，关联记录改期、并发保存和删除在两端及统计一致。

[W · form-drawer.vue 106-121](../../../aio-life-front/apps/web-antd/src/views/my-hub/exercise/form-drawer.vue#L106-L121) · [M · exercise.uvue 345-353](../../../aio-life-mobile/src/pages/records/exercise.uvue#L345-L353) · [S · ExerciseRecordServiceImpl.java 246-259](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExerciseRecordServiceImpl.java#L246-L259) · [S · TimeRecordServiceImpl.java 394-397](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L394-L397) · [S · TimeRecordServiceImpl.java 499-562](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L499-L562)

<a id="f36"></a>

### 36 · P1 · 目标父级缺少归属和环校验，子目标统计可能串入别人的数量

**源码确认**　创建和更新接受 parentId，锁本人后未核对父链，删父未处理子项。MCP 批量统计子项只限定父 ID 和未删除，错挂数据会改变完成数与总数。未发现此处返回其他人子目标正文。

**修复与验收**　校验本人有效父级、无环和删父规则，聚合增加用户条件。双用户夹具覆盖错挂、自环、多级环、删除父目标，统计只含本人。

[S · GoalServiceImpl.java 64-105](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GoalServiceImpl.java#L64-L105) · [S · GoalServiceImpl.java 125](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GoalServiceImpl.java#L125) · [S · GoalServiceImpl.java 190-199](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/GoalServiceImpl.java#L190-L199) · [S · GoalMcpTools.java 76-89](../../../aio-life-server/src/main/java/top/aiolife/record/mcp/GoalMcpTools.java#L76-L89)

<a id="f37"></a>

### 37 · P1 · 目标在舍入平均值之后判定达标

**服务模拟**　单日两笔 9.99 与 10.00 平均为 9.995。给实际统计服务输入该聚合行，门槛 10 计算出达标 1 天。原始值未到 10，严格大于也会因舍入而漏计。

**修复与验收**　达标逻辑保留原精度，仅展示时舍入。验证 9.995、10、10.004 对大于及大于等于的判定。

[S · StatisticQueryService.java 106-116](../../../aio-life-server/src/main/java/top/aiolife/statistics/service/StatisticQueryService.java#L106-L116) · [S · GoalCycleService.java 155-192](../../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycleService.java#L155-L192) · [S · ProgressMeasure.java 6-15](../../../aio-life-server/src/main/java/top/aiolife/record/service/ProgressMeasure.java#L6-L15)

<a id="f38"></a>

### 38 · P1 · 按运动分组求和可把分钟与次数算成同一指标

**源码及隔离集成测试**　本地新规则允许一级筛选。现有测试明确把两个项目的 190 与 5 合成 195。统计目录固定单位为个，SQL 只按日期汇总，不核对项目及计量偏好。若同组含 30 分钟与 20 次，按现逻辑会得到 50，可能错误触发达标。混合单位是推演，测试只证明跨项求和。

**修复与验收**　按需求将数量求和限制为同一二级项目，整组保留天数、条数等可比指标，或分别展示。覆盖不同计量、老目标、停用历史及一级筛选。

[R · 运动类型与时迹时长联动.md 10-12](../../../docs/需求/运动类型与时迹时长联动.md#L10-L12) · [S · StatisticCatalog.java 125-128](../../../aio-life-server/src/main/java/top/aiolife/statistics/mapper/StatisticCatalog.java#L125-L128) · [S · StatisticSql.java 24-38](../../../aio-life-server/src/main/java/top/aiolife/statistics/mapper/StatisticSql.java#L24-L38) · [S · StatisticSql.java 54-72](../../../aio-life-server/src/main/java/top/aiolife/statistics/mapper/StatisticSql.java#L54-L72) · [T · StatisticGoalIntegrationTest.java 138-150](../../../aio-life-server/src/test/java/top/aiolife/record/api/StatisticGoalIntegrationTest.java#L138-L150)

<a id="f39"></a>

### 39 · P2 · 已有周期目标的编辑预览遗漏暂停历史

**服务模拟**　编辑预览走新建 DTO，只有更新合并旧日志。按每天一条、昨日暂停今日恢复的夹具，草稿试算 360，合并原目标为 359。

**修复与验收**　预览传本人目标 ID，在副本上走更新校验并保留历史。暂停恢复与周改月后，预览应与保存后重算一致。

[S · GoalController.java 87-94](../../../aio-life-server/src/main/java/top/aiolife/record/api/GoalController.java#L87-L94) · [S · GoalCycleLog.java 30-43](../../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycleLog.java#L30-L43) · [W · GoalEditor.vue 487-494](../../../aio-life-front/apps/web-antd/src/views/task-center/goal/GoalEditor.vue#L487-L494) · [M · goal-edit.uvue 143-146](../../../aio-life-mobile/src/pages/tasks/goal-edit.uvue#L143-L146)

<a id="f40"></a>

### 40 · P2 · 相同指标颠倒筛选顺序可重复计入达标项

**服务模拟**　两个均值指标仅把下限 2、上限 12 的条件顺序颠倒，解析器按列表顺序判定不同，预览显示两项达标。实际 SQL 为相同的 AND。

**修复与验收**　先对筛选排序、去重并规范化数字，再判重复。覆盖反序、2 与 2.00、真正不同的条件。

[S · GoalCycle.java 50-55](../../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycle.java#L50-L55) · [S · StatisticMeasureReq.java 10-14](../../../aio-life-server/src/main/java/top/aiolife/statistics/pojo/req/StatisticMeasureReq.java#L10-L14) · [S · StatisticSql.java 41-62](../../../aio-life-server/src/main/java/top/aiolife/statistics/mapper/StatisticSql.java#L41-L62) · [M · goal-cycle.ts 88-89](../../../aio-life-mobile/src/pages/tasks/services/goal-cycle.ts#L88-L89)

<a id="f41"></a>

### 41 · P2 · 首页运动汇总在并发删除时可能空指针

**服务模拟**　先查到一个日期，下一次聚合前该日最后一项被删除或移走。注入前后不同结果集，实际服务第 133 行空指针。

**修复与验收**　改用同一语句分页日期与汇总，或一致快照。交错删末条及改期时验证有效响应、日期完整与游标连续。

[S · ExerciseRecordServiceImpl.java 114-148](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExerciseRecordServiceImpl.java#L114-L148) · [S · IExerciseRecordMapper.java 61-81](../../../aio-life-server/src/main/java/top/aiolife/record/mapper/IExerciseRecordMapper.java#L61-L81)

<a id="f42"></a>

### 42 · P2 · 一条未来运动会让当前连续天数归零

**服务模拟**　降序提供明天、今天、昨天，实际服务返回 0。创建模型允许未来日期，计算拉取全部历史再从最新一天起算。

**修复与验收**　按业务日过滤未来并在库内去重日期。上述例子应为 2，补同日多组、今日未填及断档。

[S · ExerciseRecordCreateReq.java 28-30](../../../aio-life-server/src/main/java/top/aiolife/record/pojo/req/ExerciseRecordCreateReq.java#L28-L30) · [S · ExerciseRecordServiceImpl.java 75-97](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/ExerciseRecordServiceImpl.java#L75-L97) · [S · ExerciseCardProvider.java 56-60](../../../aio-life-server/src/main/java/top/aiolife/record/provider/impl/ExerciseCardProvider.java#L56-L60)

<a id="f43"></a>

### 43 · P2 · 时迹可保存无效阅读或影视关联

**服务模拟**　仅校验两个关联字段成对出现。模拟类型 7 或目标更新零行，保存方法仍返回 ID。已开始与不存在的目标不能靠更新行数区分。

**修复与验收**　按枚举验证本人有效记录，再独立决定是否更新进度。验证未知类型、无效目标、已开始以及主动解除。

[S · TimeRecordServiceImpl.java 265-284](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L265-L284) · [S · TimeRecordServiceImpl.java 419-423](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java#L419-L423)

<a id="f44"></a>

### 44 · P2 · 个人运动分类排序部分失败会留下相同序号

**移动逻辑模拟及 Web 源码**　A=0、B=10，B 上移第二笔失败，模拟服务端两项均为 0，移动页仍显示原顺序且未重载。Web 并发写后重查也不能回滚已成功部分。

**修复与验收**　用同级、带归属的单事务排序动作，冲突后只刷新该组。验证失败整体不变、跨页和缓存一致。

[M · categories.uvue 486-524](../../../aio-life-mobile/src/pages/records/categories.uvue#L486-L524) · [W · CategoryList.vue 335-359](../../../aio-life-front/apps/web-antd/src/views/my-hub/exercise/category-config/CategoryList.vue#L335-L359) · [S · UserDictDataServiceImpl.java 390-415](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/UserDictDataServiceImpl.java#L390-L415)

<a id="f45"></a>

### 45 · P2 · 微信读书今日零值会截断次日连续阅读

**服务模拟**　早晨未读缓存 0，晚间读满但未回应用。次日新明细中昨日 180 秒，有缓存返回连续 0 天，无缓存为 1 天。

**修复与验收**　仅缓存已结算日期或以新明细修正。模拟跨日、补读与缓存过期，连续天数一致。

[S · ReadCardProvider.java 92-101](../../../aio-life-server/src/main/java/top/aiolife/record/provider/impl/ReadCardProvider.java#L92-L101) · [S · ReadCardProvider.java 121-124](../../../aio-life-server/src/main/java/top/aiolife/record/provider/impl/ReadCardProvider.java#L121-L124) · [S · ReadCardProvider.java 184-190](../../../aio-life-server/src/main/java/top/aiolife/record/provider/impl/ReadCardProvider.java#L184-L190)


## 反馈、消息与客户端状态

<a id="f46"></a>

### 46 · P1 · Web 反馈草稿和附件可能发到另一张工单

**组件模拟**　在 A 写入文字并附图，关抽屉后打开 B 发送，管理页和个人页均捕获到发给 B 的请求携带 A 草稿。管理员场景可能涉及不同反馈人。详情响应乱序也可改写当前工单。未向任何真实用户发送。

**修复与验收**　草稿及附件按工单隔离，切换时清空旧详情并丢弃旧回包，详情未就绪前禁发。验证 A 慢 B 快、发送中切换及失败重试。

[W · index.vue 160-179](../../../aio-life-front/apps/web-antd/src/views/system/feedback/index.vue#L160-L179) · [W · index.vue 208-224](../../../aio-life-front/apps/web-antd/src/views/system/feedback/index.vue#L208-L224) · [W · index.vue 118-154](../../../aio-life-front/apps/web-antd/src/views/my-hub/feedback/index.vue#L118-L154) · [W · index.vue 223-240](../../../aio-life-front/apps/web-antd/src/views/my-hub/feedback/index.vue#L223-L240)

<a id="f47"></a>

### 47 · P2 · 管理员反馈筛选实际失效

**MockMvc**　真实参数解析器下请求第 3 页、20 条、关键词和状态、类型。HTTP 200，服务只收到分页，condition=null。入口缺少 QueryParams，平铺条件未归集。

**修复与验收**　补齐绑定并对所有 CommonQuery 入口做契约断言。验证管理员关键词、状态、类型、用户和日期组合后结果及总数。

[S · FeedbackAdminController.java 43](../../../aio-life-server/src/main/java/top/aiolife/feedback/api/FeedbackAdminController.java#L43) · [S · QueryParamsArgumentResolver.java 36-60](../../../aio-life-server/src/main/java/top/aiolife/core/query/QueryParamsArgumentResolver.java#L36-L60) · [S · FeedbackServiceImpl.java 176-181](../../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java#L176-L181) · [W · feedback.ts 163-175](../../../aio-life-front/apps/web-antd/src/api/core/feedback.ts#L163-L175) · [M · specs.ts 13](../../../aio-life-mobile/src/pages/admin/services/specs.ts#L13)

<a id="f48"></a>

### 48 · P2 · 用户撤销反馈可与管理员处理相互覆盖

**源码确认**　用户先读 PENDING，管理员先提交 PROCESSING，用户仍按 ID 软删。反向交错时管理员未核对行数也可能通知成功。

**修复与验收**　事务内按归属、有效状态和原状态更新，检查行数后再通知，评论共用锁。双会话验收只有合法状态变更成功。

[S · FeedbackServiceImpl.java 157-167](../../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java#L157-L167) · [S · FeedbackServiceImpl.java 226-243](../../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java#L226-L243)

<a id="f49"></a>

### 49 · P2 · 反馈站内信和邮件偏好与实际投递不一致

**源码确认**　页面显示两种开关，反馈逻辑直接调用站内发送器和飞书，未按站内开关过滤，也未发现邮件投递路径。

**修复与验收**　仅展示支持的渠道，统一偏好判断。关闭站内后不写消息，启用邮件则有模拟投递或无此选项。

[W · notification-setting.vue 474-493](../../../aio-life-front/apps/web-antd/src/views/_core/profile/notification-setting.vue#L474-L493) · [S · FeishuNotificationServiceImpl.java 257-278](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/FeishuNotificationServiceImpl.java#L257-L278) · [S · FeedbackServiceImpl.java 314-352](../../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java#L314-L352)

<a id="f50"></a>

### 50 · P2 · 收件人注销后旧会话仍可能显示发送成功

**源码确认**　页面保留原收件人，创建消息直接保存，没有核对收件人是否仍有效。注销只清理当时已有的消息，后到消息可能无人接收。

**修复与验收**　事务中核验并锁定有效接收者。模拟对方注销后发送，保留草稿并提示失败，数据无孤立记录。

[S · MessageServiceImpl.java 133-157](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/MessageServiceImpl.java#L133-L157) · [S · AccountErasureMapper.java 57](../../../aio-life-server/src/main/java/top/aiolife/sso/mapper/AccountErasureMapper.java#L57) · [W · index.vue 231-262](../../../aio-life-front/apps/web-antd/src/views/message/index.vue#L231-L262)

<a id="f51"></a>

### 51 · P2 · Web 私信已读状态被迟到摘要恢复，重试加载了错误页

**组件模拟**　直达会话，标读成功后旧摘要仍显示未读 1。满 30 条时标读失败，点击重试改为拉取更早消息，标读调用仍只有 1 次。

**修复与验收**　记住已读消息 ID 并防止旧摘要回退，分开重试标读和翻页。验证满页、乱序、标读后新消息不被吞掉。

[W · index.vue 122-139](../../../aio-life-front/apps/web-antd/src/views/message/index.vue#L122-L139) · [W · index.vue 165-192](../../../aio-life-front/apps/web-antd/src/views/message/index.vue#L165-L192) · [W · index.vue 399-400](../../../aio-life-front/apps/web-antd/src/views/message/index.vue#L399-L400) · [W · ChatWindow.vue 59-62](../../../aio-life-front/apps/web-antd/src/views/message/components/ChatWindow.vue#L59-L62)

<a id="f52"></a>

### 52 · P2 · 移动端全部会话与未读筛选结果不同步

**逻辑模拟**　读过未读页 A 后返回全部，另一端已读 A 并收到 B。刷新全部显示 B 未读，切到未读页仍显示 A，缓存未失效。

**修复与验收**　共享已读版本，另一筛选页标记过期后按需刷新。两方向切换应显示 B、计数一致。

[M · use-inbox.ts 38-46](../../../aio-life-mobile/src/pages/messages/services/use-inbox.ts#L38-L46) · [M · use-inbox.ts 149-193](../../../aio-life-mobile/src/pages/messages/services/use-inbox.ts#L149-L193)

<a id="f53"></a>

### 53 · P2 · 移动 H5 设备图随筛选累积到页面卸载

**逻辑模拟**　连续四轮筛选各 30 台不重复设备，当前 30 行持有 120 个 URL，切换时释放 0，卸载才释放 120。未测实际堆大小。

**修复与验收**　按当前结果或有界缓存释放，拒绝过期下载。验证反复筛选后持有量有上限，离页归零。

[M · devices.uvue 313-323](../../../aio-life-mobile/src/pages/goods/devices.uvue#L313-L323) · [M · devices.uvue 347-399](../../../aio-life-mobile/src/pages/goods/devices.uvue#L347-L399) · [M · attachments.ts 75-84](../../../aio-life-mobile/src/services/attachments.ts#L75-L84)

<a id="f54"></a>

### 54 · P2 · GitHub 贡献统计首屏串行，未命中首 100 人会显示零

**源码确认**　仓库列表已分页，但前 30 个仓库仍可能串行请求至多 60 次。贡献者只读前 100 名，当前用户排第 101 名时被当作零贡献。

**修复与验收**　按需加载及限并发，区分未取全和确认无贡献。第 101 名夹具应返回正确值或明确未知，核对首屏请求数。

[W · index.vue 142-171](../../../aio-life-front/apps/web-antd/src/views/coding/github/index.vue#L142-L171) · [W · index.vue 194-209](../../../aio-life-front/apps/web-antd/src/views/coding/github/index.vue#L194-L209) · [S · CodingPlatformService.java 74-82](../../../aio-life-server/src/main/java/top/aiolife/record/service/CodingPlatformService.java#L74-L82)


## Query、浏览器插件、网关与交付

<a id="f55"></a>

### 55 · P1 · 默认网关拦截应用允许的附件

**隔离 Nginx 实测**　原配置使用模拟 200 上游，向上传入口发送 multipart，512 KiB 文件成功，1 MiB 和 2 MiB 均为 413。1 MiB 文件的请求体已达 1,048,885 字节。应用及插件按 10 MB 处理。

**修复与验收**　在上传路由明确请求体预算，单文件与请求总量分开并给表单留余量。通过实际代理验证 1、2、10 MiB 和超限错误，保留其他路由限制。

[R · gateway.conf 20-46](../../../nginx/gateway.conf#L20-L46) · [B · application.yml 48-49](../../../aio-life-server/src/main/resources/application.yml#L48-L49) · [C · background.js 135-139](../../../aio-life-chrome-plugin/capture/background.js#L135-L139)

<a id="f56"></a>

### 56 · P1 · 非主线或较旧构建可能覆盖部署所用 latest

**配置确认**　Web 发布到 ACR 的步骤对非 PR 执行，包括旧标签和手工分支。Web 与后端均缺少提升 latest 前的主线头校验。旧构建后完成时默认拉取可能回退。未触发实际发布。

**修复与验收**　按 SHA 发布不可变镜像，只有当前主线头能串行提升 latest。模拟旧标签、非主线手动运行及两个构建逆序完成，确认部署所取 SHA。

[F · docker.yml 3-12](../../../aio-life-front/.github/workflows/docker.yml#L3-L12) · [F · docker.yml 98-112](../../../aio-life-front/.github/workflows/docker.yml#L98-L112) · [B · docker-publish.yml 499-511](../../../aio-life-server/.github/workflows/docker-publish.yml#L499-L511) · [R · docker-compose.yml 113](../../../docker-compose.yml#L113) · [R · run.sh 405-420](../../../run.sh#L405-L420)

<a id="f57"></a>

### 57 · P2 · Query 非法 BIGINT 在预检放行，执行时报 502

**隔离 PostgreSQL 实测**　主表 ID 为 abc 或关联 ID 超出 bigint 上界均编译成功，实际 MyBatis 执行转换失败，上层报 UPSTREAM_QUERY_FAILED。合法长 ID 精确命中。未启动 HTTP 网关。

**修复与验收**　按底层类型校验整数格式及范围，保留文本复合 ID。预检和执行对错误输入一致返回 4xx，合法雪花 ID 仍按字符串。

[Q · QueryCompiler.java 160-166](../../../aio-life-query/src/main/java/top/aiolife/query/QueryCompiler.java#L160-L166) · [Q · QueryCompiler.java 199-202](../../../aio-life-query/src/main/java/top/aiolife/query/QueryCompiler.java#L199-L202) · [Q · QuerySql.java 138](../../../aio-life-query/src/main/java/top/aiolife/query/mapper/QuerySql.java#L138) · [Q · QueryExecutor.java 25-31](../../../aio-life-query/src/main/java/top/aiolife/query/QueryExecutor.java#L25-L31)

<a id="f58"></a>

### 58 · P2 · 后端签发的短期 Query 凭据不匹配默认网关

**配置与源码**　后端保留五分钟授权的签发及 evaluate，默认 Compose 指向 check-token，Query 仅接受 login 或 api_key。客户端按公开签发流程得到的凭据无法走默认路径。

**修复与验收**　核定消费者后统一签发、校验和撤销契约。用模拟会话验证签发、查询、到期与撤销，或下线无消费者的入口并同步文档。

[S · QueryAccessController.java 34-54](../../../aio-life-server/src/main/java/top/aiolife/sso/query/QueryAccessController.java#L34-L54) · [S · QueryAccessService.java 74-85](../../../aio-life-server/src/main/java/top/aiolife/sso/query/QueryAccessService.java#L74-L85) · [R · docker-compose.yml 51](../../../docker-compose.yml#L51) · [Q · AccessClient.java 47-60](../../../aio-life-query/src/main/java/top/aiolife/query/AccessClient.java#L47-L60)

<a id="f59"></a>

### 59 · P2 · B 站切分 P 时旧事件覆盖新进度

**插件模拟**　播放器未就绪先上报零秒，随后切到另一 P，首次查询延迟。模拟捕获先写第 2 P 的 110 秒，后写第 1 P 的 0 秒。

**修复与验收**　等当前播放器就绪，按账号及视频串行写入并丢弃过期事件。覆盖切 P、延迟回包及用户主动回看。

[C · content.js 169-198](../../../aio-life-chrome-plugin/bilibili/content.js#L169-L198) · [C · background.js 123-142](../../../aio-life-chrome-plugin/bilibili/background.js#L123-L142) · [S · BVideoServiceImpl.java 223-232](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/BVideoServiceImpl.java#L223-L232)

<a id="f60"></a>

### 60 · P2 · 插件编辑生活用品可回退其他端的修改

**插件模拟**　仅改名称，在插件 GET 与 PUT 间另一端把位置 A 改 B，插件仍补齐旧字段提交，回读成功但位置恢复 A。

**修复与验收**　完整替换携带版本前提或采用局部更新。验证不同字段都保留、同字段冲突明确提示。

[C · background.js 147-173](../../../aio-life-chrome-plugin/capture/background.js#L147-L173) · [S · HouseholdService.java 164-174](../../../aio-life-server/src/main/java/top/aiolife/household/service/HouseholdService.java#L164-L174)

<a id="f61"></a>

### 61 · P2 · 插件允许向远程 HTTP 地址发送手动 Token

**源码确认**　用户自定义非回环 HTTP 服务并填入 Token 后，请求层仍附带授权头，连接没有传输保护。仅此配置受影响。

**修复与验收**　远程要求 HTTPS，保留回环开发例外。验证切换地址清理授权、远程 HTTP 不发送凭据。

[C · config.js 7-10](../../../aio-life-chrome-plugin/shared/config.js#L7-L10) · [C · config.js 37-45](../../../aio-life-chrome-plugin/shared/config.js#L37-L45) · [C · api.js 21-29](../../../aio-life-chrome-plugin/shared/api.js#L21-L29)

<a id="f62"></a>

### 62 · P3 · 契约生成器会把常量路径解析为空

**生成物复核**　两端生成文件都有一个空 GET 键和两条重复空 POST，其中包括隐藏的内部接口。生成与检查共用同一解析逻辑，--check 仍通过。未发现实际客户端调用空路径。

**修复与验收**　显式排除内部接口，解析公开常量，不能解析则失败。增加方法及路径唯一、路径非空和公开法律说明路由断言。

[R · generate-api-contracts.py 30-34](../../../scripts/generate-api-contracts.py#L30-L34) · [R · generate-api-contracts.py 198-207](../../../scripts/generate-api-contracts.py#L198-L207) · [S · LegalPolicyController.java 23-27](../../../aio-life-server/src/main/java/top/aiolife/sso/api/LegalPolicyController.java#L23-L27) · [W · payload.ts 3818](../../../aio-life-front/apps/web-antd/src/api/payload.ts#L3818) · [M · api-payload.ts 4824-4834](../../../aio-life-mobile/src/services/api-payload.ts#L4824-L4834)


## 数据库、定时任务和请求成本

<a id="f63"></a>

### 63 · P2 · 一个活跃用户引发 200 次更新尝试

**隔离 Redis 和任务模拟**　randomMembers 允许重复，实际依赖用负计数采样。仅一个待同步 ID 返回 200 项，实际任务配模拟 Mapper 与存储记录 200 次更新调用和 200 次确认，实际变更最多一行。

**修复与验收**　改为去重采样并保留按时间戳确认。用 1、少于 200、超过 200 个用户及写入失败验收每人每轮最多一次，失败保留。

[S · UserLastActiveStore.java 36-41](../../../aio-life-server/src/main/java/top/aiolife/sso/service/UserLastActiveStore.java#L36-L41) · [S · UserLastActiveSyncTask.java 28-52](../../../aio-life-server/src/main/java/top/aiolife/sso/autotask/UserLastActiveSyncTask.java#L28-L52) · [S · UserLastActiveSyncTask.java 61-72](../../../aio-life-server/src/main/java/top/aiolife/sso/autotask/UserLastActiveSyncTask.java#L61-L72)

<a id="f64"></a>

### 64 · P2 · 导出目录重复获取相同授权数据

**服务模拟计数**　加载当前目录的 29 个 SQL 数据集和 1 个图谱数据集。实际服务触发用户读取 31 次、菜单读取 30 次，共 61 次 Mapper 调用。旧报告的 103 次不适用于当前版本。

**修复与验收**　只在一次目录请求内复用用户及菜单，创建、执行和下载各自重新授权。验收目录规模翻倍时权限查询次数保持常数。

[S · ExportApplicationService.java 47-59](../../../aio-life-server/src/main/java/top/aiolife/export/service/ExportApplicationService.java#L47-L59) · [S · ExportAccessGuard.java 67-73](../../../aio-life-server/src/main/java/top/aiolife/export/service/ExportAccessGuard.java#L67-L73) · [S · ExportSecurityMapper.java 14-20](../../../aio-life-server/src/main/java/top/aiolife/export/mapper/ExportSecurityMapper.java#L14-L20)

<a id="f65"></a>

### 65 · P2 · 反馈分页仍逐行补查关联数据

**源码计数**　每行读取用户、附件、评论数，再逐附件读取对象。N 行、M 个附件的常规路径约增加 3N+M 次 Mapper 调用。Web 已支持翻页。

**修复与验收**　按本页授权范围批量读取用户、评论数和附件，保留可见性过滤。比较 1、20、200 行的调用次数。

[S · FeedbackServiceImpl.java 117-120](../../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java#L117-L120) · [S · FeedbackServiceImpl.java 401-413](../../../aio-life-server/src/main/java/top/aiolife/feedback/service/impl/FeedbackServiceImpl.java#L401-L413) · [S · AttachmentServiceImpl.java 128-150](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/AttachmentServiceImpl.java#L128-L150)

<a id="f66"></a>

### 66 · P2 · 目标列表按每个条件重复读取视图与权限

**源码推算**　20 个周期目标各 3 个条件，逐项路径可触发 60 次视图读取、60 次聚合与 120 次菜单服务调用。未量测数据库实际往返。

**修复与验收**　请求内复用已授权的视图和菜单，合并相同区间及条件的聚合。以同一夹具记录调用数与耗时，校验无权限和二级锁行为。

[S · GoalController.java 64-65](../../../aio-life-server/src/main/java/top/aiolife/record/api/GoalController.java#L64-L65) · [S · GoalCycleService.java 147-160](../../../aio-life-server/src/main/java/top/aiolife/record/service/GoalCycleService.java#L147-L160) · [S · StatisticQueryService.java 89-106](../../../aio-life-server/src/main/java/top/aiolife/statistics/service/StatisticQueryService.java#L89-L106) · [S · HomeSectionAccessGuard.java 23-33](../../../aio-life-server/src/main/java/top/aiolife/record/service/HomeSectionAccessGuard.java#L23-L33)

<a id="f67"></a>

### 67 · P2 · 稀疏运动的历史趋势查询重复扫描

**隔离 PostgreSQL 执行计划**　10 个用户各 2 万行，用户 1 增加 10 种首次运动。10 个分支各过滤 20,010 行，共 200,100 行。一次样本耗时 15.864 ms，临时增加用户、类型、日期降序的有效行覆盖索引后为 3.828 ms。

**修复与验收**　比较稀疏与高频类型、冷热缓存及写放大后决定是否新增索引。每类最近四日结果须相同。只有临时库试验，单次耗时不能外推线上收益。

[S · IExerciseRecordMapper.java 83-98](../../../aio-life-server/src/main/java/top/aiolife/record/mapper/IExerciseRecordMapper.java#L83-L98) · [B · V20261110_01__postgresql_schema.sql 852-855](../../../aio-life-server/sql/migrations/V20261110_01__postgresql_schema.sql#L852-L855)

<a id="f68"></a>

### 68 · P2 · 衣柜私有分类修改阻塞无关用户

**PostgreSQL 双会话**　层级写锁覆盖全库有效分类。A 持有等价锁，B 校验自己的无关私人分类时共享锁达到人为设置的 250 ms 超时。

**修复与验收**　仅有序锁定相关分类和新旧父级，保留公共分类冲突保护。验证不同账号互不等待，同一分类删除、移动与新增仍保持一致。

[S · WardrobeCategoryMapper.java 18-29](../../../aio-life-server/src/main/java/top/aiolife/wardrobe/mapper/WardrobeCategoryMapper.java#L18-L29) · [S · WardrobeCategoryServiceImpl.java 45-77](../../../aio-life-server/src/main/java/top/aiolife/wardrobe/service/impl/WardrobeCategoryServiceImpl.java#L45-L77) · [S · WardrobeItemServiceImpl.java 221-225](../../../aio-life-server/src/main/java/top/aiolife/wardrobe/service/impl/WardrobeItemServiceImpl.java#L221-L225)
