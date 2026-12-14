"""Hermetic fail-closed probes for the image's dsh layer (autobyteus-344).

The layer after the system part downloads the pinned Node for dsh, checks its
SHA-256 and installs dsh. A download that does not match the pin, or an
architecture with no pin, must fail the layer before anything is extracted,
installed or published. Doubles prevent downloads and system writes; the real
success path belongs to server_docker_cli_smoke.py.
"""
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[2]
DOCKERFILE = ROOT / 'autobyteus-server-ts/docker/Dockerfile.monorepo'
MARKER = '# ---- end of the system part (system-level.json) ----'


def dsh_layer():
    after_marker = DOCKERFILE.read_text().split(MARKER, 1)[1].replace('\\\n', ' ')
    return next(line[4:] for line in after_marker.splitlines() if line.startswith('RUN set -eu') and 'dsh' in line)


def node_version():
    return re.search(r'^ARG AGENT_RUNTIME_NODE_VERSION=(\S+)$', DOCKERFILE.read_text(), re.M).group(1)


class ServerDockerDshLayerTest(unittest.TestCase):
    def run_layer(self, architecture):
        doubles = r'''
dpkg() { printf '%s\n' "$ARCH"; }
mktemp() { command mktemp -d "$TMPDIR/scratch.XXXXXX"; }
mkdir() { printf 'mkdir %s\n' "$*"; }
curl() { printf 'curl %s\n' "$2"; printf 'not the pinned tarball' > "${@: -1}"; }
tar() { printf 'UNEXPECTED_EXTRACT\n'; return 99; }
chmod() { printf 'UNEXPECTED_PUBLICATION\n'; return 99; }
'''
        with tempfile.TemporaryDirectory() as directory:
            return subprocess.run(['/bin/bash', '-c', doubles + dsh_layer()], text=True,
                                  stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=10, env={
                                      'PATH': '/usr/bin:/bin:/usr/sbin:/sbin', 'HOME': directory, 'TMPDIR': directory,
                                      'ARCH': architecture, 'AGENT_RUNTIME_NODE_VERSION': node_version(),
                                      'DSH_VERSION': 'latest',
                                  })

    def test_a_download_that_does_not_match_the_pin_fails_before_extracting(self):
        for architecture, platform in [('amd64', 'linux-x64'), ('arm64', 'linux-arm64')]:
            result = self.run_layer(architecture)
            self.assertNotEqual(result.returncode, 0, result.stdout)
            self.assertIn(f'node-v{node_version()}-{platform}.tar.gz', result.stdout)
            self.assertNotIn('UNEXPECTED_EXTRACT', result.stdout)
            self.assertNotIn('UNEXPECTED_PUBLICATION', result.stdout)
            self.assertNotIn('Installed dsh:', result.stdout)

    def test_an_architecture_without_a_pin_fails_before_downloading(self):
        result = self.run_layer('riscv64')
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn('No private Node for riscv64', result.stdout)
        self.assertNotIn('curl ', result.stdout)


if __name__ == '__main__':
    unittest.main()
