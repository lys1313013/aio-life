# AIO Life 全项目代码评审 · 2026-12-05

**正式上线前，优先修复密码库加密、凭据管理和账号敏感字段的并发更新。** 两端密码库实际使用 ECB，短期 API Key 可以签发独立的长期密钥，登录密码与二级密码并发更新可能相互覆盖。业务上，浏览器插件手动采集封面、移动端保存带照片衣物都有可定位的阻断。性能方面，导出目录一次读取实测执行了 103 次账号与菜单查询。

本次沿鉴权、账号生命周期、密码库、附件上传与引用、衣柜编辑、导出、GitHub 展示和独立 Query 的正常入口做跨仓库审查。P1 表示建议正式上线前修复，P2 表示有具体触发条件、影响面或额外开销，适合排入近期迭代。运行结果、源码推导和仍需测量的影响分别在各项中标明。

## 安全

### 1. P1 · 密码库标注 GCM，实际执行 ECB

Web 和移动端向 `gm-crypto@0.1.12` 传入字符串 `GCM`。安装的实现仅列出 ECB、CBC 两个模式。用固定测试明文和密钥调用本机依赖，项目参数产生的密文与显式 ECB 完全相同。当前密文没有认证标签，同一密钥下相同的明文块会产生相同的密文块。仅验证两端加解密可互通，会把相同的实现错误验成通过。[Web 加密](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/utils/crypto.ts#L61) · [移动端加密](https://github.com/lys1313013/aio-life-mobile/blob/ebbe0563495cad4fd352f652b82b89808bd2b35e/src/pages/vault/services/vault-crypto.ts#L29) · [锁定的依赖版本](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/pnpm-lock.yaml#L6661)

两端采用确实支持认证加密的实现，每次加密独立生成 nonce，密码与备注分别处理。使用合成数据验证跨端互解、相同明文产生不同密文、篡改密文或认证标签后拒绝解密。已有条目在用户成功解锁后由客户端完成受控重加密，先验证新密文可读，再替换旧记录。

### 2. P1 · 短期 API Key 能签发独立的长期密钥

后端验证 API Key 后切换为所属用户身份。创建密钥只检查当前用户 ID，签发时可单独设置到期时间或留空，新记录没有关联原密钥。持有合法短期凭据的一方因此可以获得超过原授权期限的账号访问能力，撤销原密钥也不会撤销新记录。该结论来自拦截器、控制器和持久化路径。[API Key 身份切换](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/interceptor/ApiKeyInterceptor.java#L63) · [全局鉴权分支](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/config/SaTokenConfig.java#L104) · [创建密钥](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/api/ApiKeyController.java#L45) · [独立有效期](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/service/impl/ApiKeyServiceImpl.java#L68)

将密钥创建和管理限定在经过验证的交互式账号会话。用登录会话和 API Key 分别测试管理接口，同时保留 API Key 在其业务接口上的访问能力。Query 授权管理已有校验真实 Bearer 会话的实现可参照。[已有的会话校验](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/query/QueryAccessController.java#L57)

### 3. P1 · 修改登录密码或二级密码会回写其他安全字段的旧值

四条修改／重置路径均先读整行用户，修改一个密码字段，再用 `updateById` 保存整行对象。对当前 MyBatis 映射生成更新语句，已确认同一条 UPDATE 同时写入 `password`、`secondary_password` 和 `role`。两个请求若先后读到同一旧版本，后写入者可恢复已改掉的密码摘要或已撤销的角色。已核实 SQL 写入范围，并发后果由数据库写入顺序推导。[修改登录密码](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L230) · [重置登录密码](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L413) · [设置二级密码](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L482) · [重置二级密码](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L607)

每个操作只更新自己负责的列和审计列。同一密码的并发修改增加旧摘要或版本条件并核对影响行数。回归用例应覆盖登录密码和二级密码同时修改、角色撤销期间修改密码，以及两个请求同时修改同一个密码。

### 4. P1 · 两个客户端把原始密码写入脚本可读存储

Web 解锁密码库时，把用户输入的主密码原文传给 Pinia，随后保存到 `sessionStorage`。页面重新挂载会先取数据，已解锁时立即尝试解密，超时检查在分钟定时器中。移动端另有独立问题，用户勾选“记住密码”后，普通 `uni.setStorageSync` 中会同时保存用户名和登录密码，下次打开登录页可读回。两处分别延长了密码库主密码、账号登录密码在客户端的可读时间。[主密码来源](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/password-manager/index.vue#L238) · [Web 存储](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/store/password-vault.ts#L8) · [页面恢复顺序](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/password-manager/index.vue#L355) · [记住密码开关](https://github.com/lys1313013/aio-life-mobile/blob/ebbe0563495cad4fd352f652b82b89808bd2b35e/src/pages/login/index.uvue#L184) · [移动端存储](https://github.com/lys1313013/aio-life-mobile/blob/ebbe0563495cad4fd352f652b82b89808bd2b35e/src/pages/login/services/remembered-login.ts#L16)

Web 在内存中持有解锁凭据，读取或解密前先判定是否超时，锁定、退出和切换账号时同步清理。移动端使用系统凭据管理能力或只记用户名，并在升级时清理旧存储中的密码字段。

### 5. P1 · MBTI 测试在保存前缺少账号归属校验，完整上游结果进入日志

创建和轮询接口都未把当前账号传给服务。轮询使用服务端统一的第三方凭据和来参 `testId`，将上游预测和匹配结果回传。已登录用户若已知另一个有效测试 ID，应用层没有检查该测试属于谁。创建与轮询还把整个上游响应写入 INFO 日志，其中可能包含测试链接、标识和测评结果。已保存历史的账号过滤覆盖不到创建与轮询阶段。[创建与轮询入口](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/record/api/MbtiController.java#L41) · [创建日志与标识](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/record/service/impl/MbtiResultServiceImpl.java#L63) · [轮询与结果日志](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/record/service/impl/MbtiResultServiceImpl.java#L116) · [已保存历史过滤](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/record/service/impl/MbtiResultServiceImpl.java#L209)

创建成功后保存测试 ID 与账号的绑定，轮询和保存均核对归属。日志只记录内部追踪号、状态和上游耗时。用两个合成账号覆盖创建、轮询、保存、过期的完整生命周期。

### 6. P2 · Web 把第三方测评内容直接作为 HTML 渲染

MBTI 轮询响应和历史详情里的匹配文案最终进入同一列表。转换函数只展开数组或 JSON，模板随后以 `v-html` 插入每项。如果第三方响应或已保存记录含有活动 HTML，浏览器会把该字段当成页面标记处理，构成条件性的脚本注入风险。此项依据数据来源、转换和渲染路径判断。[轮询回填](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/_core/profile/mbti-setting.vue#L102) · [历史详情回填](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/_core/profile/mbti-setting.vue#L209) · [文案转换](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/_core/profile/mbti-setting.vue#L279) · [HTML 渲染](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/_core/profile/mbti-setting.vue#L480)

匹配文案用 Vue 文本插值展示。如产品确实需要部分富文本，限定允许的标记与属性，在同一个渲染入口净化，并覆盖轮询和历史两条路径。

### 7. P2 · 用于生成秘密的两处随机源不适合安全凭据

Web 密码生成器使用 `Math.random()` 选择和排列字符。后端 API Key 使用 Hutool 5.8.36 的 `fastSimpleUUID()`，检查当前安装依赖的调用实现可追到 `ThreadLocalRandom`。这两条路径分别生成可用于实际登录的密码和可直接用于鉴权的密钥。改为浏览器／系统安全随机源及 Java `SecureRandom`，分别验证长度、字符约束和现有凭据格式。[Web 密码生成](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/utils/crypto.ts#L138) · [API Key 生成](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/service/impl/ApiKeyServiceImpl.java#L64) · [Hutool 版本](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/pom.xml#L213)

## 架构与数据生命周期

### 8. P1 · 图谱功能关闭期间注销账号，关系数据可能失去重试入口

仅在配置开启时注册 Neo4j。注销任务取不到图谱仓库时跳过图数据清除，随后删除 PostgreSQL 的用户行。后台按这张表查找待清理账号，因此处理时若图谱模块已关闭、该账号此前确有图谱数据，重新启用模块后也找不到原任务。现有隐私说明明确包含关系图谱的持续清理。触发条件是模块配置变化或实例配置不一致。[图谱开关](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/config/Neo4jConfig.java#L24) · [可选清理与完成顺序](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/service/AccountErasureService.java#L40) · [重试扫描](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/mapper/AccountErasureMapper.java#L20) · [删除账号行](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/mapper/AccountErasureMapper.java#L43) · [用户可见的注销说明](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/resources/legal/policies.json#L35)

为有数据的存储后端持久记录清理进度，终态以各项完成为条件。验收应同时覆盖从未使用图谱、曾有图谱但处理时关闭、重启图谱后重试三种情况。

### 9. P2 · Web 登录过期弹窗允许换账号，旧页面状态没有随身份一起重置

默认过期模式使用弹窗，当前页保持挂载。弹窗使用普通登录表单，认证成功后只更新用户信息和权限码、关闭弹窗。完整退出流程里的状态重置没有在身份改变时执行。共享浏览器同一标签页中，若用另一个账号完成过期登录，页面已有列表、已解锁的密码库内容等可能继续显示前一账号的数据。影响在客户端已加载的数据，复核真机或浏览器行为时应使用两个合成账号。[默认设置](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/packages/@core/preferences/src/config.ts#L29) · [弹窗与登录表单](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/layouts/basic.vue#L307) · [过期处理](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/api/request.ts#L49) · [重新登录分支](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/store/auth.ts#L89) · [退出时的重置](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/store/auth.ts#L135)

登录前后比较稳定账号 ID。同一账号可以保留工作现场，换账号时先清理账号相关缓存、解锁状态与已挂载页面，再加载新账号的初始数据。

## 性能

### 10. P2 · 导出目录一次读取执行 103 次账号和菜单查询

目录遍历每个数据集，逐项开启独立授权检查，每次读取当前用户和所有有效菜单。用隔离 PostgreSQL、实际目录和 Mapper 统计一次 `catalog()`，51 个数据集、49 个可用，执行了 **52 次用户 SELECT、51 次菜单 SELECT**。测试关闭图谱、使用模拟登录会话，数字只统计这两类 SQL。数据集越多，目录请求的数据库往返越多。[目录循环](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/export/service/ExportApplicationService.java#L50) · [逐项鉴权](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/export/service/ExportAccessGuard.java#L67) · [实际查询](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/export/mapper/ExportSecurityMapper.java#L14)

在单次目录请求内一次读取账号与菜单，再逐项计算可见性。创建、执行和下载导出仍在各自操作时重新鉴权。回归时同时断言 SQL 次数不随数据集数增长，以及撤销权限后的新请求立即生效。

### 11. P2 · Web GitHub 仓库列表只能看到前 100 条，统计最多追加 60 个串行请求

Web 仓库列表仅调用默认第一页，后端每页向 GitHub 请求 100 个仓库，表格的每页 10 条仅在本地数据内翻页。符合上游列表条件的第 101 个仓库起无法在 Web 看到。此外，页面对前 30 个仓库逐一等待贡献者请求，fork 仓库再查一次来源信息。满 30 个仓库时共追加 30 至 60 个串行请求。列表会先显示，后续统计陆续补齐。[列表加载](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/coding/github/index.vue#L175) · [默认页码](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/api/core/github.ts#L86) · [每页 100 条](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/record/service/CodingPlatformService.java#L61) · [统计请求循环](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/coding/github/index.vue#L135) · [页面分页](https://github.com/lys1313013/aio-life-front/blob/d26a219e81483e579e028aaaa3871f0df22b0ebe/apps/web-antd/src/views/coding/github/index.vue#L477)

让列表支持服务端分页，优先加载当前可见仓库的统计，以有限并发和短时缓存控制第三方配额。用超过 100 个仓库、含普通仓库和 fork 的夹具验证后续页与统计请求量。

### 12. P2 · Query 每次成功执行都两次同步刷写审计文件

同一进程的审计写入共用一个同步方法，每次打开文件、写入并执行 `force(true)`。正常查询分别持久化开始事件和成功事件。并发请求争用同一把锁，刷盘耗时直接占用请求处理时间。代码确认了同步点和次数，生产磁盘耗时与吞吐影响仍需实测。[同步范围](https://github.com/lys1313013/aio-life-query/blob/250ad65998dadd703ba3022d435637f42db2ca78/src/main/java/top/aiolife/query/QueryAudit.java#L29) · [强制刷盘](https://github.com/lys1313013/aio-life-query/blob/250ad65998dadd703ba3022d435637f42db2ca78/src/main/java/top/aiolife/query/QueryAudit.java#L54) · [开始审计](https://github.com/lys1313013/aio-life-query/blob/250ad65998dadd703ba3022d435637f42db2ca78/src/main/java/top/aiolife/query/QueryService.java#L119) · [成功审计](https://github.com/lys1313013/aio-life-query/blob/250ad65998dadd703ba3022d435637f42db2ca78/src/main/java/top/aiolife/query/QueryService.java#L144)

先测并发时审计锁等待、刷盘延迟和查询 P95。若该路径主导耗时，可复用文件句柄、合并多个请求的持久化刷写，并在应答前确认所需审计事件已持久化，覆盖磁盘故障场景。

## 接口设计与跨端行为

### 13. P1 · Chrome 插件手动采集封面的上传与提交都违反附件契约

插件上传只允许 `read`、`movie`、`device`、`wardrobe_item`，后端扩展鉴权也只接受这四个值。实际上传服务按附件枚举精确匹配，对应的是 `read_cover`、`movie_cover`、`device_cover`、`wardrobe_item_cover`。比对当前两组值，交集为空。即使上传成功，豆瓣手动采集和采购导入的提交还把 `fileId` 限为 32 字符，而服务端生成的附件 UUIDv4 长 36；提交校验也继续比较旧业务类型。影响插件手动采集图书、电影、设备和衣物的封面。现有插件测试模拟返回数字字符串，掩盖了真实边界。[插件上传校验](https://github.com/lys1313013/aio-life-chrome-plugin/blob/3983040a70a1a881b5143be385b87e011b94cec0/capture/background.js#L100) · [扩展上传权限](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/interceptor/BrowserExtensionAuthInterceptor.java#L31) · [上传入口](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/record/service/FileAccessService.java#L21) · [附件枚举](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/record/enums/AttachmentBizType.java#L16) · [豆瓣提交](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/capture/service/DoubanCaptureService.java#L154) · [采购提交](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/capture/service/PurchaseCaptureService.java#L186) · [附件归属和类型校验](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/capture/service/CaptureSecurity.java#L37) · [现有测试夹具](https://github.com/lys1313013/aio-life-chrome-plugin/blob/3983040a70a1a881b5143be385b87e011b94cec0/tests/ui.test.js#L151)

插件、扩展鉴权、业务提交共用现行附件类型，并使用 `AttachmentKey` 校验附件标识。以真实格式执行四类从选图、上传、提交到重新读取封面的契约测试，保留文件归属校验。[附件标识规范](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/core/id/AttachmentKey.java#L7)

### 14. P1 · 移动端衣柜上传成功后，合法的附件 ID 被保存表单拒绝

页面把上传响应的 `file.id` 写回表单，提交时用仅接受十进制字符串的业务 ID 校验器处理 `fileId`。用实际表单转换函数和随机生成的合法 UUIDv4 验证，有图片时抛出“ID数据异常”，无图片时可正常生成请求。已有照片的衣物编辑也会经过同一校验。衣柜的 3 条单测通过，其中的附件夹具是十进制字符串。[上传回填](https://github.com/lys1313013/aio-life-mobile/blob/ebbe0563495cad4fd352f652b82b89808bd2b35e/src/pages/goods/wardrobe-edit.uvue#L91) · [表单提交校验](https://github.com/lys1313013/aio-life-mobile/blob/ebbe0563495cad4fd352f652b82b89808bd2b35e/src/pages/goods/services/wardrobe/contract.ts#L5) · [衣柜测试夹具](https://github.com/lys1313013/aio-life-mobile/blob/ebbe0563495cad4fd352f652b82b89808bd2b35e/tests/wardrobe-contract.test.mjs#L7) · [后端附件格式](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/core/id/AttachmentKey.java#L7)

把业务记录 ID 和公开附件 ID 分别校验，以真实格式覆盖新增、保留原图编辑、换图和移除图片。

### 15. P2 · 衣物编辑返回成功，数据库仍保留已清空的分类、价格和购买日期

移动端按表单契约发送 `null`。后端用新实体执行默认 `updateById`，三列都跳过空值。隔离 PostgreSQL 中调用真实服务与 Mapper，将三项清空并修改名称后重读，名称已更新，分类仍为 `7`，价格仍为 `98.50`，日期仍为 `2026-01-01`。附件协作对象在此验证中使用空替身。所有调用该更新接口的客户端都会受到这一写入语义影响。[客户端清空语义](https://github.com/lys1313013/aio-life-mobile/blob/ebbe0563495cad4fd352f652b82b89808bd2b35e/src/pages/goods/services/wardrobe/contract.ts#L5) · [实际更新](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/wardrobe/service/impl/WardrobeItemServiceImpl.java#L59) · [字段更新策略](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/wardrobe/pojo/entity/WardrobeItemEntity.java#L48)

在衣物更新中显式写入可清空列，规定完整表单里空值的含义。回归测试同时断言接口成功、重新读取为空、其他字段仍正确。

### 16. P2 · 后端公开签发的五分钟 Query 令牌无法用于默认 Query 网关

业务后端的公开接口会返回 `aqt_` 令牌、`aio-life-query` 受众及 300 秒有效期。主仓库默认编排将网关接到 `check-token`，该路径验证登录 Token 或 API Key，网关也只接受 `login` 和 `api_key` 两种凭据类型。签发接口有独立的旧验证路径，和当前默认部署的消费路径不一致。当前网关文档明确列出登录 Token 和 API Key 两种支持方式。[公开签发接口](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/query/QueryAccessController.java#L34) · [令牌内容与有效期](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/query/QueryAccessService.java#L67) · [默认编排](https://github.com/lys1313013/aio-life/blob/7cf3d425ecb1c0f4f938e96e07ae3895d3699a95/docker-compose-query.yml#L13) · [后端验证入口](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/query/QueryAccessController.java#L67) · [网关接受的凭据类型](https://github.com/lys1313013/aio-life-query/blob/250ad65998dadd703ba3022d435637f42db2ca78/src/main/java/top/aiolife/query/AccessClient.java#L43)

确定当前支持的授权方式，核实外部调用方后收敛公开签发、撤销、OpenAPI 和部署入口，让文档中的每一种公开凭据都能通过默认部署完成一次查询。

## 处理顺序与验证范围

1. **先保护已有秘密和账号状态。** 优先处理第 1 至 5 项，密码库变更要同时验证新密文、已有条目的重加密和两端互通。
2. **再打通日常写入与注销。** 第 8、13 至 15 项应覆盖真实附件格式、数据库回读及图谱停启后的清理。类型生成和单仓库单测都通过时，这些跨仓库场景仍可能失败。
3. **性能先从导出目录下手。** 第 10 项已有精确查询次数，改动收益容易复核。GitHub 页可同时解决列表完整性和串行请求；Query 审计先采样锁等待及磁盘延迟。
4. **把 Web 全量测试恢复为可判定的门禁。** 优先修复个人中心路由 mock，再分别复核聊天滚动与首页编辑的五个断言。

| 范围 | 本次实际结果 |
| --- | --- |
| 主仓库 | Python 测试 22/22 通过。跨端契约生成校验通过，涉及 149 个请求模型、169 个响应模型、252 个类型化响应、172 个请求体路由、198 个 GET 路由。 |
| 后端 | 架构、持久化、导出、凭据、注销、扩展认证与采集、衣柜以及 PostgreSQL、Neo4j 等 22 组专项共 140/140 通过。独立 Flyway 工具 `verify` 通过，含 24 个单测和 3 个集成测试。实体映射专项按仓库设置只读访问本机配置库。 |
| Query | Maven 全量 111/111、元数据 Python 测试 7/7 通过，执行存储用例使用临时 Redis。 |
| Chrome 插件 | 单测 102/102 通过。另行比对插件上传白名单和服务端枚举，四类封面的共同值为零。 |
| 移动端 | Node 22.21.1 下 `npm test` 全量 663/663 通过。另用实际衣柜转换函数验证 UUIDv4 被拒绝。 |
| Web | Node 22.21.1 全量 141 个套件通过、3 个失败，948 个用例通过、5 个失败，另有 2 个未处理错误。个人中心套件的 `vue-router` mock 缺少 `createRouter`，其余 5 个断言涉及聊天滚动 3 项和首页阅读／观影编辑 2 项。单独选择的关键业务套件 14 组、121/121 通过。默认 Node 25.8.2 下另有存储相关失败，该次为 929 通过、24 失败。 |
| 专项验证 | 安装的密码库依赖模式比对、MyBatis 账号更新 SQL 列检查、隔离 PostgreSQL 的衣物清空及导出目录查询计数。未测生产 P95、真实第三方平台、完整 Hasura/Connector 部署、浏览器交互及移动真机。 |

已复核三处早期问题在当前版本的变化。管理员创建用户要求填写密码，消息会话接口已分页，独立 Query 的完整目录只做一次账号授权。对应源码可作为现有实现继续维护。[创建用户密码必填](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/pojo/req/UserCreateReq.java#L25) · [消息页与游标](https://github.com/lys1313013/aio-life-server/blob/e0d18b4626cc3c56e49a65346625c401db2305e3/src/main/java/top/aiolife/sso/api/MessageController.java#L58) · [查询目录鉴权](https://github.com/lys1313013/aio-life-query/blob/250ad65998dadd703ba3022d435637f42db2ca78/src/main/java/top/aiolife/query/QueryService.java#L41)

## 代码版本

本地六个 `main` 工作区的评审起点如下。上文代码链接固定到相应提交，便于后续修复后继续复核本次结论。

| 仓库 | 提交 |
| --- | --- |
| aio-life | [7cf3d425e](https://github.com/lys1313013/aio-life/commit/7cf3d425ecb1c0f4f938e96e07ae3895d3699a95) |
| aio-life-server | [e0d18b462](https://github.com/lys1313013/aio-life-server/commit/e0d18b4626cc3c56e49a65346625c401db2305e3) |
| aio-life-front | [d26a219e8](https://github.com/lys1313013/aio-life-front/commit/d26a219e81483e579e028aaaa3871f0df22b0ebe) |
| aio-life-mobile | [ebbe05634](https://github.com/lys1313013/aio-life-mobile/commit/ebbe0563495cad4fd352f652b82b89808bd2b35e) |
| aio-life-query | [250ad6599](https://github.com/lys1313013/aio-life-query/commit/250ad65998dadd703ba3022d435637f42db2ca78) |
| aio-life-chrome-plugin | [3983040a7](https://github.com/lys1313013/aio-life-chrome-plugin/commit/3983040a70a1a881b5143be385b87e011b94cec0) |
