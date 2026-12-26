"""Plant one fault at a time in a copy of what the release contract check reads; the check must go red for each.

usage: mutate-contract.py <worktree>
"""
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

WORKTREE = Path(sys.argv[1])
CHECKER = "autobyteus-ios/scripts/ios-ui-tests-not-started.py"
SMOKE = "autobyteus-ios/scripts/ios-simulator-smoke.sh"
WORKFLOW = ".github/workflows/release-ios.yml"
BOOT_LINE = 'autobyteus-ios/scripts/boot-ios-simulator.sh "$IOS_SIMULATOR_UDID" 2>&1 | tee "$BUILD_DIR/boot-simulator.log"'

FAULTS = {
    "log check takes any failure for a launch failure": [(CHECKER, "not not_started.match(messages[0])", "False")],
    "log check reads only a test's first error": [(CHECKER, "len(messages) != 1", "len(messages) == 0")],
    "log check ignores a test with no result": [(CHECKER, 'result == "started"', 'result == "never"')],
    "smoke takes a second run without the test as passed": [
        (SMOKE, 'if ! grep -qF "Test Case', 'if false && ! grep -qF "Test Case')],
    "smoke leaves the job summary empty": [(SMOKE, '>>"$GITHUB_STEP_SUMMARY"', ">/dev/null")],
    "smoke runs every UI test again": [
        (SMOKE, '"${SECOND_TESTS[@]}" || second_status', '-only-testing:AutoByteusMobileUITests || second_status')],
    "smoke stays green after a failed second run": [(SMOKE, 'exit "$second_status"', "true")],
    "smoke exits green when it may not rerun": [(SMOKE, 'exit "$ui_status"\n  fi', "exit 0\n  fi")],
    "workflow boots after the core tests": [(WORKFLOW, BOOT_LINE, "true")],
}


def run(item):
    name, changes = item
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        shutil.copytree(WORKTREE / ".github", root / ".github")
        shutil.copytree(
            WORKTREE / "autobyteus-ios", root / "autobyteus-ios",
            ignore=shutil.ignore_patterns("DemoWeb", "build", "dd", "*.xcodeproj", "__pycache__"),
        )
        for path, old, new in changes:
            target = root / path
            text = target.read_text()
            if old not in text:
                return name, f"FAULT NOT PLANTED: {old!r} is not in {path}"
            target.write_text(text.replace(old, new, 1))
        done = subprocess.run(
            [sys.executable, "-B", str(root / "autobyteus-ios/scripts/ios-release-contract-check.py"), "--repo-root", str(root)],
            capture_output=True, text=True,
        )
        lines = [line for line in done.stderr.splitlines() if line.startswith(("error:", "::error::"))]
        first = lines[0] if lines else (done.stderr.strip().splitlines() or ["(no message)"])[-1]
        verdict = "RED" if done.returncode != 0 else "GREEN (the fault was not caught)"
        return name, f"{verdict}: {first.replace(folder, '<copy>')[:230]}"


with ThreadPoolExecutor(max_workers=3) as pool:
    for name, outcome in pool.map(run, FAULTS.items()):
        print(f"- {name} -> {outcome}")
