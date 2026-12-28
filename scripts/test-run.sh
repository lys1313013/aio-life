#!/usr/bin/env bash
# 隔离 PATH，验证命令顺序、互斥和故障恢复，不访问本机 Docker。
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp run.sh "$work/"
touch "$work/.env"
for tool in bash dirname jq mv cat awk rm; do ln -s "$(command -v "$tool")" "$work/$tool"; done
cat > "$work/curl" <<'SH'
#!/bin/bash
[[ ${!#} == https://mobile.aiolife.top/ ]] || exit 2
if [[ $scenario == wrong-site ]]; then echo 'other site'; else echo 'name="application-name" content="AIO Life Mobile"'; fi
SH
cat > "$work/flock" <<'SH'
#!/bin/bash
echo "$PPID" > pid
[[ $* == '-n 9' && $scenario != locked ]]
SH
printf '#!/bin/sh\nexit 0\n' > "$work/sleep"
cat > "$work/docker" <<'SH'
#!/bin/bash
set -eu
service=${!#}
action() { echo "$1" >> actions; }
target() {
    if [[ $changes == *"$1"* ]]; then echo "sha256:new-$1"; else echo "sha256:old-$1"; fi
}
case "$1" in
    compose)
        [[ "$2 $3 $4 $5" == '-f docker-compose.yml --profile *' ]] || exit 2
        shift 5 ;;
    image)
        if [[ $* == 'image inspect sha256:'* ]]; then
            [[ $scenario != local-missing || $service != sha256:old-query ]] || exit 1
            [[ $scenario != gone ]] || exit 1
            exit 0
        fi
        [[ $* == 'image inspect -f {{.Id}} '*:latest ]] || exit 2
        [[ $scenario != missing-image || $service != frontend:latest ]] || exit 1
        target "${service%:latest}"
        exit ;;
    inspect)
        read -r image running < "$service"
        case "$3" in
            '{{.Image}} {{.State.Running}}') echo "$image $running" ;;
            *Health*)
                if [[ $scenario == unhealthy && $image == *new* ]]; then echo "$image unhealthy"
                else echo "$image healthy"; fi ;;
            *) exit 2 ;;
        esac
        exit ;;
    *) exit 2 ;;
esac
case "$*" in
    'ps -a --format json')
        echo '{"Service":"backend-blue","State":"running","Status":"Up (healthy)"}'
        echo '{"Service":"query-blue","State":"running","Status":"Up (healthy)"}'
        echo '{"Service":"mobile","State":"running","Status":"Up (healthy)"}'
        echo '{"Service":"backend","State":"exited","Status":"old project"}' ;;
    'logs --tail 100 '*) action "$*" ;;
    'ps -aq '*|'ps -q '*)
        if [[ -e $service ]]; then echo "$service"; fi ;;
    'pull --policy always '*)
        action pull
        if [[ $scenario == query-only ]]; then
            [[ $* == 'pull --policy always query-green' ]] || exit 2
        elif [[ $scenario == mobile-only ]]; then
            [[ $* == 'pull --policy always mobile' ]] || exit 2
        fi
        [[ $scenario != pull ]] || exit 1 ;;
    'config --no-env-resolution --format json')
        echo '{"services":{"backend-green":{"image":"backend:latest"},"query-green":{"image":"query:latest"},"frontend":{"image":"frontend:latest"},"mobile":{"image":"mobile:latest"}}}' ;;
    '-f - up --no-deps --no-build --pull never --force-recreate '*)
        read -r override
        running=true
        image=$(target "${service%-*}")
        if [[ $scenario == restart* ]]; then image="sha256:old-${service%-*}"; fi
        if [[ ( $service == frontend || $service == mobile ) && $override == "services: {$service: {image: \"sha256:old-$service\"}}" && $scenario != restart* ]]; then
            image=sha256:old-$service
            if [[ $* == *'--no-start'* ]]; then running=false; fi
            action "restore-$running"
            [[ $scenario != restore-failed ]] || exit 1
        else
            [[ $override == "services: {$service: {image: \"$image\"}}" ]] || exit 2
            if [[ $service == query-* ]]; then timeout=90; else timeout=180; fi
            [[ $* == *"-d --wait --wait-timeout $timeout $service" ]] || exit 2
            action "up-$service"
            if [[ $scenario == term ]]; then kill -TERM "$(<pid)"; fi
            [[ $scenario != "fail-$service" && $scenario != restore-failed ]] || exit 1
        fi
        echo "$image $running" > "$service" ;;
    'stop '*)
        action "stop-$service"
        if [[ -f $service ]]; then read -r image running < "$service"; echo "$image false" > "$service"; fi ;;
    'rm -sf frontend'|'rm -sf mobile') action "remove-$service" ;;
    'exec -T backend-'*' wget '*)
        action "drain-$3"
        [[ $* == *" -T 3 -Y off -O - --header Content-Type: application/json --post-data={} http://127.0.0.1:45679/actuator/mcpdrain" &&
           -f verified && $(<verified) == "$(<live)" && $(<live) != "$3 "* ]] || { action unsafe; exit 1; }
        : > signaled
        if [[ $scenario == drain-failed || $scenario == stuck ]]; then exit 1; fi
        if [[ $scenario == bad-result ]]; then echo '<html>'; else echo 3; fi ;;
    'exec -T gateway curl '*)
        case "$service" in
            */active) echo "$(<live)" ;;
            */index.html) [[ $scenario != web-failed ]] ;;
            */)
                if [[ $* == *'Host: mobile.aiolife.top'* ]]; then
                    [[ $scenario != mobile-down ]] || exit 1
                    echo 'name="application-name" content="AIO Life Mobile"'
                elif [[ $* == *'Host: aiolife.top'* ]]; then
                    if [[ -e .env.gateway/mobile-redirect.conf && $scenario != missing-redirect ]]; then
                        echo '302https://mobile.aiolife.top/'
                    else echo 200; fi
                else exit 2; fi ;;
            */api/auth/legal)
                if [[ ( $scenario == bad-code || $scenario == restart-bad ) && $service == *backend-green* ]]; then
                    echo '{"code":"0","data":{"version":"1"}}'
                elif [[ $scenario == drain-unhealthy || $(<live) == backend-green* &&
                    ( $scenario == late && -e observed || $scenario == after-drain && -e signaled ) ]]; then
                    echo '{"code":1}'
                else
                    if [[ $service == *backend:45678/* ]]; then echo "$(<live)" > verified; fi
                    echo '{"code":0,"data":{"version":"1"}}'
                fi ;;
            */api/v1/datasets)
                if [[ $scenario == bad-query && $service == *query-green* ]] ||
                   [[ $scenario == query-proxy && $service == *query-api/* && $(<live) == *query-green ]]; then
                    echo '{"rscode":"AUTH_REQUIRED"} 200'
                else echo '{"rscode":"AUTH_REQUIRED"} 401'; fi ;;
            *) exit 2 ;;
        esac ;;
    'exec -T gateway nginx -t')
        action test
        [[ $scenario != nginx-bad ]] || exit 1
        [[ $scenario != invalid || $(<.env.gateway/active.conf) != *green* ]] || exit 1 ;;
    'exec -T gateway nginx -s reload')
        action reload
        if [[ $scenario == reload-failed ]]; then exit 1; fi
        if [[ $scenario != stale ]]; then
            : > reloaded
            { read -r _ _ _ _ _ backend _; read -r _ _ _ _ _ query _; } < .env.gateway/active.conf
            echo "${backend%;} ${query%;}" > live
            if [[ $scenario == interrupted && $backend == backend-green* ]]; then kill -TERM "$(<pid)"; fi
        fi ;;
    'exec -T gateway ps -o pid,args')
        if [[ -f reloaded ]]; then echo '42 nginx: worker process'; else echo '32 nginx: worker process'; fi ;;
    'exec -T gateway ps -o args')
        if [[ $scenario == unknown-workers ]]; then exit 1; fi
        if [[ $scenario == changed-route ]]; then echo 'backend-blue query-blue' > live; fi
        if [[ $scenario == stuck ]]; then
            echo 'nginx: worker process is shutting down'
        elif [[ $scenario == late || $scenario == after-drain || $scenario == retry-drain || $scenario == drain-failed ]]; then
            if [[ ! -e observed ]]; then
                echo 'nginx: worker process is shutting down'
            fi
            : > observed
        fi
        echo 'nginx: worker process' ;;
    *) echo "Unexpected compose $*" >&2; exit 2 ;;
esac
SH
chmod +x "$work/docker" "$work/flock" "$work/sleep" "$work/curl"
cd "$work"
count=0
check() {
    local status=0
    count=$((count + 1))
    rm -rf .env.gateway
    mkdir .env.gateway
    rm -f backend-green query-green frontend backend-blue observed reloaded verified signaled .env.update.lock
    echo 'backend-blue query-blue' > live
    printf 'map $host $backend { default backend-blue; }\nmap $host $query { default query-blue; }\n' > .env.gateway/active.conf
    echo 'sha256:old-query true' > query-blue
    echo 'sha256:old-backend true' > backend-blue
    echo "sha256:old-frontend ${5:-true}" > frontend
    echo "sha256:old-mobile ${5:-true}" > mobile
    case "$2" in
        absent) rm backend-blue ;;
        first-frontend) rm frontend ;;
        first-mobile) rm mobile ;;
        mobile-down) echo 'aiolife.top 1;' > .env.gateway/mobile-redirect.conf ;;
        busy) echo 'sha256:old-query true' > query-green ;;
        busy-backend|drain-unhealthy) echo 'sha256:old-backend true' > backend-green ;;
        mismatch) echo 'backend-green query-blue' > live ;;
        gone) printf 'sha256:%064d\n' 1 > .env.gateway/backend.previous ;;
        broken) echo bad-id > .env.gateway/query.previous ;;
    esac
    : >actions
    local args=(update)
    if (( $# >= 6 )); then args=("${@:6}"); fi
    PATH="$work" changes="$1" scenario="$2" ./run.sh "${args[@]}" > log 2>&1 || status=$?
    if [[ $status != "$3" || $(paste -sd ' ' actions) != "$4" ]]; then
        echo "失败 $*，退出码 $status" >&2
        cat log actions >&2
        exit 1
    fi
}
backend='up-backend-green test reload drain-backend-blue stop-backend-blue'
query='up-query-green test reload stop-query-blue'
all='backend query frontend mobile'
PATH="$work" changes="$all" scenario=locked ./run.sh help > log
grep -q '用法' log
[[ ! -e .env.update.lock ]]
for invalid in 'backend' 'update wrong' 'update query more' 'restart gateway' 'restart all extra' \
    'rollback' 'rollback frontend' 'rollback query extra' 'logs' 'logs --help' 'logs query -x' \
    'mobile-redirect' 'mobile-redirect yes' 'mobile-redirect on extra' 'rollback mobile' \
    'reload' 'reload backend' 'drain all' 'init backend' 'status query' 'help restart'; do
    # 这些固定字符串模拟用户传入的多个独立参数。
    read -r -a args <<< "$invalid"
    check "$all" ok 2 '' true "${args[@]}"
    test ! -e .env.update.lock
done
check none locked 0 '' true status
grep -q '运行容器  3' log
grep -q 'mobile .*healthy' log
if grep -q 'old project' log; then exit 1; fi
test ! -e .env.update.lock
PATH="$work" changes="$all" scenario=locked ./run.sh > log
grep -q 'backend-blue query-blue' log
grep -q '用法' log
test ! -s actions && test ! -e .env.update.lock
check none locked 0 'logs --tail 100 backend-blue' true logs backend
check none locked 0 'logs --tail 100 -f query-blue' true logs query -f
check none locked 0 'logs --tail 100 gateway' true logs nginx
check none locked 0 'logs --tail 100 frontend' true logs frontend
check none locked 0 'logs --tail 100 -f mobile' true logs mobile -f
check none wrong-site 1 '' true mobile-redirect on
test ! -e .env.gateway/mobile-redirect.conf
check none missing-redirect 1 'test reload test reload' true mobile-redirect on
test ! -e .env.gateway/mobile-redirect.conf
check none ok 0 'test reload' true mobile-redirect on
grep -qx 'aiolife.top 1;' .env.gateway/mobile-redirect.conf
check none mobile-down 0 'test reload' true mobile-redirect off
test ! -e .env.gateway/mobile-redirect.conf
check none mobile-down 1 'test reload' true reload nginx
check none nginx-bad 1 'test' true reload nginx
check none stale 1 'test reload' true reload nginx
check none web-failed 1 'test reload' true reload nginx
check none ok 0 'test reload' true reload nginx
check none locked 1 '' true restart
check none locked 1 '' true reload nginx
check none ok 1 '' true rollback backend
check none broken 1 '' true rollback query
check none gone 1 '' true rollback backend
check "$all" local-missing 1 '' true restart
check "$all" absent 1 '' true restart
check "$all" restart 0 "$backend $query up-frontend up-mobile" true restart all
test "$(<backend-green)" = 'sha256:old-backend true'
test "$(<query-green)" = 'sha256:old-query true'
test "$(<frontend)" = 'sha256:old-frontend true'
test "$(<mobile)" = 'sha256:old-mobile true'
test ! -e .env.gateway/backend.previous && test ! -e .env.gateway/query.previous
check "$all" restart 0 "$query" true restart query
check "$all" restart 0 "$backend" true restart backend
check "$all" restart 0 'up-frontend' true restart frontend
check "$all" restart 0 'up-mobile' true restart mobile
check mobile first-mobile 1 '' true restart mobile
check "$all" restart-bad 1 'up-backend-green stop-backend-green' true restart
test "$(<live)" = 'backend-blue query-blue'
check none ok 0 'pull'
check none query-only 0 'pull' true update query
test "$(<live)" = 'backend-blue query-blue'
check none ok 0 'pull' true update backend
check none ok 0 'pull' true update frontend
check none mobile-only 0 'pull' true update mobile
check mobile mobile-only 0 'pull up-mobile' true update mobile
check mobile first-mobile 0 'pull up-mobile' true update mobile
check mobile fail-mobile 1 'pull up-mobile restore-false' false update mobile
check mobile unhealthy 1 'pull up-mobile restore-true' true update mobile
test "$(<mobile)" = 'sha256:old-mobile true'
test "$(<frontend)" = 'sha256:old-frontend true'
check query query-only 0 "pull $query" true update query
test "$(<live)" = 'backend-blue query-green'
test "$(<.env.gateway/query.previous)" = 'sha256:old-query'
check frontend ok 0 'pull up-frontend'
check backend ok 0 "pull $backend"
grep -q '已结束 3 个 MCP SSE 监听' log
check backend drain-failed 0 "pull $backend"
grep -Fq '[backend-blue] MCP SSE 清理命令执行失败（退出码 1），继续等待旧请求结束。' log
check backend bad-result 0 "pull $backend"
grep -Fq '[backend-blue] MCP SSE 清理接口未返回有效的监听数量，继续等待旧请求结束。' log
check backend stuck 1 'pull up-backend-green test reload drain-backend-blue'
grep -q '保留两个实例' log
test "$(<backend-blue)" = 'sha256:old-backend true'
test "$(<backend-green)" = 'sha256:new-backend true'
check backend retry-drain 0 'pull up-backend-green test reload drain-backend-blue drain-backend-blue stop-backend-blue'
check backend changed-route 1 'pull up-backend-green test reload'
test "$(<backend-blue)" = 'sha256:old-backend true'
test "$(<backend-green)" = 'sha256:new-backend true'
check query ok 0 "pull $query"
check "$all" ok 0 "pull $backend $query up-frontend up-mobile"
check "$all" fail-mobile 1 "pull $backend $query up-frontend up-mobile restore-true"
test "$(<frontend)" = 'sha256:new-frontend true'
test "$(<mobile)" = 'sha256:old-mobile true'
check "$all" locked 1 ''
check "$all" mismatch 1 ''
check "$all" busy 1 ''
check "$all" busy 0 'stop-query-green' true drain
check "$all" busy-backend 0 'drain-backend-green stop-backend-green' true drain
check "$all" drain-unhealthy 1 '' true drain
check "$all" pull 1 'pull'
check "$all" missing-image 1 'pull'
check "$all" absent 1 'pull'
check "$all" fail-backend-green 1 'pull up-backend-green stop-backend-green'
check "$all" fail-query-green 1 "pull $backend up-query-green stop-query-green"
test "$(<live)" = 'backend-green query-blue'
check "$all" query-proxy 1 "pull $backend up-query-green test reload test reload stop-query-green"
test "$(<live)" = 'backend-green query-blue'
test "$(<backend-green)" = 'sha256:new-backend true'
test "$(<query-blue)" = 'sha256:old-query true'
test ! -e .env.gateway/query.previous
check "$all" fail-frontend 1 "pull $backend $query up-frontend restore-true"
grep -q 已恢复 log
check frontend fail-frontend 1 'pull up-frontend restore-false' false
check frontend first-frontend 0 'pull up-frontend'
check "$all" unhealthy 1 'pull up-backend-green stop-backend-green'
check "$all" term 1 'pull up-backend-green stop-backend-green'
check query term 1 'pull up-query-green stop-query-green'
check "$all" bad-code 1 'pull up-backend-green stop-backend-green'
check query bad-query 1 'pull up-query-green stop-query-green'
check backend invalid 1 'pull up-backend-green test test reload drain-backend-green stop-backend-green'
check backend stale 1 'pull up-backend-green test reload test reload drain-backend-green stop-backend-green'
check backend interrupted 1 'pull up-backend-green test reload test reload drain-backend-green stop-backend-green'
check backend late 1 'pull up-backend-green test reload test reload drain-backend-green stop-backend-green'
check backend after-drain 1 'pull up-backend-green test reload drain-backend-blue test reload drain-backend-green stop-backend-green'
test "$(<live)" = 'backend-blue query-blue'
test ! -e .env.gateway/backend.previous
check backend reload-failed 1 'pull up-backend-green test reload test reload'
grep -q 回滚未确认 log
check "$all" unknown-workers 1 'pull up-backend-green test reload'
check frontend restore-failed 1 'pull up-frontend restore-true'
grep -q 回滚失败 log
echo "run.sh 共 $count 个模拟场景通过。"
