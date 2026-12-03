#!/usr/bin/env python3
"""API-46: the wiring step and the structure assertions under variants of the workflow (scratch trees, nothing committed).

Two kinds of variants, both run on the clean export of the commit under test (API-45's tree):
  A/C  workflow text variants; the committed test file runs on them (npm of the machine): each marked FAIL must make the file fail.
  S    the wiring step itself, extracted from the variant workflow and run for real (bash -e, env -i, the real network):
       S0 as committed (must exit 0, both versions printed, the check run twice), S1 the PATH export removed (the guard must stop it),
       S2 an npm spec no registry resolves (the install must stop it), S3 the check instrumented in the scratch copy only to print
       which npm it runs with, in each of its two runs.
Usage: api46-wiring-variants.py <export tree> <scratch dir>
"""
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

tree, scratch = Path(sys.argv[1]), Path(sys.argv[2])
WORKFLOW = Path(".github/workflows/release-application-sdk.yml")
TEST = Path("scripts/tests/test_application_sdk_release_workflow.py")
PACKAGES = ["autobyteus-application-sdk-contracts", "autobyteus-application-frontend-sdk", "autobyteus-application-backend-sdk", "autobyteus-application-devkit"]
ORIGINAL = (tree / WORKFLOW).read_text(encoding="utf-8")
CHECK = "          python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v\n"
INSTALL = '          npm install --prefix "${RUNNER_TEMP}/publish-job-npm" --no-audit --no-fund npm@^11.5.1\n'
EXPORT = '          export PATH="${RUNNER_TEMP}/publish-job-npm/node_modules/.bin:${PATH}"\n'
GUARD = '          test "$(command -v npm)" = "${RUNNER_TEMP}/publish-job-npm/node_modules/.bin/npm"\n'
PUBLISH_NPM = "          npm install --global npm@^11.5.1\n"
PATHS_LINE = '      - "scripts/tests/test_application_sdk_release_workflow.py"\n'
for needle in (INSTALL, EXPORT, GUARD, PUBLISH_NPM, PATHS_LINE):
    assert ORIGINAL.count(needle) == 1, needle
assert ORIGINAL.count(CHECK) == 2  # the first run and the second


def rep(text, old, new):
    assert text.count(old) >= 1, old
    return text.replace(old, new, 1)


def drop_second_check(text):
    i = text.rindex(CHECK)
    return text[:i] + text[i + len(CHECK):]


OLD_SINGLE_STEP = None  # filled below: the round-6 form (one run, no install)
start = ORIGINAL.index("        run: |\n          set -euo pipefail\n          echo \"runner's npm")
end = ORIGINAL.index("      - name: Install dependencies")
OLD_SINGLE_STEP = ORIGINAL[:start] + "        run: python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v\n\n" + ORIGINAL[end:]

TEXT_VARIANTS = [
    ("00 as committed", "PASS", lambda t: t),
    ("A1 the wiring installs a different spec (npm@^11.6.0) than the publish job (npm@^11.5.1)", "FAIL", lambda t: rep(t, INSTALL, INSTALL.replace("npm@^11.5.1", "npm@^11.6.0"))),
    ("A2 the publish job's spec changes (npm@^12.0.0), the wiring's stays", "FAIL", lambda t: rep(t, PUBLISH_NPM, PUBLISH_NPM.replace("npm@^11.5.1", "npm@^12.0.0"))),
    ("A3 the second run removed", "FAIL", drop_second_check),
    ("A4 the PATH export removed", "FAIL", lambda t: rep(t, EXPORT, "")),
    ("A5 the install removed", "FAIL", lambda t: rep(t, INSTALL, "")),
    ("A6 the second run placed before the PATH export", "FAIL", lambda t: rep(drop_second_check(t), EXPORT, CHECK + EXPORT)),
    ("A7 the guard removed", "FAIL", lambda t: rep(t, GUARD, "")),
    ("A8 the round-6 form: one run, no install", "FAIL", lambda t: OLD_SINGLE_STEP),
    ("C1 the check's file removed from push.paths", "FAIL", lambda t: rep(t, PATHS_LINE, "")),
    ("C2 push.paths lists the folder instead of the file (scripts/tests-x/**)", "FAIL", lambda t: rep(t, PATHS_LINE, '      - "scripts/tests-x/**"\n')),
]


def make_tree(name, workflow_text, instrument=False, neutralize_structure=False):
    root = scratch / name
    shutil.rmtree(root, ignore_errors=True)
    (root / WORKFLOW).parent.mkdir(parents=True)
    (root / TEST).parent.mkdir(parents=True)
    test_text = (tree / TEST).read_text(encoding="utf-8")
    if instrument:  # scratch only: print which npm each run of the cases uses
        marker = '        npm = shutil.which("npm")\n'
        assert test_text.count(marker) == 1
        test_text = test_text.replace(marker, marker + '        print("npm under test:", npm, subprocess.run([npm, "--version"], capture_output=True, text=True).stdout.strip(), file=__import__("sys").stderr)\n')
    if neutralize_structure:  # scratch only: so the first run passes and the step's own guard (not the structure test) is what is shown
        marker = "    def test_the_check_also_runs_with_the_npm_the_publish_job_installs(self) -> None:\n"
        assert test_text.count(marker) == 1
        test_text = test_text.replace(marker, marker + "        return\n")
    (root / TEST).write_text(test_text, encoding="utf-8")
    for package in PACKAGES:
        (root / package).mkdir()
        shutil.copy(tree / package / "package.json", root / package / "package.json")
    (root / WORKFLOW).write_text(workflow_text, encoding="utf-8")
    return root


results = []
for label, expectation, transform in TEXT_VARIANTS:
    root = make_tree(re.sub(r"[^A-Za-z0-9]+", "-", label.split(" ")[0]), transform(ORIGINAL))
    started = time.time()
    run = subprocess.run(["python3", "-m", "unittest", str(TEST), "-v"], cwd=root, capture_output=True, text=True, timeout=600)
    text = run.stdout + run.stderr
    ran = [l for l in text.splitlines() if l.startswith("Ran ")][-1]
    summary = [l for l in text.splitlines() if l.startswith(("OK", "FAILED"))][-1]
    failed = sorted({m.group(1) for m in re.finditer(r"^(?:FAIL|ERROR): (\w+)", text, re.MULTILINE)})
    verdict = "PASS" if run.returncode == 0 else "FAIL"
    print(f"{label}\n    expected {expectation}; got {verdict} ({'as expected' if verdict == expectation else 'UNEXPECTED'}): {ran}; {summary}; {time.time() - started:.1f}s")
    for name in failed:
        print(f"      failing: {name}")
    results.append((label, expectation, verdict))


def run_step(name, workflow_text, instrument=False, neutralize_structure=False):
    root = make_tree(name, workflow_text, instrument, neutralize_structure)
    runner_temp, home = root / "runner-temp", root / "home"
    runner_temp.mkdir(); home.mkdir()
    probe = subprocess.run(
        ["python3", "-c", "import sys; sys.path.insert(0, 'scripts/tests'); import test_application_sdk_release_workflow as t; print(t.step_run('verify', t.WIRING_STEP), end='')"],
        cwd=root, capture_output=True, text=True,
    )
    assert probe.returncode == 0, probe.stderr
    (root / "wiring-step.sh").write_text(probe.stdout, encoding="utf-8")
    import os
    env = {"PATH": os.environ["PATH"], "HOME": str(home), "RUNNER_TEMP": str(runner_temp), "LANG": "C.UTF-8"}
    started = time.time()
    run = subprocess.run(["bash", "-e", str(root / "wiring-step.sh")], cwd=root, env=env, capture_output=True, text=True, timeout=900)
    return run, time.time() - started


def lines(text, *prefixes):
    return [l for l in text.splitlines() if l.startswith(prefixes)]


print()
for label, expectation, transform, instrument, neutralize in [
    ("S0 the wiring step as committed (the real network: its own npm install)", "PASS", lambda t: t, False, False),
    ("S1 the PATH export removed, the structure test neutralised in the scratch copy: the step's own guard must stop it before the second run", "FAIL", lambda t: rep(t, EXPORT, ""), False, True),
    ("S2 an npm spec no registry resolves (npm@^99.0.0), the structure test neutralised in the scratch copy: the install must stop the step", "FAIL", lambda t: rep(t, INSTALL, INSTALL.replace("npm@^11.5.1", "npm@^99.0.0")), False, True),
    ("S3 as S0, the check instrumented in the scratch copy to print the npm each run of the cases uses", "PASS", lambda t: t, True, False),
]:
    run, seconds = run_step(re.sub(r"[^A-Za-z0-9]+", "-", label.split(" ")[0]), transform(ORIGINAL), instrument, neutralize)
    text = run.stdout + run.stderr
    verdict = "PASS" if run.returncode == 0 else "FAIL"
    ran = lines(text, "Ran ")
    print(f"{label}\n    expected exit {'0' if expectation == 'PASS' else 'non-zero'}; got exit {run.returncode} ({'as expected' if verdict == expectation else 'UNEXPECTED'}); {seconds:.1f}s")
    print("      versions printed:", lines(text, "runner's npm:", "the publish job's npm:"))
    print("      check runs:", ran, "; OK lines:", len(lines(text, "OK")))
    for line in [l for l in text.splitlines() if "npm under test:" in l]:
        print("      ", line[line.index("npm under test:"):].replace(str(scratch), "<scratch>"))
    for line in [l for l in text.splitlines() if l.startswith("OK") or l.startswith("FAILED")]:
        print("       check summary line:", line)
    for line in [l for l in text.splitlines() if "npm error" in l or l.startswith("test:")][:2]:
        print("      ", line[:160])
    if verdict != expectation:
        results.append((label, expectation, verdict))
    else:
        results.append((label, expectation, verdict))

print()
print("SUMMARY:", "all as expected" if all(e == v for _, e, v in results) else "UNEXPECTED RESULTS: " + "; ".join(l for l, e, v in results if e != v))
