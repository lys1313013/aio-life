#!/usr/bin/env bash

set -euo pipefail

workspace_root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repositories=(aio-life-server aio-life-front aio-life-mobile)
service_pids=()
query_dir="${workspace_root}/aio-life-query"
query_metadata="${query_dir}/.cache/hasura-local"
query_prepared=false
query_enabled=false
query_pid=""

for repository in "${repositories[@]}"; do
  repository_dir="${workspace_root}/${repository}"
  if [[ ! -d "${repository_dir}" ]]; then
    printf '错误：缺少 %s，请先运行 ./scripts/setup-repositories.sh。\n' "${repository}" >&2
    exit 1
  fi
  if [[ ! -f "${repository_dir}/start.sh" || ! -x "${repository_dir}/start.sh" ]]; then
    printf '错误：%s/start.sh 缺失或不可执行。\n' "${repository}" >&2
    exit 1
  fi
done

prepare_query() {
  local redis_host workspace_checksum _
  if [[ ! -f "${query_dir}/deploy/compose.yml" || ! -f "${query_dir}/scripts/build_metadata.py" ]]; then
    printf '缺少 Query 源码或编排。请按 README.md「按需启动 Query」准备 aio-life-query。\n' >&2
    return 1
  fi
  if ! docker compose version >/dev/null 2>&1 || ! docker info >/dev/null 2>&1; then
    printf 'Query 需要 Docker Compose 和正在运行的 Docker。\n' >&2
    return 1
  fi

  # 每个工作目录使用独立的本地 Compose 项目，审计卷可跨重启保留。
  read -r workspace_checksum _ <<< "$(printf '%s' "${workspace_root}" | cksum)" || return 1
  query_compose=(docker compose --project-name "aio-life-query-local-${workspace_checksum}"
    --project-directory "${workspace_root}" --env-file /dev/null
    -f "${query_dir}/deploy/compose.yml" -f "${workspace_root}/docker-compose-query.local.yml")

  mkdir -p "${query_dir}/.cache" || return 1
  if ! mkdir -m 750 "${query_metadata}"; then
    printf '无法创建本地 Query 元数据目录 %s，请确认没有另一个启动器在使用它。\n' "${query_metadata}" >&2
    return 1
  fi
  query_prepared=true

  redis_host="${AIO_LIFE_REDIS_HOST:-127.0.0.1}"
  case "${redis_host}" in
    localhost|127.0.0.1|::1) redis_host=host.docker.internal ;;
  esac
  export AIO_QUERY_REDIS_HOST="${AIO_QUERY_REDIS_HOST:-${redis_host}}"
  export AIO_QUERY_REDIS_PORT="${AIO_QUERY_REDIS_PORT:-${AIO_LIFE_REDIS_PORT:-6379}}"
  export AIO_QUERY_REDIS_PASSWORD="${AIO_QUERY_REDIS_PASSWORD-${AIO_LIFE_REDIS_PASSWORD:-}}"

  AIO_QUERY_SERVICE_KEY="${AIO_QUERY_SERVICE_KEY:-${AIO_LIFE_QUERY_ACCESS_SERVICE_KEY:-$(openssl rand -hex 32)}}" || return 1
  AIO_QUERY_WEBHOOK_KEY="${AIO_QUERY_WEBHOOK_KEY:-$(openssl rand -hex 32)}" || return 1
  AIO_QUERY_CONNECTOR_KEY="${AIO_QUERY_CONNECTOR_KEY:-$(openssl rand -hex 32)}" || return 1
  if [[ "${#AIO_QUERY_SERVICE_KEY}" -lt 32 ]]; then
    printf 'Query 服务密钥至少需要 32 个字符。\n' >&2
    return 1
  fi
  export AIO_QUERY_SERVICE_KEY AIO_QUERY_WEBHOOK_KEY AIO_QUERY_CONNECTOR_KEY
  export AIO_QUERY_ACCESS_URL="http://host.docker.internal:${SERVER_PORT:-45678}/api/internal/query/access/check-token"
  export AIO_QUERY_HASURA_URL=http://hasura:3000/graphql
  export AIO_QUERY_CONNECTOR_URL=http://postgresql-connector:8080
  export AIO_QUERY_AUTH_WEBHOOK_URL=http://aio-life-query:45680/internal/hasura/auth
  AIO_QUERY_CONFIG_GID="$(id -g)" || return 1
  export AIO_QUERY_CONFIG_GID AIO_QUERY_METADATA_DIRECTORY="${query_metadata}"

  python3 "${query_dir}/scripts/build_metadata.py" --output "${query_metadata}" || return 1
  "${query_compose[@]}" config --quiet
}

cleanup_query() {
  if [[ -n "${query_pid}" ]]; then
    if ! "${query_compose[@]}" down; then
      printf '未能清理本地 Query 容器，请检查 Docker。\n' >&2
    fi
    query_pid=""
  fi
  if [[ "${query_prepared}" == true ]] && rm -rf -- "${query_metadata}"; then
    query_prepared=false
  fi
}

stop_services() {
  local index pid
  for index in "${!service_pids[@]}"; do
    pid="${service_pids[index]}"
    kill -TERM -- "-${pid}" 2>/dev/null || true
  done
  if [[ -n "${query_pid}" ]]; then
    kill -TERM -- "-${query_pid}" 2>/dev/null || true
  fi
  wait
  cleanup_query
}

trap stop_services EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ -z "${AIO_QUERY_DATABASE_URL:-}" ]]; then
  printf '未设置 AIO_QUERY_DATABASE_URL，跳过可选的 Query 服务。\n'
elif prepare_query; then
  query_enabled=true
else
  cleanup_query
  printf 'Query 准备失败，继续启动后端、Web 和移动端 H5。\n' >&2
fi

# 为各启动命令分配独立的进程组，一并停止 Maven、Vite 和 Docker CLI 的子进程。
set -m
for repository in "${repositories[@]}"; do
  printf '正在启动 %s...\n' "${repository}"
  (
    cd "${workspace_root}/${repository}"
    if [[ "${repository}" == aio-life-server && "${query_enabled}" == true ]]; then
      export AIO_LIFE_QUERY_ACCESS_ENABLED=true
      export AIO_LIFE_QUERY_ACCESS_SERVICE_KEY="${AIO_QUERY_SERVICE_KEY}"
      export AIO_LIFE_GOAL_QUERY_URL=http://127.0.0.1:45680/graphql
    fi
    exec ./start.sh
  ) &
  service_pids+=("$!")
done
if [[ "${query_enabled}" == true ]]; then
  printf '正在启动 Query、Hasura 和 PostgreSQL Connector...\n'
  COMPOSE_MENU=false "${query_compose[@]}" up --build --pull never --abort-on-container-exit &
  query_pid="$!"
fi
# 后续轮询留在前台进程组，让 Ctrl+C 能传给启动器。
set +m

# macOS 自带的 Bash 3.2 不支持 wait -n。
while true; do
  for index in "${!service_pids[@]}"; do
    pid="${service_pids[index]}"
    if ! kill -0 "${pid}" 2>/dev/null; then
      status=0
      wait "${pid}" || status=$?
      printf '%s 已退出（状态 %s），正在停止其余服务。\n' "${repositories[index]}" "${status}" >&2
      exit "$((status == 0 ? 1 : status))"
    fi
  done
  if [[ -n "${query_pid}" ]] && ! kill -0 "${query_pid}" 2>/dev/null; then
    status=0
    wait "${query_pid}" || status=$?
    printf 'Query 已退出（状态 %s），后端、Web 和移动端 H5 继续运行。\n' "${status}" >&2
    cleanup_query
  fi
  sleep 1
done
