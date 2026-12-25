import fcntl
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import textwrap
import unittest


SCRIPTS = Path(__file__).resolve().parent
SERVICES = ['aio-life-query']
IMAGE_VARIABLES = ['AIO_QUERY_GATEWAY_IMAGE']
OLD_IMAGES = ['registry.test:5000/query:sha-old']
LATEST_IMAGES = ['registry.test:5000/query:latest']
OLD_IDS = ['sha256:' + 'a' * 64]
NEW_IDS = ['sha256:' + 'd' * 64]


class QueryStackUpdateTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.scripts = self.root / 'scripts'
        self.scripts.mkdir()
        for path in ('update-query.sh', 'update-query-stack.py'):
            shutil.copy2(SCRIPTS / path, self.scripts / path)

        origin = self.root / 'origin'
        origin.mkdir()
        self.git(origin, 'init', '-q', '-b', 'main')
        (origin / 'scripts').mkdir()
        (origin / 'scripts' / 'release').write_text('old')
        self.commit(origin)
        self.old_revision = self.git(origin, 'rev-parse', 'HEAD')
        self.source = self.root / 'aio-life-query'
        self.git(self.root, 'clone', '-q', str(origin), str(self.source))
        (origin / 'scripts' / 'release').write_text('new')
        self.commit(origin)
        self.new_revision = self.git(origin, 'rev-parse', 'HEAD')

        self.env = {**os.environ, 'PATH': f"{self.root}{os.pathsep}{os.environ['PATH']}",
                    'QUERY_TEST_IMAGE': OLD_IMAGES[0],
                    'QUERY_TEST_LOG': str(self.root / 'docker.log'),
                    'QUERY_TEST_SOURCE': str(self.source),
                    'QUERY_TEST_RUNNING': json.dumps(dict.fromkeys(SERVICES, 'true')),
                    'QUERY_TEST_REVISIONS': json.dumps(dict.fromkeys(LATEST_IMAGES, self.new_revision))}

        docker = self.root / 'docker'
        docker.write_text(textwrap.dedent(f'''\
            #!/usr/bin/env python3
            import json
            import os
            from pathlib import Path
            import sys

            args = sys.argv[1:]
            images = [os.getenv(name) for name in {IMAGE_VARIABLES!r}]
            with open(os.environ['QUERY_TEST_LOG'], 'a') as log:
                log.write(json.dumps([args, images]) + '\\n')
            if args[:2] == ['image', 'inspect']:
                revisions = json.loads(os.environ['QUERY_TEST_REVISIONS'])
                image_ids = dict(zip({LATEST_IMAGES!r}, {NEW_IDS!r})) | dict(zip({OLD_IMAGES!r}, {OLD_IDS!r}))
                print(json.dumps([{{'Id': image_ids[args[2]], 'Config': {{'Labels': {{
                    'org.opencontainers.image.revision': revisions[args[2]]
                }}}}}}]))
            elif args[0] == 'inspect':
                running = json.loads(os.environ['QUERY_TEST_RUNNING'])
                print(dict(zip({SERVICES!r}, {OLD_IDS!r}))[args[1]], running[args[1]])
            elif args[3] == 'config':
                assert args[4:] == ['--images', 'aio-life-query']
                print(os.environ['QUERY_TEST_IMAGE'])
            elif args[3:6] == ['ps', '--all', '--quiet']:
                if args[6] in json.loads(os.environ['QUERY_TEST_RUNNING']):
                    print(args[6])
            elif args[3] == 'up':
                if images == {NEW_IDS!r} and os.getenv('QUERY_TEST_UP_FAIL'):
                    sys.exit(1)
                if images == {NEW_IDS!r} and os.getenv('QUERY_TEST_SWITCH_CONFLICT'):
                    (Path(os.environ['QUERY_TEST_SOURCE']) / 'scripts' / 'release').write_text('operator edit')
            elif args[3] == 'exec' and images == {NEW_IDS!r} and os.getenv('QUERY_TEST_HEALTH_FAIL'):
                sys.exit(1)
        '''))
        docker.chmod(0o755)

    def git(self, checkout, *args):
        return subprocess.run(['git', '-C', str(checkout), *args], check=True,
                              capture_output=True, text=True).stdout.strip()

    def commit(self, checkout):
        self.git(checkout, 'add', '.')
        self.git(checkout, '-c', 'user.name=Fixture', '-c', 'user.email=test@example.test',
                 '-c', 'commit.gpgsign=false', 'commit', '-qm', 'fixture')

    def commands(self):
        return [json.loads(line) for line in Path(self.env['QUERY_TEST_LOG']).read_text().splitlines()]

    def latest(self):
        return subprocess.run(['sh', str(self.scripts / 'update-query.sh')], cwd=self.root.parent,
                              env=self.env, capture_output=True, text=True)

    def test_latest_overrides_pinned_tags_and_fetches_matching_source(self):
        result = self.latest()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.git(self.source, 'rev-parse', 'HEAD'), self.new_revision)
        self.assertEqual(self.git(self.source, 'rev-parse', 'main'), self.old_revision)
        compose_updates = [(args[3:], images) for args, images in self.commands()
                           if args[0] == 'compose' and args[3] in ('pull', 'up')]
        self.assertEqual([args[0] for args, _ in compose_updates], ['pull', 'up'])
        self.assertEqual(compose_updates[0][0], ['pull', '--policy', 'always', *SERVICES])
        self.assertEqual([images for _, images in compose_updates], [LATEST_IMAGES, NEW_IDS])
        self.assertTrue(all(args[-1:] == SERVICES for args, _ in compose_updates))

    def test_missing_revision_stops_before_rebuild(self):
        self.env['QUERY_TEST_REVISIONS'] = json.dumps({LATEST_IMAGES[0]: ''})
        result = self.latest()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('missing a valid Git revision', result.stderr)
        self.assertEqual(self.git(self.source, 'rev-parse', 'HEAD'), self.old_revision)
        self.assertFalse(any(args[0] == 'compose' and args[3] == 'up' for args, _ in self.commands()))

    def test_dirty_query_checkout_is_preserved(self):
        source_file = self.source / 'scripts' / 'release'
        source_file.write_text('local changes')
        result = self.latest()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('uncommitted changes', result.stderr)
        self.assertEqual(source_file.read_text(), 'local changes')
        self.assertFalse(Path(self.env['QUERY_TEST_LOG']).exists())

    def test_concurrent_updates_are_rejected_before_docker_runs(self):
        backups = self.root / 'backups'
        backups.mkdir()
        with (backups / '.query-update.lock').open('a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            result = self.latest()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Another Query stack update is already running', result.stderr)
        self.assertFalse(Path(self.env['QUERY_TEST_LOG']).exists())

    def test_explicit_image_versions_and_no_pull_remain_available(self):
        self.env['QUERY_TEST_REVISIONS'] = json.dumps(dict.fromkeys(OLD_IMAGES, self.old_revision))
        result = subprocess.run(['python3', str(self.scripts / 'update-query-stack.py'), '--no-pull'],
                                env=self.env, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.git(self.source, 'rev-parse', 'HEAD'), self.old_revision)
        commands = self.commands()
        self.assertEqual([args[2] for args, _ in commands if args[:2] == ['image', 'inspect']], OLD_IMAGES)
        self.assertFalse(any(args[0] == 'compose' and args[3] == 'pull' for args, _ in commands))

    def test_explicit_revision_mismatch_stops_before_rebuild(self):
        self.env['QUERY_TEST_REVISIONS'] = json.dumps({OLD_IMAGES[0]: self.new_revision})
        result = subprocess.run(['python3', str(self.scripts / 'update-query-stack.py'), '--no-pull'],
                                env=self.env, capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('differs from', result.stderr)
        self.assertFalse(any(args[0] == 'compose' and args[3] == 'up' for args, _ in self.commands()))

    def assert_restored(self, result):
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('previous deployment restored', result.stderr)
        self.assertEqual(self.git(self.source, 'symbolic-ref', '--short', 'HEAD'), 'main')
        self.assertEqual(self.git(self.source, 'rev-parse', 'HEAD'), self.old_revision)
        self.assertEqual([images for args, images in self.commands()
                          if args[0] == 'compose' and args[3] == 'up'], [NEW_IDS, OLD_IDS])

    def test_failed_start_restores_running_image(self):
        self.env['QUERY_TEST_UP_FAIL'] = '1'
        self.assert_restored(self.latest())

    def test_failed_source_switch_restores_deployment_and_retains_operator_edit(self):
        self.env['QUERY_TEST_SWITCH_CONFLICT'] = '1'
        self.assert_restored(self.latest())
        self.assertEqual((self.source / 'scripts' / 'release').read_text(), 'operator edit')

    def test_unhealthy_release_restores_running_image(self):
        self.env['QUERY_TEST_HEALTH_FAIL'] = '1'
        script = str(self.scripts / 'update-query-stack.py')
        result = subprocess.run([sys.executable, '-c',
                                 'import runpy, sys, time; time.sleep = lambda _: None; '
                                 'runpy.run_path(sys.argv.pop(1), run_name="__main__")', script, '--latest'],
                                env=self.env, capture_output=True, text=True)
        self.assertIn('readiness failed', result.stderr)
        self.assert_restored(result)

    def test_failed_first_deployment_removes_new_container(self):
        self.env['QUERY_TEST_UP_FAIL'] = '1'
        self.env['QUERY_TEST_RUNNING'] = '{}'
        result = self.latest()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('previous deployment restored', result.stderr)
        self.assertIn(['rm', '--stop', '--force', *SERVICES],
                      [args[3:] for args, _ in self.commands() if args[0] == 'compose'])


if __name__ == '__main__':
    unittest.main()
