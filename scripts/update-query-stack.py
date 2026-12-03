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
import signal
import subprocess
import tempfile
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
METADATA_FILES = ('open_dd.json', 'auth_config.json', 'configuration.json', 'ndc-schema.json')


def run(args, **kwargs):
    return subprocess.run(args, cwd=ROOT, check=True, **kwargs)


def replace_image_tag(image, tag):
    reference = image.split('@', 1)[0]
    repository, separator, name = reference.rpartition('/')
    return repository + separator + name.split(':', 1)[0] + ':' + tag


def existing_services():
    services = {}
    for name in SERVICES:
        containers = run(COMPOSE + ['ps', '--all', '--quiet', name], capture_output=True, text=True).stdout.split()
        if len(containers) > 1:
            raise SystemExit(f'{name}: expected at most one container for rollback')
        if containers:
            image, running = run(['docker', 'inspect', containers[0], '--format', '{{.Image}} {{.State.Running}}'],
                                 capture_output=True, text=True).stdout.split()
            services[name] = (image, running == 'true')
    return services


def compose_images(images):
    return {**os.environ, **{LATEST_IMAGES[name][0]: image for name, image in images.items()}}


def recreate(services, environment):
    run(COMPOSE + ['up', '-d', '--no-deps', '--no-build', '--pull', 'never', '--force-recreate', *services],
        env=environment)


def restore_services(previous):
    absent = [name for name in SERVICES if name not in previous]
    if absent:
        run(COMPOSE + ['rm', '--stop', '--force', *absent])
    if previous:
        environment = compose_images({name: image for name, (image, _) in previous.items()})
        recreate(previous, environment)
        stopped = [name for name, (_, running) in previous.items() if not running]
        if stopped:
            run(COMPOSE + ['stop', *stopped], env=environment)
        elif not absent:
            wait_for_health(environment)


def stage_metadata(source, revision, environment, output, expected_gid):
    run(['python3', str(source / 'scripts/build_metadata.py'), '--output', str(output)], env=environment)
    for name in METADATA_FILES:
        with (output / name).open(encoding='utf-8') as stream:
            if not isinstance(json.load(stream), dict):
                raise ValueError(f'{name}: expected a JSON object for Query release {revision}')
    for path in [output, *(output / name for name in METADATA_FILES)]:
        if path.stat().st_gid != expected_gid:
            os.chown(path, -1, expected_gid)


def interrupted(_signal, _frame):
    raise KeyboardInterrupt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--latest', action='store_true', help='Use the three latest image tags and align the Query checkout')
    parser.add_argument('--no-pull', action='store_true', help='Use images already pulled from the registry')
    args = parser.parse_args()
    signal.signal(signal.SIGTERM, interrupted)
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
    if args.latest:
        for name, (_, tag) in LATEST_IMAGES.items():
            images[name] = replace_image_tag(images[name], tag)

    previous_services = existing_services()
    if not args.no_pull:
        pull_options = ['--policy', 'always'] if args.latest else []
        run(COMPOSE + ['pull', *pull_options, *SERVICES], env=compose_images(images))
    revisions = {}
    image_ids = {}
    for name, image in images.items():
        details = json.loads(run(['docker', 'image', 'inspect', image], capture_output=True, text=True).stdout)[0]
        revision = (details['Config'].get('Labels') or {}).get('org.opencontainers.image.revision', '')
        if not isinstance(revision, str) or not re.fullmatch(r'[0-9a-f]{40}', revision):
            raise SystemExit(f'{name}: image is missing a valid Git revision label')
        revisions[name] = revision
        image_ids[name] = details['Id']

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
    print(f'Query release: {revision}', flush=True)

    query = config['services']['aio-life-query']['environment']
    connector = config['services']['postgresql-connector']['environment']
    mount = next(volume for volume in config['services']['hasura']['volumes'] if volume['target'] == '/metadata')
    output = Path(mount['source'])
    if output.is_symlink() or (output.exists() and not output.is_dir()):
        raise SystemExit('Query metadata path must be a directory')
    output.parent.mkdir(parents=True, exist_ok=True)
    expected_gid = int(config['services']['hasura']['group_add'][0])
    backup = backups / ('query-stack-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
    backup.mkdir(parents=True, mode=0o700)
    if output.exists():
        shutil.copytree(output, backup / 'metadata', symlinks=True)
    print('Metadata backup: ' + str(backup), flush=True)
    environment = dict(os.environ, AIO_QUERY_WEBHOOK_KEY=query['AIO_QUERY_WEBHOOK_KEY'],
                       AIO_QUERY_CONNECTOR_KEY=connector['HASURA_SERVICE_TOKEN_SECRET'],
                       AIO_QUERY_CONNECTOR_URL='http://postgresql-connector:8080',
                       AIO_QUERY_AUTH_WEBHOOK_URL='http://aio-life-query:45680/internal/hasura/auth')
    with tempfile.TemporaryDirectory(prefix='.query-update-', dir=output.parent) as temporary:
        staged = Path(temporary) / 'metadata'
        saved = backup / 'metadata'
        if saved.exists():
            shutil.copytree(saved, staged, symlinks=True,
                            ignore=lambda path, names: set(names).intersection(METADATA_FILES) if Path(path) == saved else ())
        if revision == current_revision:
            stage_metadata(SOURCE, revision, environment, staged, expected_gid)
        else:
            source = backup / 'source'
            run(GIT + ['worktree', 'add', '--detach', str(source), revision])
            try:
                stage_metadata(source, revision, environment, staged, expected_gid)
            finally:
                run(GIT + ['worktree', 'remove', '--force', str(source)])
        activate(output, staged, previous_services, compose_images(image_ids), revision, current_revision, backup)
    print('Query stack is healthy; query authorization still requires an end-to-end check.')


def activate(output, staged, previous_services, environment, revision, current_revision, backup):
    previous_metadata = staged.with_name('previous')
    previous_branch = None
    try:
        if output.exists():
            output.rename(previous_metadata)
        staged.rename(output)
        recreate(SERVICES, environment)
        wait_for_health(environment)
        run(COMPOSE + ['ps', *SERVICES], env=environment)
        if revision != current_revision:
            previous_branch = run(GIT + ['branch', '--show-current'], capture_output=True, text=True).stdout.strip()
            run(GIT + ['switch', '--detach', revision])
    except (Exception, KeyboardInterrupt) as error:
        try:
            published = not staged.exists()
            if published:
                output.rename(staged)
            if previous_metadata.exists():
                previous_metadata.rename(output)
            try:
                if previous_branch is not None:
                    checkout = [previous_branch] if previous_branch else ['--detach', current_revision]
                    run(GIT + ['switch', *checkout])
            finally:
                if published:
                    restore_services(previous_services)
        except (Exception, KeyboardInterrupt) as rollback_error:
            raise SystemExit(f'Query update failed ({error}); rollback incomplete ({rollback_error}). '
                             f'Metadata backup: {backup}') from rollback_error
        raise SystemExit(f'Query update failed ({error}); previous deployment restored. '
                         f'Metadata backup: {backup}') from error


def wait_for_health(environment):
    checks = [
        ['exec', '-T', 'aio-life-query', 'wget', '-q', '-T', '3', '-t', '1', '-O', '/dev/null', 'http://127.0.0.1:45681/actuator/health'],
        ['exec', '-T', 'aio-life-query', 'wget', '-q', '-T', '3', '-t', '1', '-O', '/dev/null', 'http://hasura:3000/health'],
        ['exec', '-T', 'postgresql-connector', '/bin/ndc-postgres', 'check-health'],
    ]
    for _ in range(60):
        if all(subprocess.run(COMPOSE + check, cwd=ROOT, env=environment, stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL).returncode == 0 for check in checks):
            return
        time.sleep(1)
    raise RuntimeError('Query stack readiness failed; inspect Compose logs')


if __name__ == '__main__':
    main()
