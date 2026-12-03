#!/usr/bin/env python3
"""API-42: the durable workflow check against the FIXED workflow (CR-008, commit c88d328edc) and against variants of it, in scratch copies.

Baseline: the fixed workflow as committed (must pass). Variants that put the defect back in each form (must fail), one more correct
variant of the fix (must pass), and ten mutations of the step plus two of the verify job (each must fail).

Nothing in the repository is touched: each variant is a temporary tree holding the workflow (changed), the test file and the
four package manifests. Usage: api42-fixed-workflow-variants.py <worktree> <scratch dir>
"""
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

worktree, scratch = Path(sys.argv[1]), Path(sys.argv[2])
WORKFLOW = Path(".github/workflows/release-application-sdk.yml")
TEST = Path("scripts/tests/test_application_sdk_release_workflow.py")
PACKAGES = [
    "autobyteus-application-sdk-contracts",
    "autobyteus-application-frontend-sdk",
    "autobyteus-application-backend-sdk",
    "autobyteus-application-devkit",
]
ORIGINAL = (worktree / WORKFLOW).read_text(encoding="utf-8")
DOWNLOAD_PATH = "          path: ${{ runner.temp }}/application-sdk-tarballs\n"
DIRECTORY_LINE = '          directory="${RUNNER_TEMP}/application-sdk-tarballs"\n'
TARBALL_LINE = '            tarball="$(ls "${directory}/${base}"-*.tgz)"'
PUBLISH_LINE = '            npm publish "${tarball}" --access public --provenance'
DRY_RUN_LINE = '            npm publish "${tarball}" --access public --dry-run'
for needle in (DOWNLOAD_PATH, DIRECTORY_LINE, TARBALL_LINE, PUBLISH_LINE, DRY_RUN_LINE):
    assert ORIGINAL.count(needle) == 1, f"{needle!r} must occur once in the fixed workflow, found {ORIGINAL.count(needle)}"


def replace(text: str, old: str, new: str) -> str:
    assert old in text, f"{old!r} not in the workflow"
    return text.replace(old, new, 1)


def remove_skip_block(text: str) -> str:
    start = text.index("            # A rerun after a partial publish skips what is already on npm.")
    end = text.index("            fi\n", start) + len("            fi\n")
    return text[:start] + text[end:]


# (label, expectation, workflow transform, package.json transform)
VARIANTS = [
    ("00 as committed (the fix: absolute path in the folder verify packed into)", "PASS", lambda t: t, None),
    ("D1 the defect back as it was (download to tarballs; tarballs/<file>.tgz)", "FAIL", lambda t: replace(replace(replace(t, DOWNLOAD_PATH, "          path: tarballs\n"), DIRECTORY_LINE, ""), TARBALL_LINE, '            tarball="$(ls tarballs/${base}-*.tgz)"'), None),
    ("D2 a relative path again, the download folder as fixed (cd to the runner temp, application-sdk-tarballs/<file>.tgz)", "FAIL", lambda t: replace(t, DIRECTORY_LINE, '          cd "${RUNNER_TEMP}"\n          directory="application-sdk-tarballs"\n'), None),
    ("D3 download and step disagree: the artifact downloaded to ${{ runner.temp }}/tarballs", "FAIL", lambda t: replace(t, DOWNLOAD_PATH, "          path: ${{ runner.temp }}/tarballs\n"), None),
    ("D4 download and step disagree: the step reads ${GITHUB_WORKSPACE}/tarballs", "FAIL", lambda t: replace(t, DIRECTORY_LINE, '          directory="${GITHUB_WORKSPACE}/tarballs"\n'), None),
    ("P1 another correct fix: downloaded to ${{ github.workspace }}/tarballs and read there by absolute path", "PASS", lambda t: replace(replace(t, DOWNLOAD_PATH, "          path: ${{ github.workspace }}/tarballs\n"), DIRECTORY_LINE, '          directory="${GITHUB_WORKSPACE}/tarballs"\n'), None),
    ("M1 order: contracts and devkit swapped", "FAIL", lambda t: replace(replace(replace(t, "            autobyteus-application-sdk-contracts \\\n", "            @@A@@ \\\n"), "            autobyteus-application-devkit; do", "            autobyteus-application-sdk-contracts; do"), "            @@A@@ \\\n", "            autobyteus-application-devkit \\\n"), None),
    ("M2 the already-published skip removed", "FAIL", remove_skip_block, None),
    ("M3 --provenance dropped", "FAIL", lambda t: replace(t, PUBLISH_LINE, '            npm publish "${tarball}" --access public'), None),
    ("M4 --access public dropped", "FAIL", lambda t: replace(t, PUBLISH_LINE, '            npm publish "${tarball}" --provenance'), None),
    ("M5 a failed publish ignored: `|| true`", "FAIL", lambda t: replace(t, PUBLISH_LINE, PUBLISH_LINE + " || true"), None),
    ("M6 the token printed", "FAIL", lambda t: replace(t, PUBLISH_LINE, '            printf "%s\\n" "${NODE_AUTH_TOKEN}"\n' + PUBLISH_LINE), None),
    ("M7 setup-node without registry-url", "FAIL", lambda t: replace(t, "          registry-url: https://registry.npmjs.org\n", ""), None),
    ("M8 the artifact downloaded under another name", "FAIL", lambda t: replace(t, "        with:\n          name: application-sdk-tarballs\n" + DOWNLOAD_PATH, "        with:\n          name: application-sdk-tarball\n" + DOWNLOAD_PATH), None),
    ("M9 the publish step without the token", "FAIL", lambda t: replace(t, "          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}\n", "          UNUSED: 1\n"), None),
    ("M10 a package's repository.url names another repository", "FAIL", lambda t: t, lambda p: p.replace("AutoByteus/autobyteus-workspace", "AutoByteus/another-repository")),
    ("M11 --provenance added to the verify job's dry run (the job has no id-token permission)", "FAIL", lambda t: replace(t, DRY_RUN_LINE, DRY_RUN_LINE + " --provenance"), None),
    ("M12 --dry-run dropped from the verify job (it would publish)", "FAIL", lambda t: replace(t, DRY_RUN_LINE, '            npm publish "${tarball}" --access public'), None),
]

results = []
for label, expectation, transform, package_transform in VARIANTS:
    root = scratch / re.sub(r"[^A-Za-z0-9]+", "-", label.split(" ")[0])
    shutil.rmtree(root, ignore_errors=True)
    (root / WORKFLOW).parent.mkdir(parents=True)
    (root / TEST).parent.mkdir(parents=True)
    shutil.copy(worktree / TEST, root / TEST)
    for package in PACKAGES:
        (root / package).mkdir()
        manifest = (worktree / package / "package.json").read_text(encoding="utf-8")
        if package_transform and package == PACKAGES[0]:
            manifest = package_transform(manifest)
        (root / package / "package.json").write_text(manifest, encoding="utf-8")
    (root / WORKFLOW).write_text(transform(ORIGINAL), encoding="utf-8")
    started = time.time()
    run = subprocess.run(["python3", "-m", "unittest", str(TEST), "-v"], cwd=root, capture_output=True, text=True, timeout=600)
    text = run.stdout + run.stderr
    summary = [line for line in text.splitlines() if line.startswith(("OK", "FAILED"))][-1]
    ran = [line for line in text.splitlines() if line.startswith("Ran ")][-1]
    failed = sorted({m.group(1) for m in re.finditer(r"^(?:FAIL|ERROR): (\w+)", text, re.MULTILINE)})
    verdict = "PASS" if run.returncode == 0 else "FAIL"
    ok = "as expected" if verdict == expectation else "UNEXPECTED"
    print(f"{label}\n    expected {expectation}; got {verdict} ({ok}): {ran}; {summary}; {time.time() - started:.1f}s")
    for name in failed:
        print(f"      failing: {name}")
    results.append((label, expectation, verdict))

print()
print("SUMMARY:", "all as expected" if all(e == v for _, e, v in results) else "UNEXPECTED RESULTS: " + "; ".join(l for l, e, v in results if e != v))
