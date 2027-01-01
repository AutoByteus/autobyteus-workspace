"""The application SDK publishing workflow (`.github/workflows/release-application-sdk.yml`).

GitHub Actions cannot run here, so these tests read the workflow text and run its publish step:

- triggers: its own tag prefix (never `v*`); a branch push and a dispatch only verify;
- credential: `NPM_TOKEN` exists in exactly one step of the `publish` job, which runs only for
  a tag push, after `verify`, in the `npm-publish` environment; the job logs in through
  `setup-node`'s `registry-url` and downloads the artifact `verify` uploads;
- the publish step itself, run with bash and the REAL `npm` against a stand-in registry on
  127.0.0.1: npm reads each tarball path as a file (a path with a slash and no leading `./` is a
  GitHub shorthand and npm clones it over ssh: the first real publish of 0.1.0 failed on this), the
  five packages go in dependency order with `--access public --provenance`, the token reaches the
  registry and is never printed, a package already on npm is skipped, and a failure stops the rest.
  The one difference from the job is `NPM_CONFIG_DRY_RUN=true`: npm then does everything but the
  final `PUT`. What only the first real publish shows (the signing of the provenance statement, the
  OIDC token, npmjs.org accepting the token and the scope) is listed in `TESTING.md`;
- the five manifests name the GitHub repository the provenance statement will name;
- where CI runs this file: the `verify` job runs it twice, with the runner's npm and with the
  `npm@^11.5.1` the `publish` job installs (the two specs are kept equal, because the spec floats),
  and this file is in the workflow's `push.paths`, so a branch that changes only the check runs it.
"""

import json
import os
import re
import shutil
import stat
import subprocess
import tarfile
import tempfile
import threading
import unittest
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from urllib.parse import unquote

REPO_ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = REPO_ROOT / ".github" / "workflows" / "release-application-sdk.yml"
BASES = [
    "autobyteus-application-sdk-contracts",
    "autobyteus-application-frontend-sdk",
    "autobyteus-application-backend-sdk",
    "autobyteus-application-devkit",
    "autobyteus-create-app",
]
PUBLISH_STEP = "Publish the five packages in dependency order"
WIRING_STEP = "Test the publish step with the real npm"
TOKEN = "test-token-never-printed"
# npm's registry compares `repository.url` with the repository the provenance statement names (the
# GitHub repository of the run); a mismatch is E422 at the first real publish.
EXPECTED_REPOSITORY = "https://github.com/AutoByteus/autobyteus-workspace"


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
            "autobyteus-create-app/**",
            "scripts/application-sdk/**",
            "scripts/tests/test_application_sdk_release_workflow.py",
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
        publish_step = job_text("publish").split("- name: Publish the five packages in dependency order", 1)[1]
        self.assertIn("secrets.NPM_TOKEN", publish_step)
        before_step = job_text("publish").split("- name: Publish the five packages in dependency order", 1)[0]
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
            "python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py",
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

    def test_the_publish_job_logs_in_to_npmjs_and_downloads_what_verify_uploads(self) -> None:
        publish = job_text("publish")
        # setup-node writes the .npmrc with `//registry.npmjs.org/:_authToken=${NODE_AUTH_TOKEN}`.
        self.assertIn("registry-url: https://registry.npmjs.org", publish)
        uploaded = re.search(r"uses: actions/upload-artifact@v4\n\s+with:\n\s+name: (\S+)", job_text("verify"))
        downloaded = re.search(r"uses: actions/download-artifact@v4\n\s+with:\n\s+name: (\S+)", publish)
        self.assertIsNotNone(uploaded)
        self.assertIsNotNone(downloaded)
        self.assertEqual(downloaded.group(1), uploaded.group(1))

    def test_the_check_also_runs_with_the_npm_the_publish_job_installs(self) -> None:
        # The publish job installs `npm@^11.5.1` and publishes with it; the spec floats. The verify job must
        # run this check with that npm too (and with the same spec), or a new minor that reads the step
        # differently is first met by a tag run.
        installed = re.findall(r"npm install --global (npm@\S+)", job_text("publish"))
        self.assertEqual(len(installed), 1, "the publish job installs one npm")
        wiring = step_run("verify", WIRING_STEP)
        wiring_installs = re.findall(r"npm install\b[^\n]*?(npm@\S+)", wiring)
        self.assertEqual(wiring_installs, installed, "the wiring installs the npm spec the publish job installs")
        run_check = "python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py"
        self.assertEqual(wiring.count(run_check), 2, "the check runs once per npm")
        bin_path = "${RUNNER_TEMP}/publish-job-npm/node_modules/.bin"
        install = "npm install --prefix"
        put_first = f'export PATH="{bin_path}:${{PATH}}"'
        for marker in (install, put_first, f'test "$(command -v npm)" = "{bin_path}/npm"'):
            self.assertIn(marker, wiring)
        self.assertLess(wiring.index(run_check), wiring.index(install), "the first run is before the install")
        self.assertLess(wiring.index(install), wiring.index(put_first), "the installed npm is put first on PATH after the install")
        self.assertLess(wiring.index(put_first), wiring.rindex(run_check), "the second run is after that")

    def test_publish_order_is_dependency_order(self) -> None:
        run = step_run("publish", PUBLISH_STEP)
        positions = [run.index(base) for base in BASES]
        self.assertEqual(positions, sorted(positions))


def manifest_of(base: str) -> dict:
    return json.loads((REPO_ROOT / base / "package.json").read_text(encoding="utf-8"))


def packed_manifest(base: str) -> dict:
    """The manifest `pnpm pack` writes into the tarball: the repository's, with each `workspace:` range replaced by the version."""
    manifest = manifest_of(base)
    for section in ("dependencies", "devDependencies", "peerDependencies", "optionalDependencies"):
        for dependency, spec in manifest.get(section, {}).items():
            if spec.startswith("workspace:"):
                manifest[section][dependency] = manifest["version"]
    return manifest


def write_tarball(path: Path, manifest: dict) -> None:
    """A tarball shaped like `pnpm pack`'s (`package/package.json`). The step reads the manifest and npm reads the file; the contents do not matter."""
    with tempfile.TemporaryDirectory() as directory:
        package = Path(directory) / "package"
        package.mkdir()
        (package / "package.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        with tarfile.open(path, "w:gz") as archive:
            archive.add(package, arcname="package")


def artifact_directory(work: Path, runner_temp: Path) -> Path:
    """Where the publish job's `download-artifact` step puts the tarballs, resolved as the job resolves it."""
    download = job_text("publish").split("uses: actions/download-artifact@v4", 1)[1].split("\n      - name:", 1)[0]
    match = re.search(r"\n\s+path: (.+)", download)
    if match is None:
        raise AssertionError("the publish job's download-artifact step has no `path:`")
    path = match.group(1).strip().replace("${{ runner.temp }}", str(runner_temp)).replace("${{ github.workspace }}", str(work))
    if "${{" in path:
        raise AssertionError(f"the test cannot resolve the download path {path!r}: teach artifact_directory() the expression")
    directory = Path(path)
    return directory if directory.is_absolute() else work / directory


def write_executable(path: Path, text: str) -> None:
    path.write_text(text, encoding="utf-8")
    path.chmod(path.stat().st_mode | stat.S_IEXEC)


class StandInRegistry:
    """The part of npmjs.org the publish step talks to, on 127.0.0.1.

    `GET /<name>` answers a packument holding the one version `published` names for the package
    (npm view, and the version list npm reads before it publishes) and 404 for any other package;
    `PUT /<name>` answers 201. A request
    without `Authorization: Bearer <token>` gets 401: the token must reach the wire through the
    `.npmrc`, as it does through `setup-node`'s. Every request is recorded.
    """

    def __init__(self, token: str, published: Dict[str, str]) -> None:
        self.token = token
        self.published = published
        self.requests: List[Tuple[str, str, Optional[str]]] = []
        owner = self

        class Handler(BaseHTTPRequestHandler):
            def handle_request(self) -> None:
                length = int(self.headers.get("content-length") or 0)
                if length:
                    self.rfile.read(length)
                name = unquote(self.path.split("?", 1)[0].lstrip("/"))
                authorization = self.headers.get("authorization")
                owner.requests.append((self.command, name, authorization))
                status, body = owner.answer(self.command, name, authorization)
                payload = json.dumps(body).encode("utf-8")
                self.send_response(status)
                self.send_header("content-type", "application/json")
                self.send_header("content-length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

            do_GET = handle_request
            do_PUT = handle_request

            def log_message(self, *args: object) -> None:
                return

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)

    @property
    def url(self) -> str:
        return f"http://127.0.0.1:{self.server.server_address[1]}/"

    def __enter__(self) -> "StandInRegistry":
        self.thread.start()
        return self

    def __exit__(self, *error: object) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def answer(self, method: str, name: str, authorization: Optional[str]) -> Tuple[int, dict]:
        if authorization != f"Bearer {self.token}":
            return 401, {"error": "login required"}
        if method == "GET" and name in self.published:
            version = self.published[name]
            dist = {"tarball": f"{self.url}{name}/-/package.tgz", "shasum": "0" * 40}
            return 200, {"name": name, "dist-tags": {"latest": version}, "versions": {version: {"name": name, "version": version, "dist": dist}}}
        if method == "GET":
            return 404, {"error": "Not found"}
        return 201, {"ok": True}


@dataclass
class StepRun:
    result: "subprocess.CompletedProcess[str]"
    npm_calls: List[str]
    git_calls: List[str]
    registry_requests: List[Tuple[str, str, Optional[str]]]

    @property
    def output(self) -> str:
        return self.result.stdout + self.result.stderr


class ApplicationSdkPublishStepTest(unittest.TestCase):
    """The publish step, verbatim from the workflow, run with the real npm.

    The tarballs have the real names and manifests of the five packages, in the folder the
    `download-artifact` step names. `git` and `ssh` are recording stubs that fail: npm must never
    need them for a tarball (it does when it reads the path as a GitHub shorthand).
    """

    def run_publish_step(self, published: Optional[Dict[str, str]] = None, versions: Optional[Dict[str, str]] = None) -> StepRun:
        npm = shutil.which("npm")
        self.assertIsNotNone(npm, "the publish step runs the real npm: npm must be on PATH")
        run = step_run("publish", PUBLISH_STEP)
        with tempfile.TemporaryDirectory() as directory, StandInRegistry(TOKEN, published or {}) as registry:
            root = Path(directory)
            work, runner_temp, home, bin_dir = root / "work", root / "runner-temp", root / "home", root / "bin"
            for folder in (work, runner_temp, home, bin_dir):
                folder.mkdir()
            tarballs = artifact_directory(work, runner_temp)
            tarballs.mkdir(parents=True, exist_ok=True)
            for base in BASES:
                manifest = packed_manifest(base)
                manifest["version"] = (versions or {}).get(base, manifest["version"])
                write_tarball(tarballs / f"{base}-{manifest['version']}.tgz", manifest)
            npm_calls, git_calls = root / "npm-calls.txt", root / "git-calls.txt"
            write_executable(bin_dir / "npm", f'#!/usr/bin/env bash\necho "$*" >> "{npm_calls}"\nexec "{npm}" "$@"\n')
            for command in ("git", "ssh"):
                write_executable(bin_dir / command, f'#!/usr/bin/env bash\necho "{command} $*" >> "{git_calls}"\nexit 1\n')
            # What `setup-node` writes for `registry-url`: the registry and a token read from NODE_AUTH_TOKEN.
            npmrc = root / "npmrc"
            npmrc.write_text(f"registry={registry.url}\n//{registry.url.split('//', 1)[1]}:_authToken=${{NODE_AUTH_TOKEN}}\n", encoding="utf-8")
            (root / "globalrc").write_text("", encoding="utf-8")
            script = root / "publish.sh"
            script.write_text(run, encoding="utf-8")
            # Not the developer's or the runner's environment: nothing of GITHUB_*, CI or NPM_* leaks in.
            environment = {
                "PATH": f"{bin_dir}{os.pathsep}{os.environ['PATH']}",
                "HOME": str(home),
                "NODE_AUTH_TOKEN": TOKEN,
                "NPM_CONFIG_USERCONFIG": str(npmrc),
                "NPM_CONFIG_GLOBALCONFIG": str(root / "globalrc"),
                "NPM_CONFIG_CACHE": str(home / "npm-cache"),
                "NPM_CONFIG_UPDATE_NOTIFIER": "false",
                "NPM_CONFIG_FUND": "false",
                "NPM_CONFIG_AUDIT": "false",
                "NPM_CONFIG_FETCH_RETRIES": "0",
                # The one difference from the job: npm does everything but the final PUT.
                "NPM_CONFIG_DRY_RUN": "true",
                "RUNNER_TEMP": str(runner_temp),
                "GITHUB_WORKSPACE": str(work),
            }
            result = subprocess.run(
                ["bash", "-e", str(script)], cwd=work, env=environment, capture_output=True, text=True, check=False, timeout=180,
            )
            read = lambda path: path.read_text(encoding="utf-8").splitlines() if path.exists() else []
            return StepRun(result, read(npm_calls), read(git_calls), list(registry.requests))

    def assert_npm_never_needed_git(self, step: StepRun) -> None:
        self.assertEqual(
            step.git_calls,
            [],
            "npm tried to clone a tarball path as a git repository. A path with a slash and no leading ./ "
            "is a GitHub shorthand (user/repo) to npm; the step must pass npm a path npm reads as a file "
            "(./tarballs/x.tgz or an absolute path).\n" + step.output,
        )

    def test_npm_reads_each_tarball_as_a_file_and_publishes_the_five_in_order(self) -> None:
        step = self.run_publish_step()
        self.assert_npm_never_needed_git(step)
        self.assertEqual(step.result.returncode, 0, step.output)
        names = [packed_manifest(base)["name"] for base in BASES]
        versions = [packed_manifest(base)["version"] for base in BASES]
        # npm's own report of what it published, in the order it did.
        self.assertEqual(re.findall(r"^\+ (\S+)$", step.output, re.MULTILINE), [f"{n}@{v}" for n, v in zip(names, versions)])
        self.assertEqual(step.output.count("with tag latest and public access (dry-run)"), 5)
        publishes = [call for call in step.npm_calls if call.startswith("publish ")]
        self.assertEqual(len(publishes), 5)
        for call in publishes:
            self.assertEqual(len(call.split()), 5, call)  # publish <tarball> --access public --provenance
            self.assertTrue(call.endswith(" --access public --provenance"), call)
            self.assertNotIn("--dry-run", call)
        # The registry saw the token on every request, and only reads: a dry run sends no PUT.
        self.assertTrue(step.registry_requests)
        self.assertEqual({authorization for _, _, authorization in step.registry_requests}, {f"Bearer {TOKEN}"})
        self.assertEqual({method for method, _, _ in step.registry_requests}, {"GET"})
        self.assertEqual({name for _, name, _ in step.registry_requests}, set(names))
        self.assertNotIn(TOKEN, step.output)

    def test_a_package_already_on_npm_is_skipped(self) -> None:
        names = [packed_manifest(base)["name"] for base in BASES]
        version = packed_manifest(BASES[0])["version"]
        step = self.run_publish_step({names[0]: version, names[1]: version})
        self.assert_npm_never_needed_git(step)
        self.assertEqual(step.result.returncode, 0, step.output)
        self.assertEqual(re.findall(r"^\+ (\S+)$", step.output, re.MULTILINE), [f"{name}@{version}" for name in names[2:]])
        self.assertEqual(len([call for call in step.npm_calls if call.startswith("publish ")]), len(names) - 2)
        for name in names[:2]:
            self.assertIn(f"{name}@{version} is already published; skipping.", step.output)

    def test_a_failed_publish_stops_the_packages_that_depend_on_it(self) -> None:
        names = [packed_manifest(base)["name"] for base in BASES]
        # npm rejects the first package's manifest (`Invalid version`), in npm 10 (the verify job) and in npm 11 (the
        # publish job) alike: a real failure of the first publish, with no registry involved.
        step = self.run_publish_step(versions={BASES[0]: "not-semver"})
        self.assert_npm_never_needed_git(step)
        self.assertNotEqual(step.result.returncode, 0, step.output)
        self.assertTrue(any(call.startswith("publish ") for call in step.npm_calls), step.output)
        for call in step.npm_calls:
            for later, base in zip(names[1:], BASES[1:]):
                self.assertNotIn(later, call)
                self.assertNotIn(base, call)


class ApplicationSdkManifestsTest(unittest.TestCase):
    def test_each_package_names_the_repository_the_provenance_statement_will_name(self) -> None:
        for base in BASES:
            url = manifest_of(base)["repository"]["url"]
            self.assertEqual(re.sub(r"\.git$", "", re.sub(r"^git\+", "", url)), EXPECTED_REPOSITORY, base)


if __name__ == "__main__":
    unittest.main()
