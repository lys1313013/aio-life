#!/usr/bin/env python3
"""Update all Query components from CI images and regenerate matching metadata."""
import argparse
from datetime import datetime, timezone
import fcntl
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'aio-life-query'
COMPOSE = ['docker', 'compose', '-f', str(ROOT / 'docker-compose-query.yml')]
LATEST_IMAGES = {
    'aio-life-query': ('AIO_QUERY_GATEWAY_IMAGE', 'latest'),
    'hasura': ('AIO_QUERY_ENGINE_IMAGE', 'hasura-latest'),
    'postgresql-connector': ('AIO_QUERY_CONNECTOR_IMAGE', 'connector-latest'),
}
SERVICES = list(LATEST_IMAGES)
GIT = ['git', '-C', str(SOURCE)]


def run(args, **kwargs):
    return subprocess.run(args, cwd=ROOT, check=True, **kwargs)


def replace_image_tag(image, tag):
    reference = image.split('@', 1)[0]
    repository, separator, name = reference.rpartition('/')
    return repository + separator + name.split(':', 1)[0] + ':' + tag


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--latest', action='store_true', help='Use the three latest image tags and align the Query checkout')
    parser.add_argument('--no-pull', action='store_true', help='Use images already pulled from the registry')
    args = parser.parse_args()
    backups = ROOT / 'backups'
    backups.mkdir(mode=0o700, exist_ok=True)
    with (backups / '.query-update.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit('Another Query stack update is already running')
        update(args, backups)


def update(args, backups):
    checkout = run(GIT + ['rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip()
    if Path(checkout).resolve() != SOURCE.resolve():
        raise SystemExit(f'{SOURCE} must be an independent Query Git checkout')
    current_revision = run(GIT + ['rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
    if args.latest:
        status = run(GIT + ['status', '--porcelain'], capture_output=True, text=True).stdout
        if status:
            raise SystemExit(f'{SOURCE} has uncommitted changes. Save them before updating Query.')
    else:
        run(GIT + ['diff', '--quiet', 'HEAD'])

    # Compose config contains credentials and is used only within this process.
    config = json.loads(run(COMPOSE + ['config', '--format', 'json'], capture_output=True, text=True).stdout)
    images = {name: config['services'][name]['image'] for name in SERVICES}
    compose_env = os.environ.copy()
    if args.latest:
        for name, (variable, tag) in LATEST_IMAGES.items():
            images[name] = replace_image_tag(images[name], tag)
            compose_env[variable] = images[name]

    if not args.no_pull:
        pull_options = ['--policy', 'always'] if args.latest else []
        run(COMPOSE + ['pull', *pull_options, *SERVICES], env=compose_env)
    revisions = {}
    for name, image in images.items():
        labels = json.loads(run(['docker', 'image', 'inspect', image, '--format', '{{json .Config.Labels}}'],
                                capture_output=True, text=True).stdout) or {}
        revision = labels.get('org.opencontainers.image.revision', '')
        if not isinstance(revision, str) or not re.fullmatch(r'[0-9a-f]{40}', revision):
            raise SystemExit(f'{name}: image is missing a valid Git revision label')
        revisions[name] = revision

    if len(set(revisions.values())) != 1:
        versions = ', '.join(f'{name}={revision}' for name, revision in revisions.items())
        raise SystemExit(f'Query image revisions differ ({versions}). Use images from the same release.')
    revision = revisions['aio-life-query']
    if revision != current_revision:
        if not args.latest:
            raise SystemExit(f'Query image revision {revision} differs from aio-life-query checkout {current_revision}')
        object_ref = f'{revision}^{{commit}}'
        if subprocess.run(GIT + ['cat-file', '-e', object_ref], cwd=ROOT, stderr=subprocess.DEVNULL).returncode != 0:
            run(GIT + ['fetch', '--no-tags', 'origin', 'main'])
            run(GIT + ['cat-file', '-e', object_ref])
        run(GIT + ['switch', '--detach', revision])
    print(f'Query release: {revision}', flush=True)

    query = config['services']['aio-life-query']['environment']
    connector = config['services']['postgresql-connector']['environment']
    mount = next(volume for volume in config['services']['hasura']['volumes'] if volume['target'] == '/metadata')
    output = Path(mount['source'])
    backup = backups / ('query-stack-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
    backup.mkdir(parents=True, mode=0o700)
    if output.exists():
        shutil.copytree(output, backup / 'metadata')
    print('Metadata backup: ' + str(backup), flush=True)
    environment = dict(os.environ, AIO_QUERY_WEBHOOK_KEY=query['AIO_QUERY_WEBHOOK_KEY'],
                       AIO_QUERY_CONNECTOR_KEY=connector['HASURA_SERVICE_TOKEN_SECRET'],
                       AIO_QUERY_CONNECTOR_URL='http://postgresql-connector:8080',
                       AIO_QUERY_AUTH_WEBHOOK_URL='http://aio-life-query:45680/internal/hasura/auth')
    run(['python3', str(SOURCE / 'scripts/build_metadata.py'), '--output', str(output)], env=environment)
    expected_gid = int(config['services']['hasura']['group_add'][0])
    if output.stat().st_gid != expected_gid:
        raise SystemExit('Generated metadata group differs from AIO_QUERY_CONFIG_GID; adjust ownership before starting')
    run(COMPOSE + ['up', '-d', '--no-deps', '--no-build', '--pull', 'never', '--force-recreate', *SERVICES], env=compose_env)
    checks = [
        ['exec', '-T', 'aio-life-query', 'wget', '-q', '-T', '3', '-t', '1', '-O', '/dev/null', 'http://127.0.0.1:45681/actuator/health'],
        ['exec', '-T', 'aio-life-query', 'wget', '-q', '-T', '3', '-t', '1', '-O', '/dev/null', 'http://hasura:3000/health'],
        ['exec', '-T', 'postgresql-connector', '/bin/ndc-postgres', 'check-health'],
    ]
    for _ in range(60):
        if all(subprocess.run(COMPOSE + check, cwd=ROOT, env=compose_env, stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL).returncode == 0 for check in checks):
            run(COMPOSE + ['ps', *SERVICES], env=compose_env)
            print('Query stack is healthy; query authorization still requires an end-to-end check.')
            return
        time.sleep(1)
    raise SystemExit('Query stack readiness failed; inspect Compose logs. Metadata backup: ' + str(backup))


if __name__ == '__main__':
    main()
