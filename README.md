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

脚本通过 SSH 克隆 Web、后端、移动端和 Query。浏览器插件按需单独克隆到同名目录。主仓库不跟踪子仓库文件或提交指针。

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

主仓库的 [start.sh](start.sh) 调用 [Query 启动脚本](aio-life-query/start.sh)。每次启动都用 Maven 的 `local-start` 配置编译当前工作区源码，再用本机 Java 运行 `.cache/local-build/aio-life-query.jar`。准备 Bash、JDK 21、Maven、curl 和 OpenSSL。首次构建可能需要下载依赖。本地启动无需 Docker 或镜像拉取权限，[容器部署](#镜像编排)单独使用发布镜像。

在 `aio-life-query/.env.local` 配置从本机可达的 PostgreSQL 18+ [专用只读账号](aio-life-query/deploy/readonly-account.sql.example)。示例使用占位密码，凭据中的特殊字符按 URI 百分号编码。文件已被 Git 忽略，建议将权限设为 `600`。

```dotenv
AIO_QUERY_DATABASE_URL='postgresql://aio_query_read:replace-me@127.0.0.1:5432/aio_life'
```

- 终端导出的同名变量优先。Redis 默认沿用 `AIO_LIFE_REDIS_HOST/PORT/PASSWORD`，可用 `AIO_QUERY_REDIS_HOST/PORT/PASSWORD` 覆盖。通过 SSH 连接数据库时，按 [Query 本地启动说明](aio-life-query/README.md#本地启动整套-query)配置主机、端口与认证。
- 主仓库启动器为后端启用 Query 鉴权，向两端注入同一服务密钥，并将目标进度地址设为 `http://127.0.0.1:45680/graphql`。Web 开发代理也指向 45680，联调时保持此端口。已有后端时单独启动 Query，需提前启用后端鉴权并在终端导出相同的服务密钥。
- 终端显示「Query 已就绪」后，可用有效凭据检查数据集访问。Query 缺少配置、构建失败或提前退出时，其余三个服务继续运行。停止时释放启动锁及本次创建的 SSH 隧道，默认审计目录为 `aio-life-query/artifacts/audit/`。

## AI Skill

[AIO Life API Skill](aio-life-server/src/main/resources/skills/aio-life-api/SKILL.md) 由后端仓库维护。连接 [业务 MCP](aio-life-server/docs/mcp/streamable-http.md#技能发现与读取) 后可通过 Skills、资源或只读工具获取。启用 API 文档时，匿名请求 `GET /api/docs/skills/aio-life-api/SKILL.md` 即可获取 Markdown 原文。调用方式见[后端指南](aio-life-server/docs/AI接口调用指南.md)。

本地使用符号链接引用项目版本，无需复制或同步文件。在主仓库目录首次安装：

```bash
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
ln -s "$(pwd)/aio-life-server/src/main/resources/skills/aio-life-api" "${CODEX_HOME:-$HOME/.codex}/skills/aio-life-api"
```

已有同名目录时先核对并迁移其中需要保留的通用内容，再替换为符号链接，不强制覆盖。以后只编辑仓库内版本；移动项目目录后需更新本地链接。凭据通过 `AIO_LIFE_API_TOKEN` 提供，私有部署地址通过 `AIO_LIFE_API_BASE_URL` 提供，不写入 Skill。

## 镜像编排

[统一 Compose](docker-compose.yml) 定义七个服务。平时运行网关、Web、移动端 H5、一个后端和一个 Query。发布时先切后端，旧后端退出后再切 Query，最多同时运行六个容器。Web 和 H5 分别更新，API 和 Query 始终由[网关 Nginx](nginx/gateway.conf)直接转发。

| 入口 | 去向 |
| --- | --- |
| `aiolife.top` | 网关 → `frontend:8080`，可开启移动设备跳转 |
| `mobile.aiolife.top` | 网关 → `mobile:8080`，电脑直接访问也显示 H5 |
| `/assets/home-scenes/` | 两个站点都经网关转到当前在线的 Java 后端，见[首页插画与 ESA 缓存](#首页插画与-esa-缓存) |
| `8080/api/` | 在线后端，拦截内部路径 `/api/internal/` |
| `8080/query-api/api/v1/` | 在线 Query 的 `/api/v1/`，保留查询参数 |
| `backend:45678`、`backend:45679` | 网关 → 在线后端的 API（含 Query 鉴权）和监控 |
| `aio-life-query:45680` | 网关 → 在线 Query 的 `/api/v1/`、`/graphql`、`/mcp` |

四个宿主机端口只绑定 `127.0.0.1`。两站共用宝塔到网关的 `127.0.0.1:8080` 入口，按原始 Host 分流。迁移前检查是否还有其他机器直连原端口，特别是监控采集。后端信任代理的配置须与新的网关地址匹配。

### 部署准备

- 服务器统一使用 [run.sh](run.sh) 运维，本地开发仍用 [start.sh](start.sh)。服务器同时保留 [docker-compose.yml](docker-compose.yml)、[nginx/gateway.conf](nginx/gateway.conf)、本机 `.env`、初始化生成的 `.env.gateway/` 和已有备份。需要 Bash、`flock`、`jq`、`awk`、`curl`、支持 [gw_priority](https://docs.docker.com/reference/compose-file/services/#gw_priority) 和 `--wait` 的 Docker Compose、ACR 拉取权限及下方 SkyWalking 网络。预留一个额外 JVM、数据库连接和 Redis 连接的容量。
- 按 [.env.example](.env.example) 配置 PostgreSQL 18+、Redis、MinIO 和认证密钥等。依赖地址必须从容器可达。Compose 插值优先读取当前 Shell 同名变量，部署前排除其他环境的覆盖。数据库升级独立执行，发布窗口内两个版本都须能读写当前结构。定时任务也有短暂重叠，新任务需支持多实例互斥或幂等。
- 设置 `AIO_LIFE_QUERY_ACCESS_SERVICE_KEY`（可用 `openssl rand -hex 32` 生成）和 `AIO_QUERY_DATABASE_URL`。两端自动使用同一服务密钥。Query 使用[专用列级只读账号](aio-life-query/deploy/readonly-account.sql.example)，核对默认只读、5 秒查询时限和来源网段。默认复用后端 Redis，可用 `AIO_QUERY_REDIS_HOST/PORT/PASSWORD` 覆盖。保留默认内部鉴权和 GraphQL 地址，避免指向某个颜色的容器。
- 复用外部审计卷 `aio-life-query_audit` 和已获数据库访问授权的出口网络 `aio-life-query_database-outbound`。已有部署先核实实际名称，禁止删除重建。仅在全新环境首次创建时运行 `docker volume create aio-life-query_audit` 和 `docker network create aio-life-query_database-outbound` 并核对数据库授权。旧审计文件留在卷根目录，新记录按 `blue/`、`green/` 分开写入，归档时覆盖三个位置。

### 接入移动端 H5

1. 按 [Mobile 镜像发布说明](https://github.com/lys1313013/aio-life-mobile#h5-镜像发布)配置 ACR。Mobile 直接发布 `aio-life-mobile:latest`，通过 GitHub Actions 的 `H5 runtime image` 任务摘要核对提交号和镜像摘要。浏览器回归并行报告。镜像未就绪时，`init` 和全量 `update` 无法完成。
2. 已使用蓝绿网关的服务器先备份并同步 `docker-compose.yml`、`run.sh` 和 `nginx/gateway.conf`，保留 `.env` 和 `.env.gateway/`。执行下列命令，只新增 H5 并平滑重载网关。全新环境改用下节的 `init`，再继续第 3 步。

   ```bash
   ./run.sh update mobile
   ./run.sh reload nginx
   curl -fsS -H 'Host: mobile.aiolife.top' http://127.0.0.1:8080/ | grep 'AIO Life Mobile'
   ```

3. 在 DNS、ESA 和宝塔核对 `mobile.aiolife.top` 的精确域名、HTTPS 证书和回源站点，避免通配符落到其他应用。两站均保留原始 Host、User-Agent 和查询参数。宝塔 HTTPS 站点可沿用下列代理规则，保留已有的证书、真实 IP 和超时配置。不要让其他静态文件规则截走 H5 资源。边缘缓存按域名隔离，入口页、302、`/api/` 和 `/query-api/` 不缓存。

   ```nginx
   location ^~ / {
       client_max_body_size 11m;
       proxy_pass http://127.0.0.1:8080;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_buffering off;
       proxy_read_timeout 300s;
   }
   ```

4. 确认公网 H5 显示正确、静态文件可用、同源 API 返回业务成功码后再开跳转。默认关闭，开关保存在 `.env.gateway/mobile-redirect.conf`，不随蓝绿切换丢失。开启时脚本检查本机和公网 H5 首页标识，再重载并验证网关。关闭时不依赖 H5 在线。

   ```bash
   curl -fsS https://mobile.aiolife.top/api/auth/legal | jq -e '.code == 0'
   ./run.sh mobile-redirect on
   curl -sSI -A 'iPhone' https://aiolife.top/    # 302 到 https://mobile.aiolife.top/
   curl -sSI https://aiolife.top/                # 桌面端 200
   # 如需立即停止自动跳转，执行 ./run.sh mobile-redirect off
   ```

只对 `aiolife.top` 的 `GET/HEAD /` 和 `/index.html` 按 User-Agent 分流，保留查询参数。手机可用 `https://aiolife.top/?desktop=1` 留在 Web。采用桌面标识的设备可直接打开移动域名。两站登录态独立，首次访问 H5 需登录。已有 H5 会话时，Web 菜单链接按移动端映射打开，未映射的链接返回桌面版。API、上传、静态资源及小程序和 App 的后端地址不变。

### 首页插画与 ESA 缓存

正式客户端共用 `https://aiolife.top/assets/home-scenes/{版本}/{主题}/{时段}.webp`。浅色模式使用 `v3`，深色模式使用 `v4`，每次仅请求当前外观对应的图片。ESA 未命中时，[网关](nginx/gateway.conf)把请求转给当前蓝绿槽位的 `/api/assets/home-scenes/…`，由 [Java 服务](aio-life-server/README.md#首页插画)返回内置图片。两站都支持同一条公共路径，无需读取 H5 镜像中的文件。仅这个目录的回源去掉 Cookie 和 Authorization，公共图片固定允许匿名跨域，网关不向边缘转发 Spring 生成的 CORS Vary。

1. 先发布含新图片的后端并验证源站，首次接入时同步网关配置并平滑重载，再发布使用对应版本的移动端。保留旧版路径，不覆盖已缓存文件。维护见[插画导出](docs/prototypes/home-scenes/README.md#维护与导出)。
2. ESA 只对 `/assets/home-scenes/` 的成功图片响应启用缓存，缓存键保留域名、版本、主题和时段。浏览器与边缘过期时间遵循源站 `Cache-Control`，不强制缓存错误响应。保留 `/api/`、`/query-api/` 和登录态页面原有的旁路规则。核对[默认缓存规则](https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/default-cache-rule)和[边缘缓存过期时间](https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/edge-cache-expiration-time)。
3. 部署后对同一个 URL 连续发两次普通 GET，检查 `image/webp`、`public, max-age=31536000, immutable` 和 `X-Site-Cache-Status`。只有边缘实际返回 `HIT` 才能确认命中，源站 304 仅说明条件请求生效。

```bash
url=https://aiolife.top/assets/home-scenes/v4/year-end/morning.webp
for i in 1 2; do curl -fsS -D - -o /dev/null "$url"; done
```

### 首次部署与旧环境迁移

已有部署先备份原 `.env`、两份 Compose 和运行镜像 ID，保留原项目名。下例假定旧文件已保存为 `backups/main.yml` 和 `backups/query.yml`，原 Query 项目名为 `aio-life-query`。只在旧环境使用对应的停服命令，不执行 `down`。预热时 Compose 可能提示旧 `backend` 为孤立容器，此时它仍在提供服务，不要加 `--remove-orphans`。

```bash
docker compose --profile '*' config --quiet
docker volume inspect aio-life-query_audit
docker network inspect aio-life-query_database-outbound
docker compose --profile blue pull
# 蓝实例不绑定宿主端口，可以在原服务仍在线时预热
docker compose up -d --no-deps --no-recreate --wait --wait-timeout 180 backend-blue query-blue

# 仅迁移已有部署时，确认预热成功后在维护窗口交接端口
docker compose --project-directory . -f backups/query.yml -p aio-life-query stop aio-life-query
docker compose --project-directory . -f backups/main.yml stop frontend backend

./run.sh init
./run.sh status
docker compose exec -T gateway curl -fsS http://127.0.0.1:8090/active
```

首次交接端口可能短暂中断。初始化成功应显示 `backend-blue query-blue`。验证首页、登录、Query 目录、明细和汇总。首次迁移失败时可修复后重试 `init`，或先用新编排停止网关及应用，再恢复旧文件、环境和备份镜像启动原服务。确认新部署稳定后再清理旧容器。

### 蓝绿发布与回退

```bash
./run.sh                   # 只显示状态和帮助
./run.sh status            # 查看在线路由、容器状态和回滚记录
./run.sh help              # 查看命令用法
./run.sh logs backend      # 当前在线后端的最近 100 行日志
./run.sh logs query -f     # 持续跟踪执行命令时所在的 Query 实例
./run.sh logs frontend     # Web 日志
./run.sh logs mobile       # H5 日志
./run.sh logs nginx        # 网关日志

./run.sh update            # 拉取镜像，依次更新有变化的后端、Query、Web、H5
./run.sh update backend    # 只检查并更新后端
./run.sh update query      # 只检查并更新 Query
./run.sh update frontend   # 只检查并更新 Web
./run.sh update mobile     # 只检查并更新 H5
./run.sh restart           # 使用各自当前在线镜像，依次重启四个业务服务
./run.sh restart backend   # 不拉取镜像，重新加载后端配置
./run.sh restart query     # 不拉取镜像，重新加载 Query 配置
./run.sh restart frontend  # 使用当前镜像重建单实例 Web
./run.sh restart mobile    # 使用当前镜像重建单实例 H5
./run.sh rollback backend  # 切回上一个后端镜像
./run.sh rollback query    # 独立切回上一个 Query 镜像
./run.sh reload nginx      # 检查配置、平滑重载并验证代理
./run.sh drain             # 确认在线路由后，等待并停止残留的备用实例
```

- `update` 和 `restart` 省略服务名等同于指定 `all`。两者都先固定所有目标镜像，再逐个操作。即使指定单个服务，`update` 也会跳过相同镜像。只改了 `.env` 或 Compose 时用 `restart`，按在线容器的镜像 ID 重建，不拉取镜像，不覆盖上一个不同版本的回滚记录。Web 和 H5 重建期间各自的页面可能短暂不可用。
- 写操作共用 `.env.update.lock` 发布锁。状态、帮助和日志不占用发布锁。后端和 Query 的更新、重启及回滚均使用蓝绿切换。后端最多等待 180 秒，Query 最多等待 90 秒。后端探测 `/api/auth/legal` 的数值成功码，Query 匿名访问目录必须返回 HTTP 401 和 `AUTH_REQUIRED`。随后执行 `nginx -t`、平滑重载、确认在线版本并复验代理入口。匿名检查不能代替用有效账号验收业务查询。
- 后端镜像的 Docker 探针使用 `/actuator/health/container`，保留数据库、Redis 等检查，仅排除邮件连接。监控邮件服务可单独检查 `/actuator/health/smtp`。完整检查 `/actuator/health` 仍包含邮件，SMTP 故障时即使容器健康，发送验证码等功能也可能受影响。
- 后端和 Query 分别回退。切换前失败保留原路由，切换或代理验证失败时脚本尝试切回该服务的旧实例并返回非零状态。例如后端已成功、Query 切换失败时，后端继续运行新版。Web 或 H5 更新失败时只恢复该服务原来的镜像和运行状态。脚本结束后出现的故障需要人工判断和回退。
- 后端切换并通过代理探测后，脚本在旧容器内调用 `POST http://127.0.0.1:45679/actuator/mcpdrain`，主动结束该实例的 `GET /api/mcp` SSE 监听。回退和 `drain` 也只清理退役后端。正在执行的工具调用和普通请求继续完成。管理操作由 Compose 单独开启，网关不转发。后端收到停机信号时还会清理残留监听，优雅停机超时仍为 60 秒。
- 首次启用需同步 `run.sh`、`docker-compose.yml` 和 `nginx/gateway.conf`，在新镜像可用后执行 `./run.sh update backend`。如果 MCP SSE 清理命令执行失败，脚本会显示退出码。如果接口未返回有效的监听数量，脚本会提示响应异常。两种情况下都会继续等待旧请求结束。
- 脚本等待旧 Nginx 工作进程退出。等待超时或无法确认回切时保留两个实例，停止后续发布。先检查 `./run.sh status` 和 `./run.sh logs nginx`。确认路由正确且当前实例健康后，可运行 `./run.sh drain`。若磁盘和在线路由不一致，先核实健康实例、恢复一致的路由配置，避免盲目重启网关。
- 保留部署目录中的 `.env.gateway/`，其中 `active.conf` 保存两条路由，`backend.previous` 和 `query.previous` 记录上个不同版本的本地镜像 ID。手动回退要求该镜像仍在本机，沿用当前配置，不回退数据库或密钥。Query 可设置 `AIO_QUERY_IMAGE_TAG=sha-<完整提交号>` 固定版本。不要直接全量 `up` 或对在线实例执行强制重建。
- 网关本身不随日常发布重建。单独修改 Nginx 配置后执行 `./run.sh reload nginx`，脚本先校验配置，再确认新工作进程、在线路由、后端、Query、Web 和 H5 入口。更换网关镜像或端口需另行安排维护窗口。

### SkyWalking（Compose 默认启用）

后端镜像已包含裁剪后的 Agent。蓝绿实例同时加入 `aio-life` 和外部 `skywalking_default` 网络，默认向 `skywalking-oap:11800` 上报，控制台服务名为 `aio-life-server`。可在 `.env` 覆盖 `SKYWALKING_NETWORK`、`SW_AGENT_COLLECTOR_BACKEND_SERVICES`、`SW_AGENT_NAME`。先启动 SkyWalking 并确认 OAP 可用。

Compose 会将已有的 `JAVA_TOOL_OPTIONS` 与 Agent 参数合并，不要在 `.env` 中重复填写同一个 `-javaagent`。`SW_AGENT_SAMPLE=-1` 表示不限制每三秒采样数量；OAP 也须设置为 100% 采样，7 天保留期在存储端设置。Agent 已在镜像内，无需宿主机目录挂载，Agent 日志通过 `docker compose --profile '*' logs backend-blue backend-green` 查看。镜像单独运行时仍需手动启用 Agent；使用本仓库 Compose 时自动启用。日志关联及验证方法见[后端部署说明](aio-life-server/README.md#skywalking-java-agent)。

Java Agent 9.8.0 追踪 Lettuce 响应式命令时可能反复抛出[空指针异常](https://github.com/apache/skywalking/issues/14178)。Compose 默认通过 `SW_EXCLUDE_PLUGINS` 禁用 Lettuce 追踪，Redis 访问、健康检查及其他插件保持启用。若在 `.env` 中自行设置该变量，需保留 `lettuce-common,lettuce-5.x-6.4.x,lettuce-6.5.x`。升级到包含修复的 Agent 后，可显式设为空值并重建后端容器，验证健康检查和 Redis 链路后再移除默认排除项。

## 更新与交付

```bash
./scripts/pull-latest-main.sh
```

此入口只更新三个业务子仓库，要求它们处于 `main` 且工作区干净，使用 `git pull --ff-only`。主仓库自身、查询服务和插件需在各自仓库更新；不要为拉取代码丢弃未提交修改。

后端请求 DTO、GET 参数或响应 VO 调整后，按 [API 参数规范](docs/API参数规范.md#契约生成与验证)生成并检查两端契约；不要手改生成文件。获准提交后按仓库分别提交，涉及后端时先提交后端。获准跨仓库推送后，从主仓库运行统一入口。

```bash
python3 scripts/push-repositories.py
```

入口覆盖后端、Web、移动端、主仓库，以及本地存在的独立 Query 仓库；浏览器插件单独交付。参与条件、依赖、执行顺序、`--skip-hooks` 和失败恢复统一维护在 [API 参数规范](docs/API参数规范.md#本地统一推送与联合检查)。

日常验证按改动范围在所属仓库执行，命令见各端 README。纯文档改动检查差异和引用，无需业务测试或构建；本地检查、CI、目标环境部署和设备验收分别记录结果。

## 功能全景

![AIO Life 功能全景：时间任务、生活记录、财务管理、物品订阅、成长沉淀与连接管理](docs/architecture/feature-overview.png)

## 系统架构

```mermaid
flowchart TB
    web["Web"] -->|业务 API| app["业务后端 · Spring Boot"]
    clients["Mobile · 浏览器插件"] -->|业务 API| app
    ai["MCP 客户端"] -->|/api/mcp| app
    web -->|查询工作台 REST| query["独立 Query"]
    ai -->|/mcp| query
    app -->|目标进度 GraphQL| query
    query -->|校验凭据和数据集权限| app
    app -->|读写| db[("PostgreSQL 18+")]
    query -->|只读| db
    app -->|会话与缓存| redis[("Redis")]
    query -->|限流与并发配额| redis
    app --> files[("MinIO 文件存储")]
    app -.-> neo4j[("Neo4j 可选图谱")]
```

[业务后端](aio-life-server/README.md)负责记录写入、统计视图、第三方数据同步与通知。[查询服务](aio-life-query/README.md#当前数据集)通过 MyBatis 读取已发布的数据集，支持 REST、GraphQL HTTP 和只读 MCP。图中为逻辑调用关系，各端口的可达范围见[镜像编排](#镜像编排)。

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
│   └── reviews/            # 评审待办、回归用例与迁移证据
└── scripts/                # 初始化、更新、契约生成与统一推送
```

主仓库没有 Node 应用或依赖安装步骤；契约脚本使用 Web 仓库安装的格式化工具。`output/`、`artifacts/` 和工具运行状态是忽略的本机产物；需要交付的资料先移入上述文档目录，再补充索引、日期与适用范围。
