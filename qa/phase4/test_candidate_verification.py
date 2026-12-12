"""Negative tests for candidate evidence; no network or personal saves."""

import unittest

from verify_candidate import (
    NAMESPACE,
    blob_sha,
    check_run,
    sha256,
    validate_manifest,
)


class CandidateTests(unittest.TestCase):
    def setUp(self):
        self.source = 'a' * 40
        self.html = (
            f'{NAMESPACE} {NAMESPACE}:home-checkpoint-v1 {NAMESPACE}:home-writer'
        ).encode()
        self.lock = b'lockfile'
        self.manifest = {
            'status': 'preview-not-stable',
            'sourceCommit': self.source,
            'sourceCiRun': '123',
            'buildRun': '124',
            'nodeVersion': 'v24.22.3',
            'npmVersion': '11.19.1',
            'artifactGitBlob': blob_sha(self.html),
            'artifactSha256': sha256(self.html),
            'packageLockSha256': sha256(self.lock),
            'persistenceNamespace': NAMESPACE,
            'browserSmoke': 'passed',
        }

    def validate(self, **changes):
        validate_manifest({**self.manifest, **changes}, self.html, self.lock, self.source)

    def test_valid(self):
        self.validate()

    def test_reject_wrong_source_hash_and_status(self):
        for change in (
            {'sourceCommit': 'b' * 40},
            {'artifactGitBlob': 'b' * 40},
            {'artifactSha256': 'b' * 64},
            {'packageLockSha256': 'b' * 64},
            {'nodeVersion': 'v22.0.0'},
            {'status': 'stable'},
            {'browserSmoke': 'failed'},
            {'buildRun': '123'},
            {'persistenceNamespace': 'idle-space-game'},
        ):
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.validate(**change)

    def test_reject_foreign_namespace_even_with_matching_hashes(self):
        html = self.html + b'idle-space-game:home-writer'
        manifest = {**self.manifest, 'artifactGitBlob': blob_sha(html), 'artifactSha256': sha256(html)}
        with self.assertRaisesRegex(ValueError, 'Foreign persistence marker'):
            validate_manifest(manifest, html, self.lock, self.source)

    def test_wrong_ci_commit_or_status(self):
        run = {
            'path': '.github/workflows/phase4.yml',
            'head_sha': self.source,
            'status': 'completed',
            'conclusion': 'success',
        }
        check_run(run, run['path'], self.source)
        for change in ({'head_sha': 'b' * 40}, {'conclusion': 'failure'}, {'status': 'in_progress'}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                check_run({**run, **change}, run['path'], self.source)


if __name__ == '__main__':
    unittest.main()
