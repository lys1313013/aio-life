#!/usr/bin/env bash
# 真实 Nginx 与 Compose，Node 代替业务镜像。独立项目和随机端口，不访问业务网络或仓库。
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
cp -R run.sh docker-compose.yml nginx "$work/"
cd "$work"
export COMPOSE_PROJECT_NAME="gateway-test-$$"
REAL_DOCKER=$(command -v docker)
REAL_CURL=$(command -v curl)
export REAL_DOCKER REAL_CURL
dc() { "$REAL_DOCKER" compose --profile '*' "$@"; }
cleanup() {
    if [[ -e ready ]]; then
        dc down -v --timeout 2 >/dev/null
        "$REAL_DOCKER" image rm "$COMPOSE_PROJECT_NAME:new" >/dev/null 2>&1 || true
    fi
    rm -rf "$work"
}
trap cleanup EXIT
cat > .env <<'ENV'
AIO_QUERY_DATABASE_URL=postgresql://fixture
AIO_QUERY_SERVICE_KEY=fixture
AIO_LIFE_REDIS_HOST=fixture
ENV
env -i PATH="$PATH" HOME="$HOME" COMPOSE_PROJECT_NAME="$COMPOSE_PROJECT_NAME" \
    docker compose --profile '*' config --format json | jq '
    del(.services[].container_name) |
    .networks |= with_entries(.value = {}) |
    .volumes.audit = {} |
    .services.gateway.ports = [{"target":8080,"host_ip":"127.0.0.1"}] |
    .services |= with_entries(if .key == "gateway" then . else
      .key as $name |
      .value |= {
        image: "node:22-alpine", networks, profiles: (.profiles // []), restart: "no",
        environment: {ROLE:$name, CONFIG_MARKER:"${CONFIG_MARKER:-old}"},
        volumes: ["./fixture.js:/fixture.js:ro"],
        entrypoint: ["node","/fixture.js"],
        healthcheck:{test:["CMD","wget","-qO-","http://127.0.0.1:45679/actuator/health"],interval:"1s"}
      } end)
' > test.json
mv test.json docker-compose.yml
touch ready
cat > fixture.js <<'JS'
const http = require("http");
const role = process.env.ROLE;
const listeners = new Set();
console.log('fixture online ' + role);
const reply = (req, res) => {
  if (req.url.startsWith("/api/assets/home-scenes/")) {
    if (req.headers.cookie || req.headers.authorization) return res.writeHead(400).end();
    res.setHeader("Vary", "Origin");
    res.setHeader("Cache-Control", "max-age=31536000, public, immutable");
  }
  if (role === "mobile" && req.url === "/") {
    return res.end('<meta name="application-name" content="AIO Life Mobile">');
  }
  if (req.url === "/api/mcp" && req.method === "GET") {
    res.writeHead(200, {"Content-Type":"text/event-stream"});
    res.write("data: " + role + "\n\n");
    listeners.add(res);
    res.on("close", () => listeners.delete(res));
    return;
  }
  if (req.url === "/actuator/mcpdrain") {
    if (req.method !== "POST" || req.socket.localPort !== 45679 || !req.socket.remoteAddress.endsWith("127.0.0.1")) {
      res.statusCode = 403;
      return res.end();
    }
    const count = listeners.size;
    for (const listener of listeners) listener.end("data: closed\n\n");
    return res.end(String(count));
  }
  if (req.url.endsWith("/slow")) {
    res.write(role);
    return setTimeout(() => res.end("-done"), 12000);
  }
  const bad = process.env.BAD === "always" || (process.env.BAD === "proxy" && req.headers["x-real-ip"]);
  if (req.url === "/api/v1/datasets") {
    res.statusCode = bad ? 200 : 401;
    return res.end(JSON.stringify({rscode:"AUTH_REQUIRED"}));
  }
  if (req.url === "/api/auth/legal") {
    return res.end(JSON.stringify({code: bad ? 1 : 0, data:{version:role}}));
  }
  res.end(role + req.url);
};
for (const port of [45678,45679,45680,8080]) http.createServer(reply).listen(port);
JS
# 只替换远程拉取和公网域名检查。macOS 没有 flock 时不模拟并发，锁另由脚本测试覆盖。
mkdir bin
cat > bin/docker <<'SH'
#!/usr/bin/env bash
if [[ $* == *' pull --policy always '* ]]; then
    [[ ${NO_PULL:-0} != 1 ]] || exit 1
    exit 0
fi
exec "$REAL_DOCKER" "$@"
SH
cat > bin/curl <<'SH'
#!/usr/bin/env bash
if [[ ${!#} == https://mobile.aiolife.top/ ]]; then
    exec "$REAL_CURL" -fsS --max-time 10 -H 'Host: mobile.aiolife.top' "$url/"
fi
exec "$REAL_CURL" "$@"
SH
if ! command -v flock >/dev/null; then printf '#!/bin/sh\nexit 0\n' > bin/flock; fi
chmod +x bin/*
export PATH="$work/bin:$PATH"
./run.sh init
export url=http://$(dc port gateway 8080)
get() { curl -fsS --max-time 20 "$url$1"; }
assert_equal() {
    if [[ $1 != "$2" ]]; then
        echo "预期 $2，实际 $1" >&2
        exit 1
    fi
}
running() { dc ps --services --status running | sort | paste -sd ' ' -; }
listen_mcp() {
    curl -fsS --no-buffer --max-time 30 -H 'Accept: text/event-stream' "$url/api/mcp" > stream &
    stream_pid=$!
    for attempt in {1..50}; do
        if grep -qx "data: $1" stream; then return; fi
        sleep 0.1
    done
    echo "未收到 $1 的 MCP 监听响应" >&2
    exit 1
}
check_closed() {
    wait "$stream_pid"
    assert_equal "$(<stream)" "$(printf 'data: %s\n\ndata: closed' "$1")"
}
check_api() {
    if [[ ${3:-} == without-web ]]; then
        assert_equal "$(running)" "$1 gateway mobile $2"
    else
        assert_equal "$(running)" "$1 frontend gateway mobile $2"
    fi
    assert_equal "$(get /api/id)" "$1/api/id"
    local domain scene_path=/assets/home-scenes/v1/summer/evening.webp
    for domain in aiolife.top mobile.aiolife.top; do
        assert_equal "$(curl -fsS -D scene-headers -H "Host: $domain" -H 'Authorization: Bearer fixture' \
            -H 'Cookie: fixture=true' "$url$scene_path")" "$1/api$scene_path"
        grep -qi '^Cache-Control: .*immutable' scene-headers
        if grep -qi '^Vary: .*Origin' scene-headers; then echo '首页插画不应按来源拆分缓存' >&2; exit 1; fi
    done
    assert_equal "$(get '/query-api/api/v1/test?a=1')" "$2/api/v1/test?a=1"
    assert_equal "$(dc exec -T "$2" wget -qO- http://backend:45678/api/internal/query/access/check-token)" "$1/api/internal/query/access/check-token"
    for path in graphql mcp; do
        assert_equal "$(dc exec -T "$1" wget -qO- "http://aio-life-query:45680/$path")" "$2/$path"
    done
    assert_equal "$(dc exec -T gateway curl -fsS http://127.0.0.1:45679/actuator/health)" "$1/actuator/health"
}
check_api backend-blue query-blue
assert_equal "$(get /)" frontend/
main() { curl -fsS --max-time 10 -H 'Host: aiolife.top' -A 'iPhone' "$@"; }
h5() { curl -fsS --max-time 10 -H 'Host: mobile.aiolife.top' "$@"; }
assert_equal "$(main "$url/")" frontend/
assert_equal "$(h5 "$url/assets/sample.js")" mobile/assets/sample.js
./run.sh mobile-redirect on
for device in iPhone iPad 'Linux Android' 'HarmonyOS' 'Windows Phone'; do
    assert_equal "$(main -A "$device" -D headers -o /dev/null -w '%{http_code} %{redirect_url}' "$url/?a=1&b=x%20y")" \
        '302 https://mobile.aiolife.top/?a=1&b=x%20y'
    grep -iq '^Vary: User-Agent' headers
    grep -iq '^Cache-Control: no-store' headers
done
assert_equal "$(main -I -o /dev/null -w '%{http_code}' "$url/index.html")" 302
assert_equal "$(main -A 'Mozilla/5.0 (X11; Linux x86_64)' "$url/")" frontend/
assert_equal "$(main "$url/?desktop=1")" 'frontend/?desktop=1'
assert_equal "$(main -X POST "$url/")" frontend/
assert_equal "$(main "$url/assets/script.js")" frontend/assets/script.js
assert_equal "$(main "$url/api/id")" backend-blue/api/id
assert_equal "$(main "$url/query-api/api/v1/id")" query-blue/api/v1/id
assert_equal "$(h5 -A iPhone "$url/")" '<meta name="application-name" content="AIO Life Mobile">'
assert_equal "$(h5 "$url/api/id")" backend-blue/api/id
assert_equal "$(h5 "$url/query-api/api/v1/id?a=2")" 'query-blue/api/v1/id?a=2'
for path in /api/internal/query/access/check-token /query-api/graphql; do
    assert_equal "$(curl -sS -H 'Host: mobile.aiolife.top' -o /dev/null -w '%{http_code}' "$url$path")" 404
done
assert_equal "$(curl -fsS -H 'Host: unrelated.test' -A Android "$url/")" frontend/
./run.sh mobile-redirect off
assert_equal "$(main "$url/")" frontend/
./run.sh mobile-redirect on
# 含表单边界的 10 MiB 文件应抵达后端，超过 11 MiB 的请求由网关直接拒绝。
dd if=/dev/zero of=upload.bin bs=1048576 count=10 2>/dev/null
assert_equal "$(curl -fsS --max-time 20 -F file=@upload.bin "$url/api/file/upload")" backend-blue/api/file/upload
dd if=/dev/zero of=upload.bin bs=1048576 count=11 2>/dev/null
assert_equal "$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' -F file=@upload.bin "$url/api/file/upload")" 413
for path in /api/internal/query/access/check-token /query-api/graphql; do
    assert_equal "$(curl -s -o /dev/null -w '%{http_code}' "$url$path")" 404
done
assert_equal "$(dc exec -T gateway curl -s -o /dev/null -w '%{http_code}' http://aio-life-query:45680/actuator/health)" 404
assert_equal "$(dc exec -T gateway curl -s -o /dev/null -w '%{http_code}' -X POST http://127.0.0.1:45679/actuator/mcpdrain)" 404
instances() { dc ps -q | sort; }
old_ids=$(instances)
NO_PULL=1 ./run.sh > summary
grep -q 'backend-blue query-blue' summary
grep -q '运行容器  5' summary
grep -q '用法' summary
./run.sh logs query | grep 'fixture online query-blue'
printf 'invalid_directive_for_fixture;\n' > nginx/bad.conf
if ./run.sh reload nginx; then exit 1; fi
rm nginx/bad.conf
./run.sh reload nginx
./run.sh update
./run.sh update query
assert_equal "$(instances)" "$old_ids"
dc stop frontend
check_api backend-blue query-blue without-web
dc start --wait frontend
# 只改变测试镜像元数据，避免依赖额外构建工具。
docker commit -c 'LABEL version=green' "$(dc ps -q backend-blue)" "$COMPOSE_PROJECT_NAME:new" >/dev/null
candidate() {
    jq --arg image "$COMPOSE_PROJECT_NAME:new" --arg name "$1-green" --arg bad "$2" '
        .services[$name] |= (.image=$image | .environment.BAD=$bad)
    ' docker-compose.yml > temp.json
    mv temp.json docker-compose.yml
}
for name in backend query; do
    for bad in always proxy; do
        candidate "$name" "$bad"
        if ./run.sh update "$name" >failure.log 2>&1; then exit 1; fi
        cat failure.log
        if [[ $bad == always ]]; then grep -q '预检失败' failure.log; else grep -q '已切回' failure.log; fi
        check_api backend-blue query-blue
        assert_equal "$(dc ps -q "$name-green")" ""
    done
    candidate "$name" ''
done
listen_mcp backend-blue
get /api/slow > slow &
slow=$!
./run.sh update > update.log 2>&1 &
release=$!
count=0
query_slow=''
backend_overlap=false
query_overlap=false
while kill -0 "$release" 2>/dev/null; do
    back=$(get /api/id)
    query=$(get /query-api/api/v1/id)
    case $back in backend-blue/api/id|backend-green/api/id) ;; *) exit 1 ;; esac
    case $query in query-blue/api/v1/id|query-green/api/v1/id) ;; *) exit 1 ;; esac
    if [[ $back == backend-green/api/id && -z $query_slow ]]; then
        get /query-api/api/v1/slow > query-slow &
        query_slow=$!
    fi
    if (( count % 10 == 0 )); then
        case $(running) in
            'backend-blue backend-green frontend gateway mobile query-blue') backend_overlap=true ;;
            'backend-green frontend gateway mobile query-blue query-green') query_overlap=true ;;
            'backend-blue frontend gateway mobile query-blue'|'backend-green frontend gateway mobile query-blue'|'backend-green frontend gateway mobile query-green') ;;
            *) echo "发布期间运行的服务组合异常" >&2; exit 1 ;;
        esac
    fi
    count=$((count + 1))
    sleep 0.05
done
cat update.log
wait "$release"
check_closed backend-blue
grep -q 'backend-blue.*已结束 1 个 MCP SSE 监听' update.log
wait "$slow"
wait "$query_slow"
assert_equal "$backend_overlap $query_overlap" 'true true'
assert_equal "$(<slow)" backend-blue-done
assert_equal "$(<query-slow)" query-blue-done
check_api backend-green query-green
assert_equal "$(main -o /dev/null -w '%{http_code}' "$url/")" 302
assert_equal "$(h5 "$url/api/id")" backend-green/api/id
assert_equal "$(h5 "$url/query-api/api/v1/id")" query-green/api/v1/id
assert_equal "$(dc ps -q backend-blue query-blue)" ""
./run.sh status > summary
grep -q 'backend-green query-green' summary
assert_equal "$(grep -c '可回滚到' summary)" '2'
./run.sh logs backend | grep 'fixture online backend-green'
if ./run.sh init; then exit 1; fi
dc restart gateway
dc up --no-recreate -d --wait gateway
export url=http://$(dc port gateway 8080)
check_api backend-green query-green
./run.sh rollback query
check_api backend-green query-blue
listen_mcp backend-green
./run.sh rollback backend
check_closed backend-green
check_api backend-blue query-blue
# 绿槽已配置为不同镜像，重启仍须固定当前蓝槽镜像并加载新配置，不覆盖回滚记录。
for name in backend query; do
    cp ".env.gateway/$name.previous" "$name.previous"
    docker inspect -f '{{.Image}}' "$(dc ps -q "$name-blue")" > "$name.image"
    [[ $(<"$name.image") != "$(cat "$name.previous")" ]]
done
web=$(dc ps -q frontend)
mobile=$(dc ps -q mobile)
gw=$(dc ps -q gateway)
echo 'CONFIG_MARKER=updated' >> .env
NO_PULL=1 ./run.sh restart
check_api backend-green query-green
assert_equal "$(dc ps -q gateway)" "$gw"
[[ $(dc ps -q frontend) != "$web" ]]
[[ $(dc ps -q mobile) != "$mobile" ]]
for name in backend query; do
    cmp ".env.gateway/$name.previous" "$name.previous"
    assert_equal "$(docker inspect -f '{{.Image}}' "$(dc ps -q "$name-green")")" "$(<"$name.image")"
done
for name in backend-green query-green frontend mobile; do
    assert_equal "$(dc exec -T "$name" printenv CONFIG_MARKER)" updated
done
echo "网关验证通过，切换期间后端、Query 各 $count 次连续请求成功，两个旧请求完成，更新和回退都已结束旧 MCP 监听，原镜像重启成功。"
