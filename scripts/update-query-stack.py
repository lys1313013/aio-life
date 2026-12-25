#!/usr/bin/env python3
"""Deploy the single Query image by immutable ID and roll back on failure."""
import argparse
import fcntl
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'aio-life-query'
COMPOSE = ['docker', 'compose', '-f', str(ROOT / 'docker-compose-query.yml')]
SERVICE = 'aio-life-query'
GIT = ['git', '-C', str(SOURCE)]


def run(args, **kwargs):
    return subprocess.run(args, cwd=ROOT, check=True, **kwargs)


def output(args):
    return run(args, capture_output=True, text=True).stdout.strip()


def latest_image(image):
    reference = image.split('@', 1)[0]
    repository, separator, name = reference.rpartition('/')
    return repository + separator + name.split(':', 1)[0] + ':latest'


def previous_service():
    containers = output(COMPOSE + ['ps', '--all', '--quiet', SERVICE]).split()
    if len(containers) > 1:
        raise SystemExit('Expected at most one Query container for rollback')
    if not containers:
        return None
    image, running = output(['docker', 'inspect', containers[0], '--format', '{{.Image}} {{.State.Running}}']).split()
    return image, running == 'true'


def recreate(image):
    env = dict(os.environ, AIO_QUERY_GATEWAY_IMAGE=image)
    run(COMPOSE + ['up', '-d', '--no-deps', '--no-build', '--pull', 'never', '--force-recreate', SERVICE], env=env)
    return env


def wait_for_health(environment):
    check = ['exec', '-T', SERVICE, 'wget', '-q', '-T', '3', '-t', '1', '-O', '/dev/null',
             'http://127.0.0.1:45681/actuator/health']
    for _ in range(60):
        if subprocess.run(COMPOSE + check, cwd=ROOT, env=environment, stdout=subprocess.DEVNULL,
                          stderr=subprocess.DEVNULL).returncode == 0:
            return
        time.sleep(1)
    raise RuntimeError('Query readiness failed; inspect Compose logs')


def restore(previous):
    if previous is None:
        run(COMPOSE + ['rm', '--stop', '--force', SERVICE])
        return
    image, running = previous
    environment = recreate(image)
    if running:
        wait_for_health(environment)
    else:
        run(COMPOSE + ['stop', SERVICE], env=environment)


def interrupted(_signal, _frame):
    raise KeyboardInterrupt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--latest', action='store_true', help='Use the latest image tag and align the Query checkout')
    parser.add_argument('--no-pull', action='store_true', help='Use an image already pulled from the registry')
    args = parser.parse_args()
    signal.signal(signal.SIGTERM, interrupted)
    backups = ROOT / 'backups'
    backups.mkdir(mode=0o700, exist_ok=True)
    with (backups / '.query-update.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit('Another Query stack update is already running')
        update(args)


def update(args):
    if Path(output(GIT + ['rev-parse', '--show-toplevel'])).resolve() != SOURCE.resolve():
        raise SystemExit(f'{SOURCE} must be an independent Query Git checkout')
    current_revision = output(GIT + ['rev-parse', 'HEAD'])
    if output(GIT + ['status', '--porcelain']):
        raise SystemExit(f'{SOURCE} has uncommitted changes. Save them before updating Query.')

    # 只读取镜像引用，不输出包含数据库连接信息的完整配置。
    image = output(COMPOSE + ['config', '--images', SERVICE])
    if args.latest:
        image = latest_image(image)
    previous = previous_service()
    if not args.no_pull:
        options = ['--policy', 'always'] if args.latest else []
        run(COMPOSE + ['pull', *options, SERVICE], env=dict(os.environ, AIO_QUERY_GATEWAY_IMAGE=image))
    details = json.loads(output(['docker', 'image', 'inspect', image]))[0]
    revision = (details['Config'].get('Labels') or {}).get('org.opencontainers.image.revision', '')
    if not isinstance(revision, str) or not re.fullmatch(r'[0-9a-f]{40}', revision):
        raise SystemExit('Query image is missing a valid Git revision label')
    if revision != current_revision:
        if not args.latest:
            raise SystemExit(f'Query image revision {revision} differs from aio-life-query checkout {current_revision}')
        object_ref = f'{revision}^{{commit}}'
        if subprocess.run(GIT + ['cat-file', '-e', object_ref], cwd=ROOT, stderr=subprocess.DEVNULL).returncode != 0:
            run(GIT + ['fetch', '--no-tags', 'origin', 'main'])
            run(GIT + ['cat-file', '-e', object_ref])
    print(f'Query release: {revision}', flush=True)
    previous_branch = None
    try:
        environment = recreate(details['Id'])
        wait_for_health(environment)
        run(COMPOSE + ['ps', SERVICE], env=environment)
        if revision != current_revision:
            previous_branch = output(GIT + ['branch', '--show-current'])
            run(GIT + ['switch', '--detach', revision])
    except (Exception, KeyboardInterrupt) as error:
        try:
            try:
                if previous_branch is not None:
                    checkout = [previous_branch] if previous_branch else ['--detach', current_revision]
                    run(GIT + ['switch', *checkout])
            finally:
                restore(previous)
        except (Exception, KeyboardInterrupt) as rollback_error:
            raise SystemExit(f'Query update failed ({error}); rollback incomplete ({rollback_error}).') from rollback_error
        raise SystemExit(f'Query update failed ({error}); previous deployment restored.') from error
    print('Query is healthy; verify authorization with an authenticated request.')


if __name__ == '__main__':
    main()
