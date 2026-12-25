# AIO Life

All-in-One 人生管理系统，围绕时迹、目标与待办，管理阅读、运动、财务、物品、会员及其他生活记录，提供首页看板、统计和数据导出。

项目仍在开发中。本仓库维护跨端需求、技术方案、编排配置和开发脚本。各客户端与服务使用独立 Git 仓库。

## 仓库与文档

| 仓库 | 职责 | 开发入口 |
| --- | --- | --- |
| [aio-life-front](https://github.com/lys1313013/aio-life-front) | Web 客户端：Vue Vben Admin、Ant Design Vue、pnpm monorepo | [README](https://github.com/lys1313013/aio-life-front/blob/main/README.md)、[开发规范](https://github.com/lys1313013/aio-life-front/blob/main/AGENTS.md) |
| [aio-life-server](https://github.com/lys1313013/aio-life-server) | 统一业务 API：Spring Boot、Java 21、MyBatis-Plus、PostgreSQL、Redis、MinIO | [README](https://github.com/lys1313013/aio-life-server/blob/main/README.md)、[开发规范](https://github.com/lys1313013/aio-life-server/blob/main/AGENTS.md) |
| [aio-life-mobile](https://github.com/lys1313013/aio-life-mobile) | uni-app x Vapor，H5、微信小程序与 App | [README](https://github.com/lys1313013/aio-life-mobile/blob/main/README.md)、[开发规范](https://github.com/lys1313013/aio-life-mobile/blob/main/AGENTS.md) |
| [aio-life-query](https://github.com/lys1313013/aio-life-query) | Java 21、MyBatis，独立只读查询 PostgreSQL 18+ | [README](https://github.com/lys1313013/aio-life-query/blob/main/README.md) |
| [aio-life-chrome-plugin](https://github.com/lys1313013/aio-life-chrome-plugin) | B 站进度、豆瓣书影与购物页面采集 | [README](https://github.com/lys1313013/aio-life-chrome-plugin/blob/main/README.md) |

查找需求、API 契约、上线步骤与历史验收，先看[文档目录](docs/README.md)。跨仓库约定见 [AGENTS.md](AGENTS.md)。各端运行时版本以自身配置和 README 为准。新库通过现行 Flyway 建表和种子脚本初始化，已有库按其迁移历史升级。[数据库初始化与验证](aio-life-server/docs/数据库初始化与验证.md)

## 初始化与启动

准备 Git 与 GitHub SSH 授权、JDK 21、Maven、Node.js 和相应包管理器。Web 使用仓库 `packageManager` 固定的 pnpm，移动端使用 npm。跨仓库统一推送使用 GitHub CLI。

```bash
git clone https://github.com/lys1313013/aio-life.git
cd aio-life
./scripts/setup-repositories.sh
```

脚本通过 SSH 克隆 Web、后端、移动端和 Query。浏览器插件按需单独克隆到同名目录。主仓库不跟踪子仓库文件或提交指针。当前 `aio-life-mac/` 仅为空目录，尚无可启动项目。

先按后端 README 准备数据库、Redis、环境变量及业务库结构，再从主仓库安装客户端依赖。[后端 README](https://github.com/lys1313013/aio-life-server/blob/main/README.md)

```bash
(cd aio-life-front && corepack enable && pnpm install --frozen-lockfile)
(cd aio-life-mobile && npm ci)
```

移动端需要覆盖默认配置时，可将 `aio-life-mobile/.env.example` 复制为 `aio-life-mobile/.env.local` 后编辑。按[本地 Query 配置](#本地-query-配置)准备只读连接后，在主仓库启动后端、Web、移动端 H5 和 Query。

```bash
./start.sh
```

所有服务的日志输出到当前终端。按 `Ctrl+C` 或后端、Web、移动端 H5 中任一服务退出后，脚本会停止本次启动的服务。也可以单独启动其中一个服务。

```bash
./aio-life-server/start.sh
./aio-life-front/start.sh
./aio-life-mobile/start.sh
./aio-life-query/start.sh
```

默认本地入口如下；端口被覆盖时以启动日志为准：

| 服务 | 地址 | 说明 |
| --- | --- | --- |
| Web | <http://localhost:5666> | 开发代理将 `/api` 转发到本地业务后端 |
| 移动端 H5 | <http://localhost:5180> | `AIO_API_PROXY_TARGET` 可覆盖后端代理目标 |
| 业务 API | <http://localhost:45678/api> | 供客户端、插件及 MCP 接入 |
| 后端健康检查 | <http://localhost:45679/actuator/health> | 独立管理端口，健康响应不代表业务验收通过 |
| Query API | <http://127.0.0.1:45680> | Web 开发代理通过 `/query-api` 访问网关，后端通过 `/graphql` 获取目标查询进度 |

敏感配置通过 `AIO_LIFE_*` 环境变量注入。Maven 不自动加载 `.env`；根目录 [.env.example](.env.example) 仅为配置参考，完整必填项见后端 README。移动端 `VITE_*` 配置会进入客户端包，不能存放密钥；真机访问开发后端需使用设备可达的地址。微信上传、App 工具链及平台验证见各端 README。

### 本地 Query 配置

根目录 `./start.sh` 默认调用 [aio-life-query/start.sh](aio-life-query/start.sh)，自动启用后端 Query 鉴权、同步服务密钥并设置目标查询地址。Query 脚本使用 Docker Compose 从当前源码构建一个直连 PostgreSQL 的容器。启动前准备 Docker 和 OpenSSL，首次构建还需访问上游镜像和 Maven 仓库。

在 [aio-life-query](aio-life-query/README.md) 仓库的 `.env.local` 中保存容器可达的[专用只读连接](aio-life-query/deploy/readonly-account.sql.example)。以下为 Docker Desktop 访问宿主机 PostgreSQL 的示例，凭据中的特殊字符需 URL 编码。文件已被 Git 忽略，建议将权限设为 `600`。

```dotenv
AIO_QUERY_DATABASE_URL='postgresql://aio_query_read:replace-me@host.docker.internal:5432/aio_life'
```

终端导出的 `AIO_QUERY_DATABASE_URL` 优先。网关通过 `host.docker.internal` 访问后端。Redis 默认复用后端的配置，回环地址自动转换为 `host.docker.internal`，可通过 `AIO_QUERY_REDIS_HOST/PORT/PASSWORD` 覆盖。

Query 缺少配置、启动失败或提前退出时，终端会显示原因，后端、Web 和移动端 H5 继续运行。停止时清理本次启动的 Query 容器，保留审计卷。

## AI Skill

[AIO Life API Skill](aio-life-server/src/main/resources/skills/aio-life-api/SKILL.md) 由后端仓库维护。连接 [业务 MCP](aio-life-server/docs/mcp/streamable-http.md#技能发现与读取) 后可通过 Skills、资源或只读工具获取。启用 API 文档时，匿名请求 `GET /api/docs/skills/aio-life-api/SKILL.md` 即可获取 Markdown 原文。调用方式见[后端指南](aio-life-server/docs/AI接口调用指南.md)。

本地使用符号链接引用项目版本，无需复制或同步文件。在主仓库目录首次安装：

```bash
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
ln -s "$(pwd)/aio-life-server/src/main/resources/skills/aio-life-api" "${CODEX_HOME:-$HOME/.codex}/skills/aio-life-api"
```

已有同名目录时先核对并迁移其中需要保留的通用内容，再替换为符号链接，不强制覆盖。以后只编辑仓库内版本；移动项目目录后需更新本地链接。凭据通过 `AIO_LIFE_API_TOKEN` 提供，私有部署地址通过 `AIO_LIFE_API_BASE_URL` 提供，不写入 Skill。

## 镜像编排

根目录 [docker-compose.yml](docker-compose.yml) 运行已发布的 Web 和后端镜像，Web 映射到 `8080`，后端映射到 `45678` 和 `45679`。它不从本地源码构建，也不包含 PostgreSQL、Redis、MinIO 或数据库初始化；依赖服务和库结构须先准备完成。

在本地 `.env` 中补齐后端配置，再使用 `docker compose up -d`。依赖地址必须能从容器访问，不能直接照抄示例中的 `localhost`；镜像仓库需要相应拉取权限。部署时将管理端口 `45679` 限制在受信网络，具体镜像构建和发布步骤见各端 README。

### 独立启动 Query

[docker-compose-query.yml](docker-compose-query.yml) 使用独立项目名 `aio-life-query`，只运行 `aio-life-query` 一个容器。它向现有业务后端校验凭据，通过 MyBatis 和专用只读账号查询 PostgreSQL 18+。Redis 复用后端的 `AIO_LIFE_REDIS_HOST/PORT/PASSWORD`，可用 `AIO_QUERY_REDIS_HOST/PORT/PASSWORD` 覆盖，仅使用 `aioQuery:` 前缀的限流和并发键。

1. 启动主 Compose 和已有依赖。Query 通过共享的 `aio-life` 网络访问 `http://backend:45678/api/internal/query/access/check-token`，Web 通过 `aio-life-query:45680` 访问 Query。不同网络名可以设置 `AIO_QUERY_BACKEND_NETWORK`。后端在其他主机时，指定容器可达的 `AIO_QUERY_ACCESS_URL`，并准备好 Query 和反向代理共用的网络。
2. 在根目录 `.env` 中按 [.env.example](.env.example) 配置 `AIO_LIFE_QUERY_ACCESS_ENABLED=true`、`AIO_LIFE_QUERY_ACCESS_SERVICE_KEY` 和同值的 `AIO_QUERY_SERVICE_KEY`。目标自动进度需要 `AIO_LIFE_GOAL_QUERY_URL=http://aio-life-query:45680/graphql`。后端配置发生变化时，用主 Compose 更新后端容器。
3. 在 `AIO_QUERY_DATABASE_URL` 中填写从 **Query 容器** 可达的只读 PostgreSQL URI。按[只读账号示例](aio-life-query/deploy/readonly-account.sql.example)核对列权限、默认只读和 5 秒查询时限。可沿用符合条件的现有账号。数据库访问控制需允许 Query 所在网络。生产建议将 `AIO_QUERY_GATEWAY_IMAGE` 固定到直连版本的标签或 digest。
4. 在主仓库执行以下命令。首次从多容器版本切换时先阅读[升级步骤](aio-life-query/docs/Docker与GitHubActions.md#从多容器版本升级)，保留审计卷。若 PostgreSQL 按 Docker 来源网段授权，保留已有的 `aio-life-query_database-outbound` 网络，避免执行会重建该网络的 `down`。编排使用 [`gw_priority`](https://docs.docker.com/reference/compose-file/container-spec/#gw_priority) 将默认出口固定到该网络，同网段的后端仍走 `aio-life`。先用新镜像验证连接，切换后只移除确认过的旧 Query 组件。

```bash
docker compose -f docker-compose-query.yml config --quiet
docker compose -f docker-compose-query.yml pull
docker compose -f docker-compose-query.yml up -d --no-build
docker compose -f docker-compose-query.yml ps
```

宿主机只绑定回环端口 `45680`。Web 继续走 `/query-api/api/v1/`，外部客户端通过 HTTPS 访问 `/api/v1/`、`/graphql`、`/mcp`。内部鉴权和管理端点不公开。审计保存在独立 `audit` 卷。可选用 Query 仓库的 `deploy/compose.yml` 独立部署，同一环境只使用一份编排。

#### 更新与恢复

[scripts/update-query.sh](scripts/update-query.sh) 拉取配置镜像仓库的 `latest`，仅对本次更新覆盖标签。脚本要求独立的 `aio-life-query` Git 工作区干净，核对镜像 Git 版本，必要时从 `origin/main` 获取对应提交，再用已核验的镜像 ID 重建服务。健康检查通过后才切换 Query 源码至对应提交。启动、健康检查或源码切换失败时，使用之前的镜像 ID 恢复原运行状态。更新期间保持 Compose 和 `.env` 参数不变。

```bash
./scripts/update-query.sh
```

使用本地已拉取的镜像时加 `--no-pull`。部署指定版本时，先将 Query 源码与 `AIO_QUERY_GATEWAY_IMAGE` 对齐，再执行 `python3 scripts/update-query-stack.py`。健康检查通过后仍需用有效凭据验证实际业务查询。

### SkyWalking（Compose 默认启用）

后端两条镜像构建路径均内置固定版本的 Java Agent，构建时裁剪后端未使用的插件。[docker-compose.yml](docker-compose.yml) 已包含 Agent 启用参数和网络配置，部署只使用这一份文件。先启动 SkyWalking，确保其 Docker 网络和 OAP 已就绪，再发布并拉取包含 Agent 的后端镜像：

```bash
docker compose pull backend
docker compose up -d --no-deps backend
```

这会重建后端容器，Web 容器无需重建；整套服务也可直接执行 `docker compose up -d`。后端同时加入原 `aio-life` 网络和已有的 `skywalking_default` 网络，默认向 `skywalking-oap:11800` 上报，控制台服务名为 `aio-life-server`。可在 `.env` 覆盖 `SKYWALKING_NETWORK`、`SW_AGENT_COLLECTOR_BACKEND_SERVICES`、`SW_AGENT_NAME`。外部网络必须已存在，否则 Compose 启动会失败；容器内的 `127.0.0.1` 不能用来连接另一个容器中的 OAP。

Compose 会将已有的 `JAVA_TOOL_OPTIONS` 与 Agent 参数合并，不要在 `.env` 中重复填写同一个 `-javaagent`。`SW_AGENT_SAMPLE=-1` 表示不限制每三秒采样数量；OAP 也须设置为 100% 采样，7 天保留期在存储端设置。Agent 已在镜像内，无需宿主机目录挂载，Agent 日志通过 `docker logs aio-life-server` 查看。镜像单独运行时仍需手动启用 Agent；使用本仓库 Compose 时自动启用。日志关联及验证方法见[后端部署说明](aio-life-server/README.md#skywalking-java-agent)。

Java Agent 9.8.0 追踪 Lettuce 响应式命令时可能反复抛出[空指针异常](https://github.com/apache/skywalking/issues/14178)。Compose 默认通过 `SW_EXCLUDE_PLUGINS` 禁用 Lettuce 追踪，Redis 访问、健康检查及其他插件保持启用。若在 `.env` 中自行设置该变量，需保留 `lettuce-common,lettuce-5.x-6.4.x,lettuce-6.5.x`。升级到包含修复的 Agent 后，可显式设为空值并重建后端容器，验证健康检查和 Redis 链路后再移除默认排除项。

## 更新与交付

```bash
./scripts/pull-latest-main.sh
```

此入口只更新三个业务子仓库，要求它们处于 `main` 且工作区干净，使用 `git pull --ff-only`。主仓库自身、查询服务和插件需在各自仓库更新；不要为拉取代码丢弃未提交修改。

后端请求 DTO 或 GET 参数调整后，按 [API 参数规范](docs/API参数规范.md#契约生成与验证)生成并检查两端契约；不要手改生成文件。先在所属仓库审查并提交业务改动，再从主仓库使用统一交付入口：

```bash
python3 scripts/push-repositories.py
```

入口覆盖后端、Web、移动端、主仓库，以及本地存在的独立 Query 仓库；浏览器插件单独交付。参与条件、依赖、执行顺序、`--skip-hooks` 和失败恢复统一维护在 [API 参数规范](docs/API参数规范.md#本地统一推送与联合检查)。

日常验证按改动范围在所属仓库执行，命令见各端 README。纯文档改动检查差异和引用，无需业务测试或构建；本地检查、CI、目标环境部署和设备验收分别记录结果。

## 功能全景

![AIO Life 功能全景：时间任务、生活记录、财务管理、物品订阅、成长沉淀与连接管理](docs/architecture/feature-overview.png)

## 系统架构

![系统架构：Web、Mobile、浏览器插件与 MCP 客户端连接统一业务后端、数据存储、第三方数据来源及通知渠道](docs/architecture/system-architecture.png)

> 架构图为 2026-10-22 生成版本，存储层仍标注迁移前的 MySQL；当前实现使用 PostgreSQL 18+，重新生成提示词见 [docs/architecture/prompts.json](docs/architecture/prompts.json)。

查询服务目前开放时迹、运动、阅读、影视、影视榜单、视频、活动及月收入八个数据集，提供 REST、GraphQL HTTP 和 MCP，支持时迹分类、运动类型和收入类型关系。通过原后端校验 Token／API Key。具体范围及部署限制见[查询服务说明](https://github.com/lys1313013/aio-life-query/blob/main/README.md)，图示不代表目标环境已部署全部可选服务。

## 目录结构

```text
aio-life/
├── aio-life-front/          # 独立 Web 仓库
├── aio-life-server/         # 独立后端仓库
├── aio-life-mobile/         # 独立移动端仓库
├── aio-life-query/          # 可选的独立只读查询服务
├── aio-life-chrome-plugin/  # 可选浏览器插件，单独克隆
├── docs/                   # 跨端需求、方案与历史记录
│   ├── design/             # 技术设计与待实施方案
│   ├── prototypes/         # 当前页面参考与原型维护约定
│   └── reviews/            # 按日期归档的审查与验收证据
└── scripts/                # 初始化、更新、契约生成与统一推送
```

主仓库没有 Node 应用或依赖安装步骤；契约脚本使用 Web 仓库安装的格式化工具。`output/`、`artifacts/` 和工具运行状态是忽略的本机产物；需要交付的资料先移入上述文档目录，再补充索引、日期与适用范围。
