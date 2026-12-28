#!/usr/bin/env bash
# 117 运维入口。只有 init 会启动网关，日常发布保持宝塔和网关容器不动。
set -euo pipefail
cd "$(dirname "$0")"
compose() { docker compose -f docker-compose.yml --profile '*' "$@"; }
gateway() { compose exec -T gateway "$@"; }
fail() { echo "$*" >&2; exit 1; }

usage() {
    cat <<'HELP'
用法  ./run.sh <命令> [服务]

  status                               查看在线路由、容器状态和回滚记录
  logs <backend|query|frontend|mobile|nginx> [-f]  查看最近 100 行日志，-f 持续跟踪
  update  [all|backend|query|frontend|mobile]  拉取镜像，只发布镜像有变化的服务
  restart [all|backend|query|frontend|mobile]  使用在线镜像重新加载配置，不拉取镜像
  rollback <backend|query>              切回上个不同版本的本地镜像
  reload nginx                         校验并平滑重载网关配置
  mobile-redirect <on|off>             开关主站移动设备跳转，开启前检查公网 H5
  drain                                等待旧请求结束并停止残留备用实例
  init                                 首次启动蓝实例、网关、Web 和移动端 H5
  help                                 查看帮助

不带参数只显示状态和帮助。update 和 restart 省略服务时按后端、Query、Web、移动端 H5 顺序执行。
后端和 Query 使用蓝绿切换。Web 和移动端 H5 各为单实例，重建时页面可能短暂不可用。网关不参与重建。
HELP
}

invalid_args() { usage >&2; exit 2; }

snapshot() {
    local cid
    cid=$(compose ps -aq "$1") || return 1
    [[ $cid != *$'\n'* ]] || return 1
    if [[ -z $cid ]]; then echo 'absent false'; return; fi
    docker inspect -f '{{.Image}} {{.State.Running}}' "$cid"
}

verify() {
    local cid actual
    cid=$(compose ps -q "$1") || return 1
    [[ -n $cid ]] || return 1
    actual=$(docker inspect -f '{{.Image}} {{if .State.Health}}{{.State.Health.Status}}{{end}}' "$cid") || return 1
    [[ $actual == "$2 healthy" ]]
}

# 重启与回退只使用本地镜像，不重新解析 latest。
deploy() {
    local timeout=180
    if [[ $1 == query-* ]]; then timeout=90; fi
    local options=(-d --wait --wait-timeout "$timeout")
    if [[ ${3:-true} == false ]]; then options=(--no-start); fi
    printf 'services: {%s: {image: "%s"}}\n' "$1" "$2" |
        compose -f - up --no-deps --no-build --pull never --force-recreate "${options[@]}" "$1" || return 1
    if [[ ${3:-true} == false ]]; then
        [[ $(snapshot "$1") == "$2 false" ]]
    else
        verify "$1" "$2"
    fi
}

# Web 和 H5 各自独立。EXIT 回调在函数退出后仍需读取目标和原状态。
restore_frontend() {
    trap - EXIT
    trap '' HUP INT TERM
    if [[ $previous == absent ]]; then
        compose rm -sf "$client"
    elif deploy "$client" "$previous" "$running"; then
        echo "[$client] 已恢复旧镜像和运行状态。" >&2
    else
        echo "[$client] 回滚失败，请检查容器日志。" >&2
    fi
    exit 1
}

update_frontend() {
    local state
    client=$1
    state=$(snapshot "$client")
    previous=${state% *}
    running=${state##* }
    if [[ $action == restart && $state != "$2 true" ]]; then
        fail "[$client] 在线镜像或运行状态已变化，停止重启。"
    fi
    if [[ $previous == "$2" && $action == update ]]; then
        verify "$client" "$2" || fail "[$client] 镜像未变化，但服务未就绪。"
        echo "[$client] 镜像未变化，跳过"
        return
    fi
    trap restore_frontend EXIT
    deploy "$client" "$2" || fail "[$client] 更新失败，尝试恢复原状态。"
    trap - EXIT
    echo "[$client] 更新成功"
}

route_dir=.env.gateway
redirect_file="$route_dir/mobile-redirect.conf"
initial='backend-blue query-blue'

# 一个文件同时保存两条路由。只接受已知的两组服务名。
render_routes() {
    printf 'map $host $backend { default %s; }\nmap $host $query { default %s; }\n' "${1% *}" "${1#* }"
}
write_routes() {
    render_routes "$1" > "$route_dir/active.tmp" &&
        mv "$route_dir/active.tmp" "$route_dir/active.conf"
}
live_routes() { gateway curl -fsS --max-time 3 http://127.0.0.1:8090/active; }
read_routes() {
    routes=$(live_routes) && [[ $routes =~ ^backend-(blue|green)' 'query-(blue|green)$ ]]
}
routes_match() {
    [[ -f $route_dir/active.conf && $(<"$route_dir/active.conf") == "$(render_routes "$routes")" ]]
}

previous_image() {
    local file="$route_dir/$1.previous" image
    [[ -s $file ]] || { echo "[$1] 没有可回滚的镜像记录。" >&2; return 1; }
    image=$(<"$file")
    [[ $image =~ ^sha256:[0-9a-f]{64}$ ]] || { echo "[$1] 回滚镜像 ID 无效。" >&2; return 1; }
    docker image inspect "$image" >/dev/null 2>&1 || { echo "[$1] 回滚镜像在本机不可用。" >&2; return 1; }
    echo "$image"
}

show_status() {
    local result=0 service image
    echo 'AIO Life 服务状态'
    if [[ ! -f .env ]]; then
        echo '部署目录缺少 .env，无法读取服务状态。' >&2
        return 1
    fi
    if read_routes; then
        printf '在线路由  %s\n' "$routes"
        if [[ -f $redirect_file ]]; then echo '移动端跳转配置  on'; else echo '移动端跳转配置  off'; fi
        if ! routes_match; then
            echo '警告：磁盘路由与在线路由不一致。' >&2
            result=1
        fi
    else
        echo '无法读取网关在线路由。' >&2
        result=1
    fi
    # Compose 版本可能返回 JSON 数组或逐行对象。忽略迁移前保留的旧项目容器。
    compose ps -a --format json | jq -rs '
        flatten | map(select(.Service | test("^(gateway|frontend|mobile|(backend|query)-(blue|green))$"))) |
        "运行容器  \(map(select(.State=="running")) | length)",
        (sort_by(.Service)[] | "  \((.Service + "                  ")[:18])\(.Status // .State)")
    ' || return 1
    for service in backend query; do
        if image=$(previous_image "$service" 2>/dev/null); then
            echo "[$service] 可回滚到 ${image:0:19}"
        elif [[ -s $route_dir/$service.previous ]]; then
            echo "[$service] 回滚镜像不可用"
        else
            echo "[$service] 暂无回滚记录"
        fi
    done
    return "$result"
}

show_logs() {
    local service=$1
    shift
    case "$service" in
        backend|query)
            read_routes || fail '无法确认在线实例，请检查网关。'
            if [[ $service == backend ]]; then service=${routes% *}; else service=${routes#* }; fi ;;
        nginx) service=gateway ;;
    esac
    compose logs --tail 100 "$@" "$service"
}

select_pair() {
    family=$1
    if [[ $family == backend ]]; then active=${routes% *}; else active=${routes#* }; fi
    if [[ $active == *-blue ]]; then candidate=$family-green; else candidate=$family-blue; fi
}

# 业务端口与管理端口分开检查。Query 的匿名目录请求必须精确返回鉴权错误。
probe_backend() {
    gateway curl -fsS --max-time 10 "http://$1/api/auth/legal" |
        jq -es 'length == 1 and .[0].code == 0 and (.[0].data.version | type == "string")' >/dev/null
}
probe_query() {
    gateway curl -sS --max-time 10 -w '\n%{http_code}' "http://$1/api/v1/datasets" |
        jq -es 'length == 2 and .[0].rscode == "AUTH_REQUIRED" and .[1] == 401' >/dev/null
}
probe_gateway() {
    if [[ $1 == backend ]]; then
        probe_backend 127.0.0.1:8080 && probe_backend backend:45678
    else
        probe_query 127.0.0.1:8080/query-api && probe_query aio-life-query:45680
    fi
}

# 检查真实 H5 首页，避免把其他站点或桌面版的 HTTP 200 当成接入成功。
probe_mobile() {
    local html
    html=$(gateway curl -fsS --max-time 10 -H 'Host: mobile.aiolife.top' http://127.0.0.1:8080/) &&
        [[ $html == *'name="application-name" content="AIO Life Mobile"'* ]]
}

switch_routes() {
    local attempt
    write_routes "$1" || return 1
    gateway nginx -t || return 1
    gateway nginx -s reload || return 1
    for attempt in {1..15}; do
        sleep 1
        if [[ $(live_routes) == "$1" ]]; then
            probe_gateway "$family"
            return
        fi
    done
    return 1
}

# 直接进入退役实例，避免通过网关误关新实例的监听。
drain_mcp() {
    local closed reason
    if closed=$(compose exec -T "$1" wget -q -T 3 -Y off -O - --header 'Content-Type: application/json' \
            --post-data='{}' http://127.0.0.1:45679/actuator/mcpdrain); then
        if [[ $closed =~ ^[0-9]+$ ]]; then
            if [[ $closed != 0 ]]; then echo "[$1] 已结束 $closed 个 MCP SSE 监听"; fi
            return 0
        fi
        reason='MCP SSE 清理接口未返回有效的监听数量'
    else
        reason="MCP SSE 清理命令执行失败（退出码 $?）"
    fi
    echo "[$1] ${reason}，继续等待旧请求结束。" >&2
    return 1
}

# 等待旧 worker 退出。1 表示新版本探测失败，2 表示无法安全停旧实例。
wait_workers() {
    local expected=$1 retiring=$2 workers attempt drain=false
    if [[ $family == backend ]]; then
        case "${expected% *} $retiring" in
            'backend-blue backend-green'|'backend-green backend-blue') drain=true ;;
            *) return 2 ;;
        esac
    fi
    for attempt in {1..120}; do
        workers=$(gateway ps -o args) || return 2
        [[ $workers == *'nginx: worker process'* ]] || return 2
        if (( attempt == 1 || attempt % 5 == 0 )) || [[ $workers != *'worker process is shutting down'* ]]; then
            [[ $(live_routes) == "$expected" ]] || return 2
            probe_gateway "$family" || return 1
            # 即使 worker 已退出，后端也可能仍持有超时断开的 GET。等待时兼顾刚完成鉴权的监听。
            if [[ $drain == true ]]; then drain_mcp "$retiring" || drain=false; fi
        fi
        if [[ $workers != *'worker process is shutting down'* ]]; then return 0; fi
        sleep 1
    done
    return 2
}

retire() {
    wait_workers "$routes" "$1" || fail '[gateway] 无法确认路由、健康或旧请求状态，保留两个实例。'
    compose stop "$1"
}

# EXIT 回调使用当前这一对的状态。前一对已经完成的发布不受影响。
restore_pair() {
    trap - EXIT
    trap '' HUP INT TERM
    if [[ $switching == false ]]; then
        echo "[$candidate] 启动或预检失败，流量仍在 ${active}。" >&2
        compose stop "$candidate"
    elif switch_routes "$routes"; then
        echo "[gateway] 已切回 ${active}。" >&2
        retire "$candidate"
    else
        echo '[gateway] 回滚未确认，保留两个实例，请检查网关和服务日志。' >&2
    fi
    exit 1
}

update_pair() {
    local state next drain_status=0
    select_pair "$1"
    state=$(snapshot "$active")
    [[ $state == *' true' ]] || fail "[$active] 在线实例异常。"
    if [[ $action == restart && ${state% *} != "$2" ]]; then
        fail "[$active] 在线镜像已变化，停止重启。"
    fi
    if [[ ${state% *} == "$2" && $action == update ]]; then
        verify "$active" "$2" || fail "[$active] 镜像未变化，但服务未就绪。"
        echo "[$active] 镜像未变化，跳过"
        return
    fi
    [[ $(live_routes) == "$routes" ]] || fail '[gateway] 发布期间路由已变化。'
    echo "[$candidate] 启动并验证 $2"
    switching=false
    trap restore_pair EXIT
    deploy "$candidate" "$2" || fail "[$candidate] 镜像或健康检查失败。"
    if [[ $family == backend ]]; then
        probe_backend "$candidate:45678" || fail "[$candidate] 业务探测失败。"
    else
        probe_query "$candidate:45680" || fail "[$candidate] 鉴权探测失败。"
    fi
    next=${routes/$active/$candidate}
    switching=true
    switch_routes "$next" || fail '[gateway] 切换或代理验证失败。'
    echo "[gateway] $active → ${candidate}，等待旧请求结束"
    wait_workers "$next" "$active" || drain_status=$?
    [[ $drain_status != 1 ]] || fail "[$candidate] 等待旧请求期间探测失败。"
    verify "$candidate" "$2" || fail "[$candidate] 切换后健康检查失败。"
    if [[ ${state% *} != "$2" ]]; then
        printf '%s\n' "${state% *}" > "$route_dir/previous.tmp"
        mv "$route_dir/previous.tmp" "$route_dir/$family.previous"
    fi
    trap - EXIT
    routes=$next
    [[ $drain_status == 0 ]] || fail '[gateway] 无法确认旧请求已结束，保留两个实例，稍后执行 ./run.sh drain。'
    compose stop "$active"
}

initialize() {
    mkdir -p "$route_dir"
    # 首次启动中断可以重试，不能覆盖已发布的路由或激活第二套实例。
    [[ ! -f $route_dir/active.conf || $(<"$route_dir/active.conf") == "$(render_routes "$initial")" ]] ||
        fail '已有其他路由，禁止重新初始化。'
    for name in backend query; do
        [[ ! -f $route_dir/$name.previous && $(snapshot "$name-green") == 'absent false' ]] ||
            fail "[$name] 已有发布记录，请核实部署状态。"
    done
    compose up -d --no-deps --no-recreate --wait --wait-timeout 180 backend-blue query-blue
    write_routes "$initial"
    compose up -d --no-deps --no-recreate --wait --wait-timeout 60 gateway
    [[ $(live_routes) == "$initial" ]] || fail '网关未加载初始路由。'
    probe_gateway backend || fail '后端代理验证失败。'
    probe_gateway query || fail 'Query 代理验证失败。'
    compose up -d --no-deps --wait --wait-timeout 180 frontend mobile
    probe_mobile || fail '[gateway] H5 入口验证失败。'
    echo "初始化完成，当前为 $initial"
}

# 平滑重载时路由名称不会变化，因此还要确认新工作进程已启动。
worker_ids() {
    gateway ps -o pid,args | awk '$2=="nginx:" && $3=="worker" && $4=="process" && NF==4 {print $1}'
}
reload_nginx() {
    local before after attempt
    gateway nginx -t
    before=$(worker_ids)
    [[ -n $before ]] || fail '[gateway] 未找到 Nginx 工作进程。'
    gateway nginx -s reload
    for attempt in {1..15}; do
        sleep 1
        after=$(worker_ids) || continue
        if [[ -n $after && $after != "$before" && $(live_routes) == "$routes" ]]; then
            probe_gateway backend || fail '[gateway] 重载后后端代理验证失败。'
            probe_gateway query || fail '[gateway] 重载后 Query 代理验证失败。'
            gateway curl -fsS --max-time 10 http://127.0.0.1:8080/index.html >/dev/null ||
                fail '[gateway] 重载后前端代理验证失败。'
            if [[ $action != mobile-redirect || $scope != off ]]; then
                probe_mobile || fail '[gateway] 重载后 H5 入口验证失败。'
            fi
            echo "[gateway] 重载成功，当前为 $routes"
            return
        fi
    done
    fail '[gateway] 重载后未确认新工作进程或在线路由，请检查网关日志。'
}

disable_failed_redirect() {
    trap - EXIT
    rm -f "$redirect_file"
    echo '[gateway] 启用失败，撤销跳转配置。' >&2
    gateway nginx -t && gateway nginx -s reload || echo '[gateway] 请检查网关是否已关闭跳转。' >&2
    exit 1
}

set_mobile_redirect() {
    local html result expected=200
    if [[ $1 == on ]]; then
        probe_mobile || fail '[gateway] 本机 H5 入口未就绪，请先更新 mobile 并重载网关。'
        html=$(curl -fsS --max-time 10 https://mobile.aiolife.top/) &&
            [[ $html == *'name="application-name" content="AIO Life Mobile"'* ]] ||
            fail '[gateway] 公网 mobile.aiolife.top 尚未返回 H5 首页，请检查域名、证书和回源。'
        trap disable_failed_redirect EXIT
        printf 'aiolife.top 1;\n' > "$redirect_file.tmp"
        mv "$redirect_file.tmp" "$redirect_file"
        expected='302https://mobile.aiolife.top/'
    else
        rm -f "$redirect_file"
    fi
    reload_nginx
    result=$(gateway curl -sS --max-time 10 -o /dev/null -w '%{http_code}%{redirect_url}' \
        -H 'Host: aiolife.top' -A 'iPhone' http://127.0.0.1:8080/)
    [[ $result == "$expected" ]] || fail '[gateway] 手机访问主站的结果与预期不符。'
    trap - EXIT
    echo "[gateway] 移动端跳转 $1"
}

# 无参数及只读命令不获取发布锁。所有参数都在执行 Docker 操作前校验。
if (( $# == 0 )); then
    show_status || :
    echo
    usage
    exit 0
fi
action=$1
scope=${2-all}
case "$action" in
    help|-h|--help) (( $# == 1 )) || invalid_args; usage; exit 0 ;;
    status) (( $# == 1 )) || invalid_args; show_status; exit 0 ;;
    logs)
        (( $# == 2 || $# == 3 )) || invalid_args
        case "$scope" in backend|query|frontend|mobile|nginx|gateway) ;; *) invalid_args ;; esac
        if (( $# == 3 )); then [[ $3 == -f || $3 == --follow ]] || invalid_args; fi
        shift
        show_logs "$@"
        exit 0 ;;
    update|restart)
        (( $# <= 2 )) || invalid_args
        case "$scope" in all|backend|query|frontend|mobile) ;; *) invalid_args ;; esac ;;
    rollback) [[ $# == 2 && ( $scope == backend || $scope == query ) ]] || invalid_args ;;
    mobile-redirect) [[ $# == 2 && ( $scope == on || $scope == off ) ]] || invalid_args ;;
    reload) [[ $# == 2 && $scope == nginx ]] || invalid_args ;;
    init|drain) (( $# == 1 )) || invalid_args ;;
    *) invalid_args ;;
esac

exec 9>>.env.update.lock
flock -n 9 || fail '已有运维任务正在运行，或无法获取发布锁。'
trap 'exit 1' HUP INT TERM

if [[ $action == init ]]; then initialize; exit 0; fi
read_routes || fail '无法识别网关路由。'
routes_match || fail '路由文件与在线配置不一致，请核实。'
if [[ $action == reload ]]; then reload_nginx; exit 0; fi
if [[ $action == mobile-redirect ]]; then set_mobile_redirect "$scope"; exit 0; fi

# 发布按后端、Query、Web、H5 串行进行。上次残留双实例时不能再启动另一对。
services=()
for name in backend query; do
    select_pair "$name"
    standby=$(snapshot "$candidate")
    if [[ $standby == *' true' ]]; then
        [[ $action == drain ]] || fail "[$candidate] 仍在运行，请先核实并执行 ./run.sh drain。"
        retire "$candidate"
    fi
    if [[ $scope == all || $scope == "$name" ]]; then services+=("$candidate"); fi
done
if [[ $action == drain ]]; then exit 0; fi
if [[ $action == rollback ]]; then
    image=$(previous_image "$scope")
    update_pair "$scope" "$image"
    exit 0
fi
for name in frontend mobile; do
    if [[ $scope == all || $scope == "$name" ]]; then services+=("$name"); fi
done

# 先固定全部目标镜像，再开始第一项操作。重启只读取当前容器的镜像 ID。
if [[ $action == update ]]; then
    compose pull --policy always "${services[@]}" || fail '镜像拉取失败，未更换容器。'
    images=$(compose config --no-env-resolution --format json | jq -e '.services | map_values(.image)')
fi
targets=()
for name in "${services[@]}"; do
    if [[ $action == restart ]]; then
        if [[ $name == frontend || $name == mobile ]]; then active=$name; else select_pair "${name%-*}"; fi
        state=$(snapshot "$active")
        [[ $state == *' true' ]] || fail "[$active] 没有运行中的实例，未执行重启。"
        image=${state% *}
        docker image inspect "$image" >/dev/null || fail "[$active] 本地镜像不可用，未执行重启。"
    else
        ref=$(jq -er --arg name "$name" '.[$name]' <<< "$images")
        image=$(docker image inspect -f '{{.Id}}' "$ref")
    fi
    targets+=("$image")
done
for i in "${!services[@]}"; do
    name=${services[i]}
    if [[ $name == frontend || $name == mobile ]]; then
        update_frontend "$name" "${targets[i]}"
    else
        update_pair "${name%-*}" "${targets[i]}"
    fi
done
