"""autobyteus-784: the smoke runs a UI test a second time only when XCTest never got the app started for it.

Part of the release contract check, which runs before the workflow builds anything. Two checks: sample logs against
ios-ui-tests-not-started.py, and the real smoke script run with stand-ins for Xcode and the simulator, for what a second
run may and may not turn green.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

BUNDLE = "org.autobyteus.mobile"
# XCTest's lines and messages, as a release run's log has them.
SOURCE = "/Users/runner/work/autobyteus/autobyteus-ios/AutoByteusMobileUITests/DemoUITests.swift:140"
NOT_TERMINATED = f"Failed to terminate {BUNDLE}:27399: Failed to terminate {BUNDLE}:0"
NO_PROCESS = f"Application '{BUNDLE}' does not have a process ID"
ASSERTION = "XCTAssertTrue failed"
MARKER = "AutoByteusMobileUITests testFakeNodeOpensAndRestoresWithFakeMobileMarker"
UNREACHABLE = "AutoByteusMobileUITests testUnreachableNodeShowsNativeDiagnosticWhenSmokeEnvironmentIsPresent"
FIRST_SCREEN = "DemoUITests testFirstScreen"
OFFER = "AddedNodeUITests testOffersTheComputerConnectsOnTapAndOffersItAboveSavedNodes"


def case_name(test: str) -> str:
    return f"-[AutoByteusMobileUITests.{test}]"


def test_id(test: str) -> str:
    """`Class method` as `-only-testing:` takes it."""
    return "AutoByteusMobileUITests/" + test.replace(" ", "/")


def ran(test: str, result: str | None, *errors: str) -> str:
    """What XCTest writes for one test (`Class method`); `result` None: the run ended inside it."""
    lines = [f"Test Case '{case_name(test)}' started."]
    lines += [f"{SOURCE}: error: {case_name(test)} : {error}" for error in errors]
    if result:
        lines.append(f"Test Case '{case_name(test)}' {result} (74.675 seconds).")
    return "\n".join(lines) + "\n"


def passed(test: str) -> str:
    return ran(test, "passed")


def failed(test: str, *errors: str) -> str:
    return ran(test, "failed", *errors)


# (what the log holds, the log, the tests to run again; [] for none)
LOG_CASES = (
    ("only launch failures",
     passed(UNREACHABLE) + failed(MARKER, NOT_TERMINATED) + failed(FIRST_SCREEN, NO_PROCESS),
     [test_id(MARKER), test_id(FIRST_SCREEN)]),
    ("a launch failure beside an assertion failure", failed(FIRST_SCREEN, NO_PROCESS) + failed(OFFER, ASSERTION), []),
    ("one test with both", failed(FIRST_SCREEN, NOT_TERMINATED, ASSERTION), []),
    ("an assertion failure", passed(FIRST_SCREEN) + failed(OFFER, ASSERTION), []),
    ("an app that ended under the test",
     failed(FIRST_SCREEN, f"Failed to get matching snapshot: Application '{BUNDLE}' is not running"), []),
    ("a test runner that crashed",
     ran(FIRST_SCREEN, None)
     + "Restarting after unexpected exit, crash, or test timeout in DemoUITests.testFirstScreen()\n"
     + failed(OFFER, NO_PROCESS), []),
    ("a test with no result", failed(MARKER, NO_PROCESS) + ran(FIRST_SCREEN, None), []),
    ("a run in which no test started", "Testing failed:\n\tUnable to boot the Simulator.\n** TEST FAILED **\n", []),
    ("a runner failure beside a launch failure",
     failed(FIRST_SCREEN, NO_PROCESS) + "AutoByteusMobileUITests-Runner encountered an error\n", []),
    ("another app that could not be ended",
     failed(FIRST_SCREEN, "Failed to terminate com.apple.Preferences:1"), []),
)

FIRST_RUN_LAUNCH_FAILURES = passed(UNREACHABLE) + failed(MARKER, NO_PROCESS) + failed(FIRST_SCREEN, NOT_TERMINATED)
NOT_STARTED = (test_id(MARKER), test_id(FIRST_SCREEN))
# (the case, xcodebuild's log and exit status for each run it may make, the runs it must make, green)
SMOKE_CASES = (
    ("a run that passes", ((passed(MARKER) + passed(UNREACHABLE), 0),), 1, True),
    ("an assertion failure",
     ((passed(MARKER) + passed(UNREACHABLE) + failed(OFFER, ASSERTION), 65),), 1, False),
    ("a second run that passes",
     ((FIRST_RUN_LAUNCH_FAILURES, 65), (passed(MARKER) + passed(FIRST_SCREEN), 0)), 2, True),
    ("a second run that fails",
     ((FIRST_RUN_LAUNCH_FAILURES, 65), (passed(MARKER) + failed(FIRST_SCREEN, NO_PROCESS), 65)), 2, False),
    ("a second run that skips a test",
     ((FIRST_RUN_LAUNCH_FAILURES, 65), (passed(MARKER) + ran(FIRST_SCREEN, "skipped"), 0)), 2, False),
    ("a second run that misses a test", ((FIRST_RUN_LAUNCH_FAILURES, 65), (passed(MARKER), 0)), 2, False),
    ("a second run that fails after its tests passed",
     ((FIRST_RUN_LAUNCH_FAILURES, 65), (passed(MARKER) + passed(FIRST_SCREEN), 65)), 2, False),
)

# The smoke's own scripts run as they are; what they ask of Xcode and the simulator is answered here.
SMOKE_SCRIPTS = (
    "ios-simulator-smoke.sh",
    "ios-ui-tests-not-started.py",
    "boot-ios-simulator.sh",
    "select-ios-simulator.py",
    "fake-mobile-server.py",
)
DEVICES = '{"devices":{"com.apple.CoreSimulator.SimRuntime.iOS-27-2":[{"name":"iPhone 17","udid":"U","state":"Booted"}]}}'
STAND_IN_XCRUN = f"""#!/bin/sh
case "$*" in *show-sdk-version*) echo 27.2;; *"simctl list"*) echo '{DEVICES}';; *simctl*) :;; *) exit 2;; esac
"""
# Writes the next run's log and exits with its status; keeps which tests each run was asked for.
STAND_IN_XCODEBUILD = f"""#!{sys.executable}
import os, sys
folder = os.environ["STAND_IN_RUNS"]
with open(os.path.join(folder, "calls"), "a") as calls:
    print(*[a.removeprefix("-only-testing:") for a in sys.argv if a.startswith("-only-testing:")], file=calls)
with open(os.path.join(folder, "calls")) as calls:
    run = len(calls.readlines())
with open(os.path.join(folder, f"{{run}}.log")) as log:
    sys.stdout.write(log.read())
with open(os.path.join(folder, f"{{run}}.status")) as status:
    sys.exit(int(status.read()))
"""


def write_executable(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    path.chmod(0o755)


def check_log_cases(checker: Path, fail) -> None:
    with tempfile.TemporaryDirectory() as folder:
        log = Path(folder) / "xcodebuild-test.log"
        for name, text, expected in LOG_CASES:
            log.write_text(text, encoding="utf-8")
            completed = subprocess.run(
                [str(checker), str(log)], env={**os.environ, "IOS_BUNDLE_ID": BUNDLE},
                capture_output=True, text=True, check=False,
            )
            found = completed.stdout.split()
            if completed.returncode != (0 if expected else 1) or found != expected:
                fail(f"{checker}: for {name} it must answer {expected}; got exit {completed.returncode}, {found} "
                     f"{completed.stderr.strip()}")


def check_smoke_case(scripts: Path, name: str, runs, expected_runs: int, green: bool, fail) -> None:
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        app = root / "autobyteus-ios"
        for script in SMOKE_SCRIPTS:
            (app / "scripts").mkdir(parents=True, exist_ok=True)
            shutil.copy2(scripts / script, app / "scripts" / script)
        write_executable(app / "scripts" / "generate-project.sh", "#!/bin/sh\n")
        write_executable(app / "scripts" / "ios-signing-readiness.sh", "#!/bin/sh\necho ready\n")
        (app / "AutoByteusMobileUITests").mkdir()
        (app / "AutoByteusMobileUITests" / "Some.swift").write_text("final class SomeRealNodeUITests: XCTestCase {}\n")
        write_executable(root / "bin" / "xcrun", STAND_IN_XCRUN)
        write_executable(root / "bin" / "xcodebuild", STAND_IN_XCODEBUILD)
        for number, (log, status) in enumerate(runs, start=1):
            (root / f"{number}.log").write_text(log, encoding="utf-8")
            (root / f"{number}.status").write_text(str(status), encoding="utf-8")
        env = {key: value for key, value in os.environ.items()
               if key not in ("IOS_SIMULATOR_NAME", "MARKETING_VERSION", "CURRENT_PROJECT_VERSION")}
        env.update({
            "PATH": f"{root / 'bin'}{os.pathsep}{env.get('PATH', '')}",
            "IOS_BUNDLE_ID": BUNDLE,
            "AUTOBYTEUS_FAKE_NODE_PORT": "0",
            "STAND_IN_RUNS": str(root),
            # Not the workflow's own summary: what these runs say belongs to the check.
            "GITHUB_STEP_SUMMARY": str(root / "step-summary.md"),
        })
        evidence = root / "evidence"
        completed = subprocess.run(
            [str(app / "scripts" / "ios-simulator-smoke.sh"), str(evidence)],
            env=env, capture_output=True, text=True, check=False,
        )
        output = completed.stdout + completed.stderr
        smoke = scripts / "ios-simulator-smoke.sh"
        if (completed.returncode == 0) != green:
            fail(f"{smoke}: {name} must be {'green' if green else 'red'}; exit {completed.returncode}:\n{output}")
        calls = (root / "calls").read_text(encoding="utf-8").splitlines() if (root / "calls").is_file() else []
        if len(calls) != expected_runs:
            fail(f"{smoke}: {name} must run the UI tests {expected_runs} time(s); ran {len(calls)}:\n{output}")
        summary_path = root / "step-summary.md"
        summary = summary_path.read_text(encoding="utf-8") if summary_path.is_file() else ""
        if expected_runs == 1:
            if summary:
                fail(f"{smoke}: {name} must report no second run; the job summary says:\n{summary}")
            return
        if tuple(calls[1].split()) != NOT_STARTED:
            fail(f"{smoke}: {name} must run only {NOT_STARTED} again; asked for {calls[1]!r}.")
        kept = (evidence / "summary.txt").read_text(encoding="utf-8")
        for test, message in zip(NOT_STARTED, (NO_PROCESS, NOT_TERMINATED)):
            for where, text in (("job summary", summary), ("summary.txt", kept)):
                if not any(test in line and message in line for line in text.splitlines()):
                    fail(f"{smoke}: {name} must name {test} and why it ran again in the {where}; it holds:\n{text}")


def check_ui_test_rerun(repo_root: Path, fail) -> None:
    scripts = repo_root / "autobyteus-ios" / "scripts"
    check_log_cases(scripts / "ios-ui-tests-not-started.py", fail)
    for name, runs, expected_runs, green in SMOKE_CASES:
        check_smoke_case(scripts, name, runs, expected_runs, green, fail)
