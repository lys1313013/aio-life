#!/usr/bin/env bash

set -euo pipefail

workspace_root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repositories=(aio-life-server aio-life-front aio-life-mobile)
service_pids=()
query_dir="${workspace_root}/aio-life-query"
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
}

trap stop_services EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

# 仅后端和 Query 共享本次启动使用的服务密钥。
query_service_key=""
if [[ -x "${query_dir}/start.sh" ]]; then
  query_service_key="${AIO_QUERY_SERVICE_KEY:-${AIO_LIFE_QUERY_ACCESS_SERVICE_KEY:-$(openssl rand -hex 32)}}"
  if [[ "${#query_service_key}" -lt 32 ]]; then
    printf 'Query 服务密钥至少需要 32 个字符，跳过 Query。\n' >&2
    query_service_key=""
  fi
else
  printf '缺少可执行的 aio-life-query/start.sh，跳过 Query。请运行 ./scripts/setup-repositories.sh 或更新 Query 仓库。\n' >&2
fi

# 为各启动命令分配独立的进程组，一并停止 Maven、Vite 和 Docker CLI 的子进程。
set -m
for repository in "${repositories[@]}"; do
  printf '正在启动 %s...\n' "${repository}"
  (
    cd "${workspace_root}/${repository}"
    if [[ "${repository}" == aio-life-server && -n "${query_service_key}" ]]; then
      export AIO_LIFE_QUERY_ACCESS_ENABLED=true
      export AIO_LIFE_QUERY_ACCESS_SERVICE_KEY="${query_service_key}"
      export AIO_LIFE_GOAL_QUERY_URL=http://127.0.0.1:45680/graphql
    fi
    exec ./start.sh
  ) &
  service_pids+=("$!")
done
if [[ -n "${query_service_key}" ]]; then
  printf '正在启动 aio-life-query...\n'
  (
    cd "${query_dir}"
    export AIO_QUERY_SERVICE_KEY="${query_service_key}"
    exec ./start.sh
  ) &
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
    query_pid=""
  fi
  sleep 1
done
