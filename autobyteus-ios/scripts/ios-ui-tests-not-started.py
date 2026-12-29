#!/usr/bin/env python3
"""Which UI tests of an `xcodebuild test` log XCTest never got the app started for (autobyteus-784).

To start the app, XCTest first ends the one the previous test left running. On a slow simulator either step can fail, and
the test ends before it has looked at the app: it has no result about the app, so the smoke may run it once more.

usage: ios-ui-tests-not-started.py <log>

Exit 0 and one `Target/Class/test` per line: every failure in the log is such a launch, and these are its tests.
Exit 1 and one line on stderr saying what else the log holds. Whatever is not recognized is something else.

The app is IOS_BUNDLE_ID (default org.autobyteus.mobile).
"""
from __future__ import annotations

import os
import re
import sys
from pathlib import Path

RESULT = re.compile(r"Test Case '-\[(\S+) (\S+)\]' (started|passed|failed|skipped)")
ERROR = re.compile(r"error: -\[(\S+) (\S+)\] : (.*)")
# What xcodebuild writes when the test runner itself failed, not a test.
RUNNER_FAILURES = ("encountered an error", "Restarting after unexpected exit")


def test_id(test: tuple[str, str]) -> str:
    """`Target.Class`, `method` as `-only-testing:` takes them."""
    return f"{test[0].replace('.', '/', 1)}/{test[1]}"


def judge(log: str, bundle_id: str) -> tuple[list[str], str]:
    """(the tests XCTest never got started, "") or ([], what else the log holds)."""
    for sign in RUNNER_FAILURES:
        if sign in log:
            return [], f"the log says '{sign}'"
    results: dict[tuple[str, str], str] = {}
    errors: dict[tuple[str, str], list[str]] = {}
    for line in log.splitlines():
        if found := RESULT.search(line):
            results[(found.group(1), found.group(2))] = found.group(3)
        if found := ERROR.search(line):
            errors.setdefault((found.group(1), found.group(2)), []).append(found.group(3).strip())

    for test, result in results.items():
        if result == "started":
            return [], f"{test_id(test)} started and has no result"
    failed = [test for test, result in results.items() if result == "failed"]
    if not failed:
        return [], "no test failed"
    for test in errors:
        if test not in failed:
            return [], f"{test_id(test)} has an error and no failed result"

    app = re.escape(bundle_id)
    # XCTest's own two messages: ending the previous app timed out, or the started app never got a process.
    not_started = re.compile(rf"Failed to terminate {app}(:|\s|$)|Application '{app}' does not have a process ID$")
    for test in failed:
        messages = errors.get(test, [])
        if len(messages) != 1:
            return [], f"{test_id(test)} failed with {len(messages)} errors"
        if not not_started.match(messages[0]):
            return [], f"{test_id(test)} failed: {messages[0][:300]}"
    return [test_id(test) for test in failed], ""


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: ios-ui-tests-not-started.py <log>", file=sys.stderr)
        return 1
    try:
        log = Path(sys.argv[1]).read_text(encoding="utf-8", errors="replace")
    except OSError as error:
        print(f"cannot read the log: {error}", file=sys.stderr)
        return 1
    tests, other = judge(log, os.environ.get("IOS_BUNDLE_ID") or "org.autobyteus.mobile")
    if other:
        print(f"Not only launches XCTest could not do: {other}", file=sys.stderr)
        return 1
    print("\n".join(tests))
    return 0


if __name__ == "__main__":
    sys.exit(main())
