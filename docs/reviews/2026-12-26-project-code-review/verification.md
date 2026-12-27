# 历史问题复核与验证记录

[返回本次结论](README.md) · [查看详细证据](findings.md)

## 历史问题复核

按本地当前实现合并重复问题。下表 A、B、C 分别对应 [11 月 25 日](../2026-11-25-project-code-review/README.md)、[12 月 5 日](../2026-12-05-project-code-review/README.md)、[12 月 12 日](../2026-12-12-project-code-review/README.md)。A、C 使用原等级和序号，C 的 P2 依原表从上到下编号。B 使用原报告的连续序号。「已改」说明原路径的代码已有对应调整，部署和实际数据处理另行核实。

| 历史编号 | 当前判定与证据 |
| --- | --- |
| A P1-01 | 已改。后台建号不再使用固定密码，见 [创建请求](../../../aio-life-server/src/main/java/top/aiolife/sso/pojo/req/UserCreateReq.java#L25) 和 [创建逻辑](../../../aio-life-server/src/main/java/top/aiolife/sso/service/impl/UserServiceImpl.java#L353)。未检查历史账号。 |
| A P1-02、B 2、C P1-03 | 仍在。F04，密钥管理仍缺交互会话限制。 |
| A P1-03、B 7、C P1-04 | 部分已改。[Web 生成器](../../../aio-life-front/apps/web-antd/src/utils/crypto.ts#L35-L51) 已用浏览器安全随机源，后端见 F05。 |
| A P1-04、B 1、C P1-01 | 已改为认证加密，见 [Web 密码库](../../../aio-life-front/apps/web-antd/src/utils/vault-key.ts#L40-L66) 与本次两端专项测试。未核实存量密文迁移。新增重试和并发写入见 F14、F15。 |
| A P1-05/06、B 4、C P1-02 | 部分已改。[Web 状态](../../../aio-life-front/apps/web-antd/src/store/password-vault.ts#L4-L21) 持有内存密钥，移动端主动记住登录密码仍存在，见 F09。 |
| A P1-07、B 9、C P1-06 | 缩小结论。完整浏览器中聊天正文重新拉取，顶部通知仍短暂显示上一账号的内容，见 F01。 |
| A P1-08 | 仍在。F07，失败次数非原子累加。 |
| A P1-09、P2-14，B 13 | 换服务地址时旧授权处理、视频时长断言和手动封面上传契约已改。[插件上传](../../../aio-life-chrome-plugin/capture/background.js#L137-L139) 与 [服务端校验](../../../aio-life-server/src/main/java/top/aiolife/capture/service/CaptureSecurity.java#L33-L41) 对应。远程 HTTP 风险另见 F61。 |
| A P1-10、P2-01，B 5/6，C P1-07、P2-07 | 发起账号归属、供应商文案与完整响应日志已改。见 [后端归属校验](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/MbtiResultServiceImpl.java#L110-L153) 和 [Web 文本渲染](../../../aio-life-front/apps/web-antd/src/views/_core/profile/mbti-setting.vue#L323-L336)。并发写另见 F13。 |
| A P2-02、C P2-08 | 默认部署路径已改。[管理端口](../../../docker-compose.yml#L92-L96) 限回环，模拟公开网关对内部路径返回 404，未覆盖外部反向代理。 |
| A P2-03 | 先移除待处理标记的问题已改为落库后按时间戳确认。新发现重复抽样见 F63。 |
| A P2-04 | 普通附件自动回收已移除，见 [附件设计](../../../aio-life-server/docs/附件与来源表设计.md#L50)。F18 是独立的导出清理，F24 是客户端提示。 |
| A P2-05 | 主路径已改为[会话分页和会话操作](../../../aio-life-server/src/main/java/top/aiolife/sso/api/MessageController.java#L72-L105)，旧列表接口仍需关注调用规模。会话状态另见 F51、F52。 |
| A P2-06、C P2-01 | 原待办模型已替换。[移动端](../../../aio-life-mobile/src/pages/tasks/services/board.ts#L31-L57) 分页拉取项目和任务。删除项目解除任务归属，删除任务同步删除步骤，见 [项目](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TaskServiceImpl.java#L157-L165) 与 [步骤](../../../aio-life-server/src/main/java/top/aiolife/record/service/impl/TaskServiceImpl.java#L286-L299)。 |
| A P2-07、C P2-02 | 已改为[目录批量授权](../../../aio-life-query/src/main/java/top/aiolife/query/QueryService.java#L40-L59) 和 [Web 单次概览](../../../aio-life-front/apps/web-antd/src/views/data-query/models/index.vue#L111-L123)。 |
| A P2-08/09/10 | 回复 UUID、提出者预览、Web 仅首 50 条已改。见 [移动回复](../../../aio-life-mobile/src/pages/admin/services/index.ts#L40-L43)、[预览](../../../aio-life-server/src/main/java/top/aiolife/record/service/FilePreviewGuard.java#L119-L127)、[Web 翻页](../../../aio-life-front/apps/web-antd/src/views/my-hub/feedback/index.vue#L49-L60)。逐行查询仍在，见 F65。 |
| A P2-11 | 两端 OperationPage 已生成具体 items 与数字 total，见 [Web](../../../aio-life-front/apps/web-antd/src/api/payload.ts#L5413-L5418) 和 [移动](../../../aio-life-mobile/src/services/api-payload.ts#L5413-L5418)。常量路由另见 F62。 |
| A P2-12/13 | H5 旧标签清会话和 Web 荣誉图片阻塞仍在，见 F12、F23。 |
| B 3 | 部分已改。用户名和邮箱已排除，普通改密仍可能写回另一密码与角色，见 F06。 |
| B 8、C P1-08 | 图谱停用时注销仍可能失去重试依据，见 F19。 |
| B 10/11 | 导出目录重复授权仍在，当前实测是 61 次 Mapper 调用。GitHub 仓库已分页，统计串行仍在。见 F64、F54。 |
| B 12、C P2-10 | 保留待量化。见下方性能边界。 |
| B 14/15 | [移动衣柜](../../../aio-life-mobile/src/pages/goods/services/wardrobe/contract.ts#L23-L35) 已接受附件键，[衣物更新](../../../aio-life-server/src/main/java/top/aiolife/wardrobe/service/impl/WardrobeItemServiceImpl.java#L75-L80) 显式清空字段。未复跑原整套跨端流程。 |
| B 16 | 默认 Query 凭据协议未统一，见 F58。 |
| C P1-05 | 部分已改。GitHub 贡献日历已切换客户端，微信读书和近期提交仍存在，见 F10。 |
| C P2-03 | [活动列表](../../../aio-life-server/src/main/java/top/aiolife/record/service/EventRecordService.java#L41-L44) 已批读附件，相应专项测试 4 项通过。 |
| C P2-04/05 | [设备](../../../aio-life-mobile/src/pages/goods/devices.uvue#L256-L301) 与 [视频](../../../aio-life-mobile/src/pages/records/video.uvue#L180-L221) 已分页，设备卸载释放但筛选仍累积，见 F53。[最近观看](../../../aio-life-mobile/src/pages/records/video-edit.uvue#L185-L192) 已只读。 |
| C P2-06/09 | 存储故障返回 404、插件远程 HTTP 两项仍在，见 F21、F61。 |

## 本次执行的验证

| 范围 | 结果与边界 |
| --- | --- |
| 主仓库 | `python3 -B scripts/generate-api-contracts.py --check` 一致。187 个请求模型、220 个响应模型、307 个类型化响应、202 条请求体路由和 223 条 GET 路由。Python 测试 17/17。常量路径错误仍能通过，见 F62。 |
| 编排和网关 | `bash scripts/test-compose.sh` 通过，`bash scripts/test-run.sh` 80 个模拟场景通过。隔离 Nginx 1.30.6 用原配置和模拟上游验收路由与上传边界。未实际部署。 |
| 业务后端 | 将当前源码连同未跟踪的增量、模型、测试复制到临时目录。在独立 PostgreSQL 18、Redis、MinIO 容器和关闭定时调度的条件下执行。临时空库 66 个迁移校验通过，17 个测试类 82/82，无跳过。构建目标 Java 21，Maven 测试日志显示运行 JVM 25.0.1，未在相同 JVM 21 上复跑整组。 |
| 已有库升级 | `mvn -o -f tools/flyway/pom.xml -Dit.test=ExerciseTypeMigrationIT verify`。26 个单测与 1 个专项集成测试通过。隔离 PostgreSQL 18.6 从前 65 个迁移升级，覆盖预置冲突、回滚、重试和再次迁移零变更。其余 Flyway IT 未全跑。 |
| Web | Vitest 8 个文件 57/57，覆盖请求、微信认证、MBTI、聊天、运动、时迹。密码库另 4/4。此前 ChatWindow 失败的套件本轮通过。Vite + Playwright Chromium 使用虚构双账号、拦截全部业务接口，标读及发送返回 401 两个场景均重新加载聊天，另以延迟 3.2 和 4.2 秒两次确认顶部通知残留。 |
| 移动端 | 21 个定向文件 212/212，含请求、分页、图片、衣柜、设备、运动、消息、账本和页面生命周期。另有财务 24/24、密码库 16/16、评审期间新增的桌面组件场景 6/6。各组可能重叠，不合计。未跑真机、全平台构建或包体检查。 |
| Query | 临时 Redis 下 `mvn -o -B -ntp test -DfailIfNoTests=true` 124/124，策略 Python 测试 2/2。8 个样例编译及 SQL 生成通过。独立 PostgreSQL 18 双用户夹具、只读角色，指定月份返回本人 8 条，私有他人及已删除分类为空，长 ID 精确命中 1 条。另复现 F57。未运行完整网关身份链。 |
| 插件 | Node 测试 154/154。另以模拟页面和传输复现切分 P 乱序、生活用品并发覆盖。未使用真实浏览器账号采集。 |

后端 17 类可用以下选择器在已隔离的测试环境复跑，不能仅凭 test profile 认定数据源隔离。

```bash
mvn -B -o -ntp test -Dtest=ExerciseTypeIntegrationTest,ExerciseRecordControllerIntegrationTest,StatisticGoalIntegrationTest,TimeRecordControllerIntegrationTest,TaskControllerIntegrationTest,DeviceExpenseIntegrationTest,AccountErasureServiceTest,AccountErasureMapperTest,ApiKeyHttpTest,CoreDependencyArchitectureTest,PersistenceArchitectureTest,WardrobeUpdateFieldsTest,EventRecordListAttachmentsTest,McpJsonContractTest,McpToolRegistryTest,AttachmentServiceImplTest,PhysicalTableEntitySelectIntegrationTest
```

## 性能与证据边界

- 独立 Query 的[审计文件写入](../../../aio-life-query/src/main/java/top/aiolife/query/QueryAudit.java#L34-L63)在同步锁内强制落盘，[成功执行](../../../aio-life-query/src/main/java/top/aiolife/query/QueryService.java#L129-L145)至少记录开始和结束两次。这是明确的持久化保证。未测目标卷锁等待与 P95，本次不计为缺陷，建议在保留审计语义下先测并发和尾延迟。
- 临时程序、MockMvc、JShell、内存转译、H2 与等价 SQL 用于隔离特定行为。部分专项加载了本地已有编译产物。仅明确标注的流程运行了页面、实际 Mapper 或完整测试类。未把模拟发送视为真实送达，也未把查询调用次数作为生产时延。
- 未查询真实业务数据，未迁移目标库，未向第三方发送消息，未发布镜像。未验证线上配置、生产并发、真实飞书或微信、Neo4j 停启、全量 UI 视口和主题。历史报告、现有 CI 和本次局部测试都不能证明未覆盖路径通过。
