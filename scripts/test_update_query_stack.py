import fcntl
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import textwrap
import unittest


SCRIPTS = Path(__file__).resolve().parent
SERVICES = ['aio-life-query', 'hasura', 'postgresql-connector']
IMAGE_VARIABLES = ['AIO_QUERY_GATEWAY_IMAGE', 'AIO_QUERY_ENGINE_IMAGE', 'AIO_QUERY_CONNECTOR_IMAGE']
OLD_IMAGES = ['registry.test:5000/query:sha-old', 'registry.test:5000/engine@sha256:abc', 'connector:sha-old']
LATEST_IMAGES = ['registry.test:5000/query:latest', 'registry.test:5000/engine:hasura-latest', 'connector:connector-latest']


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
        generator = origin / 'scripts' / 'build_metadata.py'
        generator.write_text(textwrap.dedent('''\
            import os
            from pathlib import Path
            import sys

            assert os.environ['AIO_QUERY_WEBHOOK_KEY'] == 'fixture-webhook'
            assert os.environ['AIO_QUERY_CONNECTOR_KEY'] == 'fixture-connector'
            destination = Path(sys.argv[2])
            destination.mkdir(parents=True, exist_ok=True)
            (destination / 'open_dd.json').write_text(Path(__file__).with_name('release').read_text())
        '''))
        (origin / 'scripts' / 'release').write_text('old')
        self.commit(origin)
        self.old_revision = self.git(origin, 'rev-parse', 'HEAD')
        self.source = self.root / 'aio-life-query'
        self.git(self.root, 'clone', '-q', str(origin), str(self.source))
        (origin / 'scripts' / 'release').write_text('new')
        self.commit(origin)
        self.new_revision = self.git(origin, 'rev-parse', 'HEAD')

        self.output = self.root / 'metadata'
        self.output.mkdir()
        (self.output / 'open_dd.json').write_text('existing')
        services = {name: {'image': image} for name, image in zip(SERVICES, OLD_IMAGES)}
        services['aio-life-query']['environment'] = {'AIO_QUERY_WEBHOOK_KEY': 'fixture-webhook'}
        services['postgresql-connector']['environment'] = {'HASURA_SERVICE_TOKEN_SECRET': 'fixture-connector'}
        services['hasura']['volumes'] = [{'source': str(self.output), 'target': '/metadata'}]
        services['hasura']['group_add'] = [str(self.output.stat().st_gid)]
        self.env = {**os.environ, 'PATH': f"{self.root}{os.pathsep}{os.environ['PATH']}",
                    'QUERY_TEST_CONFIG': json.dumps({'services': services}),
                    'QUERY_TEST_LOG': str(self.root / 'docker.log'),
                    'QUERY_TEST_REVISIONS': json.dumps(dict.fromkeys(LATEST_IMAGES, self.new_revision))}

        docker = self.root / 'docker'
        docker.write_text(textwrap.dedent(f'''\
            #!/usr/bin/env python3
            import json
            import os
            import sys

            args = sys.argv[1:]
            with open(os.environ['QUERY_TEST_LOG'], 'a') as log:
                log.write(json.dumps([args, [os.getenv(name) for name in {IMAGE_VARIABLES!r}]]) + '\\n')
            if args[:2] == ['image', 'inspect']:
                revisions = json.loads(os.environ['QUERY_TEST_REVISIONS'])
                print(json.dumps({{'org.opencontainers.image.revision': revisions[args[2]]}}))
            elif args[3] == 'config':
                print(os.environ['QUERY_TEST_CONFIG'])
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
        self.assertEqual((self.output / 'open_dd.json').read_text(), 'new')
        backups = list((self.root / 'backups').glob('query-stack-*/metadata/open_dd.json'))
        self.assertEqual([path.read_text() for path in backups], ['existing'])
        compose_updates = [(args[3:], images) for args, images in self.commands()
                           if args[0] == 'compose' and args[3] in ('pull', 'up')]
        self.assertEqual([args[0] for args, _ in compose_updates], ['pull', 'up'])
        self.assertEqual(compose_updates[0][0], ['pull', '--policy', 'always', *SERVICES])
        self.assertTrue(all(args[-3:] == SERVICES and images == LATEST_IMAGES for args, images in compose_updates))
        self.assertNotIn('fixture-webhook', result.stdout + result.stderr)

    def test_mixed_releases_stop_before_switching_source_or_rebuilding(self):
        revisions = dict.fromkeys(LATEST_IMAGES, self.new_revision)
        revisions[LATEST_IMAGES[2]] = self.old_revision
        self.env['QUERY_TEST_REVISIONS'] = json.dumps(revisions)
        result = self.latest()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Query image revisions differ', result.stderr)
        self.assertEqual(self.git(self.source, 'rev-parse', 'HEAD'), self.old_revision)
        self.assertEqual((self.output / 'open_dd.json').read_text(), 'existing')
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
        self.assertEqual((self.output / 'open_dd.json').read_text(), 'old')
        commands = self.commands()
        self.assertEqual([args[2] for args, _ in commands if args[:2] == ['image', 'inspect']], OLD_IMAGES)
        self.assertFalse(any(args[0] == 'compose' and args[3] == 'pull' for args, _ in commands))


if __name__ == '__main__':
    unittest.main()
