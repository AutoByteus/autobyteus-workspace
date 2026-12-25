#!/usr/bin/env python3
"""The Docker launcher's revision notice (autobyteus-344 FU-009, C-9).

scripts/public/docker/launcher-revision.json publishes the newest launcher revision and a digest of the launcher's
files; both entry scripts carry their own revision. upgrade, update and status print one line when the published
revision is newer, with the reinstall command; a failed read prints nothing. The bash launcher runs against the fake
Docker of test_public_docker_launcher_shared_workspace.py, its published files a local folder (no network).
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from test_public_docker_launcher_shared_workspace import (  # noqa: E402
    fake_docker_environment,
    run_launcher,
)

LAUNCHER_DIR = Path(__file__).resolve().parents[2] / "scripts" / "public" / "docker"
NOTICE = "A newer AutoByteus Docker launcher is available"


def launcher_files_sha256(base: Path) -> str:
    """SHA-256 over each launcher file's path and SHA-256, in path order: the entry scripts and every module."""
    files = [base / "autobyteus-docker.sh", base / "autobyteus-docker.ps1"]
    files += [path for path in (base / "autobyteus-docker.d").rglob("*") if path.is_file()]
    digest = hashlib.sha256()
    for path in sorted(files, key=lambda item: item.relative_to(base).as_posix()):
        digest.update(path.relative_to(base).as_posix().encode() + b"\0" + hashlib.sha256(path.read_bytes()).hexdigest().encode() + b"\n")
    return digest.hexdigest()


def current_revision() -> int:
    return json.loads((LAUNCHER_DIR / "launcher-revision.json").read_text(encoding="utf-8"))["revision"]


def publish(env: dict[str, str], revision: int) -> None:
    folder = Path(env["AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE"].removeprefix("file://"))
    (folder / "launcher-revision.json").write_text(json.dumps({"revision": revision, "filesSha256": "0" * 64}, indent=2) + "\n", encoding="utf-8")


class PublicDockerLauncherRevisionTest(unittest.TestCase):
    def test_the_published_revision_names_these_files_and_both_entry_scripts_carry_it(self) -> None:
        published = json.loads((LAUNCHER_DIR / "launcher-revision.json").read_text(encoding="utf-8"))
        self.assertEqual({"revision", "filesSha256"}, set(published))
        actual = launcher_files_sha256(LAUNCHER_DIR)
        self.assertEqual(
            actual, published["filesSha256"],
            "The launcher's files changed: raise the revision in launcher-revision.json and in both entry scripts when "
            f"owners should reinstall, and set filesSha256 to {actual}.",
        )
        bash_revision = re.search(r"^AUTOBYTEUS_DOCKER_LAUNCHER_REVISION=(\d+)$", (LAUNCHER_DIR / "autobyteus-docker.sh").read_text(), re.M)
        pwsh_revision = re.search(r"^\$Script:AUTOBYTEUS_DOCKER_LAUNCHER_REVISION = (\d+)$", (LAUNCHER_DIR / "autobyteus-docker.ps1").read_text(), re.M)
        self.assertIsNotNone(bash_revision)
        self.assertIsNotNone(pwsh_revision)
        self.assertEqual(published["revision"], int(bash_revision.group(1)))
        self.assertEqual(published["revision"], int(pwsh_revision.group(1)))

    def test_upgrade_and_status_print_one_line_when_a_newer_launcher_is_published(self) -> None:
        # update: test_public_docker_launcher_update.py (it needs the fake starter).
        with fake_docker_environment() as env:
            installed, newer = current_revision(), current_revision() + 1
            publish(env, newer)
            for args in (("status",), ("upgrade", "--all")):
                with self.subTest(args=args):
                    output = run_launcher(env, *args).stdout
                    lines = [line for line in output.splitlines() if NOTICE in line]
                    self.assertEqual(1, len(lines), output)
                    self.assertIn(f"(revision {newer}; this one is {installed})", lines[0])
                    self.assertIn(f"Reinstall it: curl -fsSL {env['AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE']}/autobyteus-docker.sh | bash -s -- install", lines[0])
            # Other commands never read it.
            self.assertNotIn(NOTICE, run_launcher(env, "storage").stdout)

    def test_nothing_when_the_published_revision_is_not_newer_or_cannot_be_read(self) -> None:
        with fake_docker_environment() as env:
            self.assertNotIn(NOTICE, run_launcher(env, "status").stdout)  # nothing published
            publish(env, 1)
            self.assertNotIn(NOTICE, run_launcher(env, "status").stdout)
            Path(env["AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE"].removeprefix("file://"), "launcher-revision.json").write_text("not json", encoding="utf-8")
            self.assertNotIn(NOTICE, run_launcher(env, "status").stdout)


if __name__ == "__main__":
    unittest.main()
