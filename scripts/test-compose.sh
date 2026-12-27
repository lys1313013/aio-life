#!/usr/bin/env bash
# 只解析真实 Compose，不接触已有 .env、镜像、网络和审计卷。
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp docker-compose.yml "$work/"
cd "$work"
touch .env
config() {
    env -i PATH="$PATH" HOME="$HOME" AIO_LIFE_REDIS_HOST=redis AIO_LIFE_REDIS_PORT=6380 \
        AIO_QUERY_DATABASE_URL=postgresql://fixture "$@" \
        docker compose --profile '*' config --format json
}
repo=crpi-yvha9coypdedaafa.cn-beijing.personal.cr.aliyuncs.com/lys1313013/aio-life-query
for tag in '' sha-0123456789012345678901234567890123456789; do
    config AIO_LIFE_QUERY_ACCESS_SERVICE_KEY=fixture AIO_QUERY_IMAGE_TAG="$tag" |
        jq -e --arg image "$repo:${tag:-latest}" --arg mobile "${repo%-query}-mobile:latest" '
            .services as $s | $s["query-blue"] as $q | $s["query-green"] as $g |
            ($s | keys) == ["backend-blue","backend-green","frontend","gateway","mobile","query-blue","query-green"] and
            $s.mobile.image == $mobile and $s.mobile.networks == $s.frontend.networks and
            $s.mobile.depends_on == $s.frontend.depends_on and $s.mobile.environment == null and
            $s["backend-blue"].image == $s["backend-green"].image and
            ([$s["backend-blue"],$s["backend-green"]] | all(.environment.MANAGEMENT_ENDPOINT_MCPDRAIN_ACCESS == "unrestricted")) and
            ([$q,$g,$s.gateway,$s.frontend] | all(.environment.MANAGEMENT_ENDPOINT_MCPDRAIN_ACCESS == null)) and
            $s["backend-blue"].environment.MANAGEMENT_HEALTH_NEO4J_ENABLED == "false" and
            $s["backend-blue"].environment.AIO_LIFE_QUERY_ACCESS_SERVICE_KEY == "fixture" and
            $s["backend-green"].environment.AIO_LIFE_GOAL_QUERY_URL == "http://aio-life-query:45680/graphql" and
            $s["backend-green"].environment.AIO_LIFE_QUERY_ACCESS_ENABLED == "true" and
            ([$s["backend-blue"],$s["backend-green"],$q,$g,$s.frontend,$s.mobile] | all(.ports == null)) and
            $s.gateway.networks["aio-life"].aliases == ["backend","aio-life-query"] and
            ($s.gateway.ports | map(.target) | sort) == [8080,45678,45679,45680] and
            ($s.gateway.ports | all(.host_ip == "127.0.0.1")) and
            $q.image == $image and $q.platform == "linux/amd64" and
            $q.environment.AIO_QUERY_REDIS_HOST == "redis" and $q.environment.AIO_QUERY_REDIS_PORT == "6380" and
            $q.environment.AIO_QUERY_ACCESS_URL == "http://backend:45678/api/internal/query/access/check-token" and
            $q.environment.AIO_QUERY_SERVICE_KEY == "fixture" and
            $q.environment.AIO_QUERY_AUDIT_DIRECTORY == "/app/audit/blue" and
            $g.environment.AIO_QUERY_AUDIT_DIRECTORY == "/app/audit/green" and
            ($q | del(.environment.AIO_QUERY_AUDIT_DIRECTORY,.profiles)) == ($g | del(.environment.AIO_QUERY_AUDIT_DIRECTORY,.profiles)) and
            $q.networks["database-outbound"].gw_priority == 1 and
            $q.volumes[0].source == "audit" and $q.volumes[0].target == "/app/audit" and
            .volumes.audit.external and .volumes.audit.name == "aio-life-query_audit" and
            .networks["database-outbound"].external and .networks["database-outbound"].name == "aio-life-query_database-outbound"
        ' >/dev/null
done
config AIO_QUERY_SERVICE_KEY=fixture AIO_QUERY_REDIS_HOST=custom AIO_LIFE_NEO4J_ENABLED=true | jq -e '
    .services["backend-green"].environment.AIO_LIFE_QUERY_ACCESS_SERVICE_KEY == "fixture" and
    .services["backend-green"].environment.MANAGEMENT_HEALTH_NEO4J_ENABLED == "true" and
    .services["query-green"].environment.AIO_QUERY_REDIS_HOST == "custom"
' >/dev/null
if config >/dev/null 2>&1; then echo '缺少服务密钥时应拒绝启动' >&2; exit 1; fi
if config AIO_QUERY_SERVICE_KEY=fixture AIO_QUERY_DATABASE_URL= >/dev/null 2>&1; then
    echo '缺少只读数据库地址时应拒绝启动' >&2
    exit 1
fi
echo '统一 Compose 配置验证通过。'
