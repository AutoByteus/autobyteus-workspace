"""The application SDK publishing workflow (`.github/workflows/release-application-sdk.yml`).

GitHub Actions cannot run here, so these tests read the workflow text and run its publish step:

- triggers: its own tag prefix (never `v*`); a branch push and a dispatch only verify;
- credential: `NPM_TOKEN` exists in exactly one step of the `publish` job, which runs only for
  a tag push, after `verify`, in the `npm-publish` environment;
- the publish step, run with bash against a fake `npm`: the four packages in dependency order,
  `--access public --provenance`, and a package that is already on npm is skipped.
"""

import os
import re
import stat
import subprocess
import tempfile
import unittest
from pathlib import Path
from typing import List

REPO_ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = REPO_ROOT / ".github" / "workflows" / "release-application-sdk.yml"
BASES = [
    "autobyteus-application-sdk-contracts",
    "autobyteus-application-frontend-sdk",
    "autobyteus-application-backend-sdk",
    "autobyteus-application-devkit",
]


def workflow_text() -> str:
    return WORKFLOW.read_text(encoding="utf-8")


def job_text(job: str) -> str:
    """The text of one top-level job (a two-space key under `jobs:`)."""
    text = workflow_text()
    jobs = text.split("\njobs:\n", 1)[1]
    parts = re.split(r"\n(?=  [a-z-]+:\n)", "\n" + jobs)
    for part in parts:
        if part.strip().startswith(f"{job}:"):
            return part
    raise AssertionError(f"job {job} not found")


def step_run(job: str, step_name: str) -> str:
    """The `run:` block of the named step, dedented."""
    lines = job_text(job).splitlines()
    for index, line in enumerate(lines):
        if re.match(r"^\s*- name: " + re.escape(step_name) + r"\s*$", line):
            for run_index in range(index + 1, len(lines)):
                if re.match(r"^\s*run: \|\s*$", lines[run_index]):
                    block: List[str] = []
                    indent = len(lines[run_index + 1]) - len(lines[run_index + 1].lstrip())
                    for body in lines[run_index + 1:]:
                        if body.strip() and len(body) - len(body.lstrip()) < indent:
                            break
                        block.append(body[indent:] if body.strip() else "")
                    return "\n".join(block) + "\n"
                if re.match(r"^\s*- name: ", lines[run_index]):
                    break
    raise AssertionError(f"step {step_name} has no run block")


class ApplicationSdkWorkflowStructureTest(unittest.TestCase):
    def test_triggers_are_the_sdk_tag_prefix_and_never_the_app_release_tags(self) -> None:
        text = workflow_text()
        triggers = text.split("\npermissions:", 1)[0]
        self.assertIn('- "application-sdk-v*"', triggers)
        self.assertNotRegex(triggers, r'- "v\*"')
        self.assertEqual(triggers.count("\n  push:"), 1)
        push = triggers.split("\n  push:", 1)[1].split("\n  workflow_dispatch:", 1)[0]
        for key in ("tags:", "branches:", "paths:"):
            self.assertIn(key, push)
        for path in (
            "autobyteus-application-sdk-contracts/**",
            "autobyteus-application-frontend-sdk/**",
            "autobyteus-application-backend-sdk/**",
            "autobyteus-application-devkit/**",
            "scripts/application-sdk/**",
            ".github/workflows/release-application-sdk.yml",
            "pnpm-lock.yaml",
        ):
            self.assertIn(f'- "{path}"', push)
        self.assertIn("\n  workflow_dispatch:\n", triggers)
        self.assertNotIn("inputs:", triggers)

    def test_the_credential_is_in_one_step_of_the_publish_job_only(self) -> None:
        text = workflow_text()
        self.assertEqual(text.count("secrets."), 1)
        self.assertEqual(text.count("secrets.NPM_TOKEN"), 1)
        self.assertIn("NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}", job_text("publish"))
        self.assertNotIn("secrets.", job_text("verify"))
        publish_step = job_text("publish").split("- name: Publish the four packages in dependency order", 1)[1]
        self.assertIn("secrets.NPM_TOKEN", publish_step)
        before_step = job_text("publish").split("- name: Publish the four packages in dependency order", 1)[0]
        self.assertNotIn("NPM_TOKEN", before_step)
        self.assertNotRegex(text, r"echo[^\n]*(?:TOKEN|secrets)")

    def test_only_a_tag_push_publishes_after_verify_in_the_protected_environment(self) -> None:
        publish = job_text("publish")
        self.assertIn("needs: verify", publish)
        self.assertIn("environment: npm-publish", publish)
        self.assertIn("id-token: write", publish)
        condition = re.search(r"\n    if: (.+)\n", publish)
        self.assertIsNotNone(condition)
        self.assertIn("github.event_name == 'push'", condition.group(1))
        self.assertIn("github.ref_type == 'tag'", condition.group(1))
        self.assertIn("startsWith(github.ref_name, 'application-sdk-v')", condition.group(1))
        verify = job_text("verify")
        self.assertNotIn("environment:", verify)
        self.assertNotIn("id-token", verify)
        self.assertNotIn("--provenance", verify)

    def test_verify_runs_the_checks_and_publishes_nothing(self) -> None:
        verify = job_text("verify")
        for expected in (
            "fetch-depth: 0",
            "pnpm install --frozen-lockfile",
            "pnpm application-sdk:verify --tag",
            "pnpm application-sdk:verify\n",
            "pnpm application-sdk:verify-packed --keep",
            "--access public --dry-run",
            "actions/upload-artifact@v4",
        ):
            self.assertIn(expected, verify)
        def publish_commands(text: str) -> List[str]:
            return [line.strip() for line in text.splitlines() if line.strip().startswith("npm publish")]

        self.assertTrue(publish_commands(verify))
        self.assertTrue(all("--dry-run" in command for command in publish_commands(verify)))
        real = [command for command in publish_commands(workflow_text()) if "--dry-run" not in command]
        self.assertEqual(len(real), 1)
        self.assertIn("--provenance", real[0])
        self.assertIn("--access public", real[0])

    def test_publish_order_is_dependency_order(self) -> None:
        run = step_run("publish", "Publish the four packages in dependency order")
        positions = [run.index(base) for base in BASES]
        self.assertEqual(positions, sorted(positions))


class ApplicationSdkPublishStepTest(unittest.TestCase):
    def run_publish_step(self, already_published: List[str]) -> List[str]:
        run = step_run("publish", "Publish the four packages in dependency order")
        with tempfile.TemporaryDirectory() as directory:
            work = Path(directory)
            (work / "tarballs").mkdir()
            for base in BASES:
                name = "@autobyteus/" + base.replace("autobyteus-", "", 1)
                package = work / "build" / base / "package"
                package.mkdir(parents=True)
                (package / "package.json").write_text(f'{{"name":"{name}","version":"0.1.0"}}', encoding="utf-8")
                subprocess.run(
                    ["tar", "-czf", str(work / "tarballs" / f"{base}-0.1.0.tgz"), "-C", str(package.parent), "package"],
                    check=True,
                )
            bin_dir = work / "bin"
            bin_dir.mkdir()
            calls = work / "npm-calls.txt"
            fake_npm = bin_dir / "npm"
            fake_npm.write_text(
                "#!/usr/bin/env bash\n"
                f'echo "$*" >> "{calls}"\n'
                'if [[ "$1" == "view" ]]; then\n'
                '  case "$2" in\n'
                + "".join(f'    "{published}@0.1.0") exit 0;;\n' for published in already_published)
                + "  esac\n  exit 1\nfi\nexit 0\n",
                encoding="utf-8",
            )
            fake_npm.chmod(fake_npm.stat().st_mode | stat.S_IEXEC)
            script = work / "publish.sh"
            script.write_text(run, encoding="utf-8")
            environment = dict(os.environ, PATH=f"{bin_dir}{os.pathsep}{os.environ['PATH']}", NODE_AUTH_TOKEN="test-token-never-printed")
            result = subprocess.run(
                ["bash", str(script)], cwd=work, env=environment, capture_output=True, text=True, check=False,
            )
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertNotIn("test-token-never-printed", result.stdout + result.stderr)
            self.output = result.stdout
            return calls.read_text(encoding="utf-8").splitlines()

    def test_publishes_the_four_in_order_with_public_access_and_provenance(self) -> None:
        calls = self.run_publish_step([])
        publishes = [call for call in calls if call.startswith("publish")]
        self.assertEqual(len(publishes), 4)
        for call, base in zip(publishes, BASES):
            self.assertRegex(call, rf"^publish tarballs/{base}-0\.1\.0\.tgz --access public --provenance$")

    def test_a_package_already_on_npm_is_skipped(self) -> None:
        calls = self.run_publish_step(["@autobyteus/application-sdk-contracts", "@autobyteus/application-frontend-sdk"])
        publishes = [call for call in calls if call.startswith("publish")]
        self.assertEqual(
            [call.split()[1] for call in publishes],
            [f"tarballs/{BASES[2]}-0.1.0.tgz", f"tarballs/{BASES[3]}-0.1.0.tgz"],
        )
        self.assertIn("@autobyteus/application-sdk-contracts@0.1.0 is already published; skipping.", self.output)


if __name__ == "__main__":
    unittest.main()
