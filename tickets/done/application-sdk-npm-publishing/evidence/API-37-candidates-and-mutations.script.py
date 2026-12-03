#!/usr/bin/env python3
"""API-37: the durable workflow check under correct fixes (must pass) and under mutations (each must fail), in scratch copies.

Nothing in the repository is touched: each variant is a temporary tree holding the workflow (changed), the test file and the
four package manifests. Usage: api37-candidates.py <worktree> <scratch dir>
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
LOOP_LINE = '  tarball="$(ls tarballs/${base}-*.tgz)"'
PUBLISH_LINE = '  npm publish "${tarball}" --access public --provenance'
assert LOOP_LINE in ORIGINAL and PUBLISH_LINE in ORIGINAL


def replace(text: str, old: str, new: str) -> str:
    assert old in text, f"{old!r} not in the workflow"
    return text.replace(old, new, 1)


def remove_skip_block(text: str) -> str:
    start = text.index("          # A rerun after a partial publish skips what is already on npm.")
    end = text.index("          fi\n", start) + len("          fi\n")
    return text[:start] + text[end:]


# (label, expectation, workflow transform, package.json transform)
VARIANTS = [
    ("00 as committed (the defect: tarballs/<file>.tgz)", "FAIL", lambda t: t, None),
    ("C1 fix: ./tarballs/<file>.tgz", "PASS", lambda t: replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), None),
    ("C2 fix: ${GITHUB_WORKSPACE}/tarballs/<file>.tgz (absolute)", "PASS", lambda t: replace(t, LOOP_LINE, '  tarball="${GITHUB_WORKSPACE}/$(ls tarballs/${base}-*.tgz)"'), None),
    (
        "C3 fix: artifact downloaded to ${{ runner.temp }}/application-sdk-tarballs, the verify job's own spelling",
        "PASS",
        lambda t: replace(
            replace(t, "          path: tarballs\n", "          path: ${{ runner.temp }}/application-sdk-tarballs\n"),
            LOOP_LINE,
            '  tarball="$(ls "${RUNNER_TEMP}/application-sdk-tarballs/${base}-"*.tgz)"',
        ),
        None,
    ),
    (
        "C4 fix: cd into the folder, then ./<file>.tgz",
        "PASS",
        lambda t: replace(replace(t, LOOP_LINE, '  tarball="./$(ls ${base}-*.tgz)"'), "          set -euo pipefail\n          for base in \\", "          set -euo pipefail\n          cd tarballs\n          for base in \\"),
        None,
    ),
    ("M1 order: contracts and devkit swapped", "FAIL", lambda t: replace(replace(replace(t, "            autobyteus-application-sdk-contracts \\\n", "            @@A@@ \\\n"), "            autobyteus-application-devkit; do", "            autobyteus-application-sdk-contracts; do"), "            @@A@@ \\\n", "            autobyteus-application-devkit \\\n"), None),
    ("M2 the already-published skip removed (with the fix C1)", "FAIL", lambda t: remove_skip_block(replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"')), None),
    ("M3 --provenance dropped (with the fix C1)", "FAIL", lambda t: replace(replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), PUBLISH_LINE, '  npm publish "${tarball}" --access public'), None),
    ("M4 --access public dropped (with the fix C1)", "FAIL", lambda t: replace(replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), PUBLISH_LINE, '  npm publish "${tarball}" --provenance'), None),
    ("M5 a failed publish ignored: `|| true` (with the fix C1)", "FAIL", lambda t: replace(replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), PUBLISH_LINE, PUBLISH_LINE + " || true"), None),
    ("M6 the token printed (with the fix C1)", "FAIL", lambda t: replace(replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), PUBLISH_LINE, '  printf "%s\\n" "${NODE_AUTH_TOKEN}"\n' + PUBLISH_LINE), None),
    ("M7 setup-node without registry-url (with the fix C1)", "FAIL", lambda t: replace(replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), "          registry-url: https://registry.npmjs.org\n", ""), None),
    ("M8 the artifact downloaded under another name (with the fix C1)", "FAIL", lambda t: replace(replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), "        with:\n          name: application-sdk-tarballs\n          path: tarballs", "        with:\n          name: application-sdk-tarball\n          path: tarballs"), None),
    ("M9 the publish step without the token (with the fix C1)", "FAIL", lambda t: replace(replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), "          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}\n", "          UNUSED: 1\n"), None),
    ("M10 a package's repository.url names another repository (with the fix C1)", "FAIL", lambda t: replace(t, LOOP_LINE, '  tarball="./$(ls tarballs/${base}-*.tgz)"'), lambda p: p.replace("AutoByteus/autobyteus-workspace", "AutoByteus/another-repository")),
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
