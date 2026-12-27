# AIO Life 迁入 GitHub Organization

**2026-12-27 · 暂缓迁移 · 尚未执行**。建议新建免费组织 `AIO-Life`，保留个人账号 `lys1313013`。使用 GitHub 的 **Transfer ownership** 原名转移七个公开仓库，保持各自的历史、默认分支 `main`、本地目录和交付边界。迁移期间暂停推送和发布，线上实例继续使用现有镜像。

在 GitHub 免费组织表单输入 `AIO-Life` 后，页面给出 `https://github.com/AIO-Life` 预览，无占用提示。已占用的对照名称明确报错。查询时名称可用，尚未注册或锁定，创建当天需复核。

## 迁移前先确认三件事

1. **原地址可能永久不能再用。** [GitHub 转移规则](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository)规定，公开仓库在转移前一周达到 100 次克隆、达到指定的 Action 引用次数，或曾在 Marketplace 发布 Action 等情形，会永久停用旧的所有者与仓库名组合。按 [Traffic 的 UTC 日统计](https://docs.github.com/en/rest/metrics/traffic#get-repository-clones)，仅 12 月 21 日至 25 日，主仓库、Server、Web、Mobile 就分别达到克隆门槛。执行前重查七仓滚动窗口。旧 URL 的重定向与能否原名转回是两件事。若必须保证能原名回迁，先不转移。
2. **GitHub 页面会少七个个人仓库。** 现有产品查询个人所有的项目。建议先决定是否要在 AIO Life 中继续看组织仓库，具体影响见下文。个人 GitHub 绑定和 Git 提交作者继续用个人身份。
3. **不能直接推送当前工作区。** 主仓库和 Mobile 有其他未提交的改动。迁移按窗口开始时 GitHub 的实际远端提交执行。先等并行工作结束，再从干净副本准备迁移改动。保留现有工作区、未跟踪文件和本地提交，不把其他功能随迁移一并上线。

## 七仓逐项清单

下表记录 GitHub 仓库 ID 和当时的 `main` 短 SHA。转移后仓库 ID 应保持一致，执行当天另存各分支完整 SHA 逐项比对。表内路径相对各自仓库。所有仓库名和可见性保持不变。

| 仓库 | 仓库 ID | main | 需要处理的内容 |
| --- | --- | --- | --- |
| `aio-life` | `1255166092` | `0508ab9` | 改下表三处自动化文件。更新 `README.md` 的仓库、克隆与 H5 发布入口，以及 `docs/目标自定义查询进度.md` 的三条 Query 示例链接。补列独立 Playwright 仓库。 |
| `aio-life-server` | `956603011` | `64cf63e` | 更新 `AGENTS.md`、`README.md`、`docs/README.md` 的现行 GitHub 链接。检查 `.github/workflows/docker-publish.yml` 的 ACR 授权。第 350 行的 OCI vendor 仅是署名，可保留。运行时的 `GITHUB_REPOSITORY` 已跟随仓库归属。 |
| `aio-life-front` | `956601590` | `351a570` | 核对 `.github/workflows/docker.yml` 的 GHCR 新路径及写权限。更新 `AGENTS.md`、`README.md`、`docs/README.md`、`docs/image-auth-401-fix.md`。可选将 `apps/web-antd/src/preferences.ts` 页脚的链接指向组织，版权署名另行决定。 |
| `aio-life-mobile` | `1398086173` | `acfb74e` | 更新 `AGENTS.md`、`README.md`、`docs/功能与接口.md`、`docs/桌面小组件接入方案.md`。核查后已在个人仓库提交 H5 打包工作流，`33e48af` 起只发布 `latest`。保留 iOS Bundle ID、签名和小程序 AppID。 |
| `aio-life-query` | `1405425958` | `e36f316` | 更新 `AGENTS.md`、`README.md`、`docs/Docker与GitHubActions.md`。验证 `.github/workflows/docker-publish.yml` 能获取发布凭据。保留 `deploy/compose.yml` 中的 ACR 路径。 |
| `aio-life-chrome-plugin` | `1136719311` | `e2bed8c` | 更新 HTTPS 远端和 `AGENTS.md`、`README.md` 的现行链接。无仓库工作流，继续独立交付。保留插件 ID、站点权限和业务 API。 |
| `aio-life-test-playwright` | `1222644986` | `cee2dd5` | 仅转移 GitHub 仓库。保留同级目录中指向 Gitee 的 `origin`，另加 `github` 远端。可将 GitHub 版 `README.md` 第 22 行的个人绝对路径改为通用示例。保持测试站点、Gitee 和独立交付方式不变。 |

### 主仓库的三处自动化修改

| 文件 | 建议修改 | 验收 |
| --- | --- | --- |
| [scripts/setup-repositories.sh](../../scripts/setup-repositories.sh#L27) 第 27–30 行 | 四个 SSH 克隆地址统一指向 `git@github.com:AIO-Life/<仓库名>.git`，原有目录仍跳过。 | 空目录能拉取 Web、Server、Mobile、Query，已有目录无覆盖。 |
| [scripts/push-repositories.py](../../scripts/push-repositories.py#L76) 第 76 行 | `gh workflow run` 的目标改为 `--repo AIO-Life/aio-life`。 | 远端版本一致后才触发新主仓库的 `api-contracts.yml`。 |
| [.github/workflows/api-contracts.yml](../../.github/workflows/api-contracts.yml#L48) 第 48、54、60 行 | 三个 checkout 使用 `${{ github.repository_owner }}/aio-life-server`、`${{ github.repository_owner }}/aio-life-front`、`${{ github.repository_owner }}/aio-life-mobile`。 | 按主仓、Server、Web、Mobile 四个完整 SHA 检出，保留 `contents: read` 和契约检查。Query 走独立 CI。 |

[pull-latest-main.sh](../../scripts/pull-latest-main.sh) 使用本机 `origin`。本地启动脚本、服务器运维和 Nginx 不需要因组织迁移而改动。只替换指向七仓的活动 GitHub 链接。不要全局替换 `lys1313013`，保留 ACR 命名空间、作者、个人路径、历史评审和固定提交证据。

### 本地远端与 Playwright

主仓库、Server、Web、Mobile、Query 的 `origin` 保持 SSH。插件保持 HTTPS，改为 `https://github.com/AIO-Life/aio-life-chrome-plugin.git`。已有工作区不会因修改克隆脚本自动更新。逐仓核对 fetch 和 push 地址，包括可能单独设置的 `pushurl`。

Playwright 本地目录是主仓库的同级目录。核查时 GitHub 和 Gitee 的 `main` 都是 `cee2dd5`，本地 `c391e19` 落后 14 个提交，差异为新增 12 个测试文件和修改 README。保留 Gitee，确认新 GitHub 仓库 ID 后再添加独立远端。若后续两个远端分叉，先比较历史，不强推、不自动合并，也不把该仓纳入现有统一推送。

## 镜像和凭据

- **阿里云 ACR** 继续使用 `lys1313013` 命名空间。保留主仓库 `docker-compose.yml`、`scripts/test-compose.sh` 和 Query 独立编排中的地址。仓库转移不需要重启服务器、迁数据库、改 DNS 或启用手机跳转。
- **Web 的 GHCR** 使用 `github.repository` 生成名称。核查时可读取 `ghcr.io/lys1313013/aio-life-front:latest` 清单。目标为 `ghcr.io/aio-life/aio-life-front`，首发前核对组织创建包的策略、`packages: write`、小写镜像名和新包可见性。[GHCR 包不会跟随仓库转移](https://docs.github.com/en/packages/learn-github-packages/about-permissions-for-github-packages#about-repository-transfers)。保留旧包，排查旧地址消费者并验证新地址可拉取。现有 Web 工作流同时发布 GHCR 和 ACR，任一路异常时分别核实两个目标的实际结果。
- **凭据分两步切换。** Server、Web、Query、Mobile 均已配置四个同名仓库 Secret。先保留原配置，确认转仓后仍可用。再从受控凭据来源设置组织级 `ALIYUN_ACR_REGISTRY`、`ALIYUN_ACR_NAMESPACE`、`ALIYUN_ACR_USERNAME`、`ALIYUN_ACR_PASSWORD`，只授权四个发布仓库。核对 ACR 账号能写四个镜像库。禁止从工作流打印或导出原密钥。
- **避免同名覆盖。** [仓库 Secret 优先于组织 Secret](https://docs.github.com/en/actions/reference/security/secrets)。可选 Mobile 首先切换并验证组织凭据，再逐仓切换其余三仓。仅在可恢复旧值且获得授权后移除同名仓库配置，每次验证一个仓库。没有原值时保留旧配置，另行安排凭据轮换。[免费组织的私有仓库无法使用组织级 Secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets#creating-secrets-for-an-organization)。

## AIO Life 自身的 GitHub 功能

| 当前实现 | 迁移影响与建议 |
| --- | --- |
| Server 的 `CodingPlatformService.java` 第 61–82 行请求 `/users/{username}/repos`，详情和贡献者使用绑定用户名拼接仓库地址。 | [GitHub 默认只列本人拥有的仓库](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user)。如果希望迁移后仍看到这七仓，单独支持用户选择组织范围，列表和详情使用完整 `owner/name`，后端校验可访问范围。不要把本组织硬编码给所有用户。 |
| Server 的 `GitHubController.java` 第 63–68 行只收 `name`。Web 的 `src/api/core/github.ts`、`src/views/coding/github/index.vue` 和 Mobile 的 `src/pages/coding/services/coding.ts` 也只传仓库名。 | 如扩展范围，同时更新两端调用、契约生成物和测试，覆盖个人与组织同名仓库、分页和权限。若要求迁移后展示不中断，在转仓前单独完成并验收该功能。 |
| `GithubAchievementClient.java` 第 89 行筛选 `OWNER`，`GithubAchievementSource.java` 第 165–193 行复核所有者、许可证与提交。 | 成就 88–90 的原创开源项目计数可能受影响。保留现有个人拥有口径，先记录迁移前结果再对比。最近提交按作者搜索，贡献日历按用户查询，分别抽查，不改个人绑定。 |

## 执行顺序和停止条件

1. **准备。** 正式操作另行授权。复核目标名称、组织 Owner 和建仓权限，保持目标七个仓库名为空。确认 GitHub Apps、自动化工具和本地 `gh` 可以访问组织，允许现用的 Actions、Docker 和 pnpm 工作流。不要同时启用强制 PR 等会拦截当前直推流程的新规则。
2. **冻结并留存。** 等待在途 CI 完成，暂停七仓推送。逐仓记录仓库 ID、所有分支和标签的完整 SHA、默认分支、可见性、协作者、规则、授权、Actions 和最新镜像摘要。单独备份 Git 引用和本地未提交工作，不复制凭据。Server、Web 各有 3 条分支，Query 有 2 条，其他各 1 条。重查旧地址停用条件。
3. **试迁。** 先转 Chrome 插件，验证新地址、仓库 ID、所有分支 SHA、原账号访问和远端读取。再转 Playwright，仅核对 GitHub 和 Gitee 的指针。任一不符即停。
4. **集中迁移。** 依次转 Query、Mobile、Web、Server，主仓库最后转。每转完一个先核对仓库 ID 和分支 SHA。混合归属期间不启动跨仓发布。七仓确认后切换本地远端和自动化文件。
5. **分开验证与交付。** 先只读验证新地址、工作流可见性与文件差异。正式提交、推送分别按授权执行。涉及 Server 时先提交 Server，再分仓提交。多仓推送按[统一入口](../API参数规范.md#本地统一推送与联合检查)执行，顺序为 Server、Query、Web、Mobile、主仓库。Server 推送成功后立即按完整 SHA 跟踪到镜像发布结束，其余推送并行继续。插件和 Playwright 独立管理。
6. **验收后恢复发布。** 核对四份 SHA 的联合契约检查、各仓 CI 结果和镜像摘要。Server、Web 的 ACR 标签为完整 SHA，Query 为 `sha-<完整 SHA>`，Mobile 仅发布 `latest`，在发布任务摘要中核对提交号与镜像摘要。检查目标标签存在，不能只看 CI 绿色。发布工作流可能更新 `latest`，未经发布授权不手动触发。域名接入和生产更新另开窗口。

**异常处理。** 单仓转移失败时记录实际归属，保持暂停，按 ID 和 SHA 从失败处继续。新地址不可写先查组织权限和授权范围。镜像发布失败时保留线上实例及原 ACR 路径，核对各标签，暂停自动拉取。优先在新组织修复，不假设能转回旧名，不在旧路径新建同名仓库覆盖重定向。

**本次核查边界。** 已查 GitHub 元数据、工作流、仓库 Secrets 名称、主分支和本地源码，只核对密钥名称。七仓均为公开非 fork 仓库，当前账号有管理权限，未启用 GitHub Pages。GHCR 清单可读，包管理接口缺少 `read:packages`，尚未核实包的管理权限、组织应用授权和 ACR 实际写权限。未创建组织、转仓、改远端、推送、发布或部署。
