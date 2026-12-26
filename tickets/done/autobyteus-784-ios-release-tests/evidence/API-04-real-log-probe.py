"""API-04: real UI-test logs of past failed release jobs through the rerun rule.

usage: python3 -I api04-probe.py <worktree> <folder of downloaded runs> [run id ...]   (no ids: all of RUNS)

For each run's ios-smoke/xcodebuild-test.log: what ios-ui-tests-not-started.py answers, and what the real
ios-simulator-smoke.sh does when Xcode's first run is that log (exit 65). Xcode and the simulator are stand-ins (the ones
of ios_ui_test_rerun_contract.py); a second run, when the smoke asks for one, is scripted to pass or to fail again.
"""
import os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

worktree, downloads = Path(sys.argv[1]), Path(sys.argv[2])
scripts = worktree / "autobyteus-ios" / "scripts"
sys.path.insert(0, str(scripts))
sys.dont_write_bytecode = True
import ios_ui_test_rerun_contract as contract  # the ticket's own stand-ins

RUNS = {  # run id: the test the runner's log shows as never started, or None for a real failure
    "51255367970": "DemoUITests testTheDemoWebViewBlocksTheNetwork",
    "51618791087": "DemoUITests testScanningTheDemoCodeOpensTheDemo",
    "51697565123": "DemoUITests testTheDemoOpensATeamAMemberAndAnOrg",
    "51947344742-a3-first-screen": "DemoUITests testFirstScreen",
    "51998900049-a1": "DemoUITests testTryDemoThenLeaveDemoThenColdLaunch",  # v1.5.21-beta.16, attempt 1
    "51779866862": None,
    "51853474185": None,
}
RUNS = {k: v for k, v in RUNS.items() if not sys.argv[3:] or k in sys.argv[3:]}
bad = []


def smoke(first_log: str, second):
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        app = root / "autobyteus-ios"
        (app / "scripts").mkdir(parents=True)
        for script in contract.SMOKE_SCRIPTS:
            shutil.copy2(scripts / script, app / "scripts" / script)
        contract.write_executable(app / "scripts" / "generate-project.sh", "#!/bin/sh\n")
        contract.write_executable(app / "scripts" / "ios-signing-readiness.sh", "#!/bin/sh\necho ready\n")
        shutil.copytree(worktree / "autobyteus-ios" / "AutoByteusMobileUITests", app / "AutoByteusMobileUITests")
        contract.write_executable(root / "bin" / "xcrun", contract.STAND_IN_XCRUN)
        contract.write_executable(root / "bin" / "xcodebuild", contract.STAND_IN_XCODEBUILD)
        for number, (log, status) in enumerate([(first_log, 65), *([second] if second else [])], start=1):
            (root / f"{number}.log").write_text(log, encoding="utf-8")
            (root / f"{number}.status").write_text(str(status), encoding="utf-8")
        env = dict(os.environ, PATH=f"{root / 'bin'}{os.pathsep}{os.environ['PATH']}", IOS_BUNDLE_ID=contract.BUNDLE,
                   AUTOBYTEUS_FAKE_NODE_PORT="0", STAND_IN_RUNS=str(root), GITHUB_STEP_SUMMARY=str(root / "summary.md"))
        done = subprocess.run([str(app / "scripts" / "ios-simulator-smoke.sh"), str(root / "evidence")], env=env,
                              capture_output=True, text=True)
        calls = (root / "calls").read_text().splitlines()
        summary = (root / "summary.md").read_text() if (root / "summary.md").is_file() else ""
        tail = [l for l in (done.stdout + done.stderr).splitlines() if l.startswith(("Simulator smoke", "Not only", "::warning"))]
        return done.returncode, calls, summary, tail


for run, expected in RUNS.items():
    log_path = downloads / run / "xcodebuild-test.log"
    log = log_path.read_text(encoding="utf-8", errors="replace")
    print(f"\n=== run {run}: {len(log.splitlines())} lines")
    for line in log.splitlines():
        if re.search(r"error: -\[", line):
            print("  log: " + line.split("autobyteus-ios/")[-1][:240])
    answer = subprocess.run([str(scripts / "ios-ui-tests-not-started.py"), str(log_path)], capture_output=True, text=True)
    print(f"  log check: exit {answer.returncode}; names {answer.stdout.split()}; says {answer.stderr.strip()!r}")
    want = [contract.test_id(expected)] if expected else []
    if answer.stdout.split() != want or answer.returncode != (0 if expected else 1):
        bad.append(f"{run}: log check")
    if expected:
        ok = contract.passed(expected)
        again = contract.failed(expected, contract.NO_PROCESS)
        for name, second, green in (("second run passes", (ok, 0), True), ("second run fails", (again, 65), False)):
            status, calls, summary, tail = smoke(log, second)
            print(f"  smoke, {name}: exit {status}; {len(calls)} UI runs; second asked for {calls[1:]}")
            for l in tail:
                print("    " + l[:260])
            print("    job summary: " + summary.strip()[:260])
            if (status == 0) != green or len(calls) != 2 or calls[1].split() != want or expected.split()[1] not in summary:
                bad.append(f"{run}: smoke, {name}")
    else:
        status, calls, summary, tail = smoke(log, None)
        print(f"  smoke: exit {status}; {len(calls)} UI run(s); job summary {summary!r}")
        for l in tail:
            print("    " + l[:260])
        if status == 0 or len(calls) != 1 or summary:
            bad.append(f"{run}: smoke")

print("\nRESULT:", "PASS" if not bad else f"FAIL {bad}")
sys.exit(1 if bad else 0)
