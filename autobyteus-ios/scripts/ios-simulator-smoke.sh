#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EVIDENCE_DIR="${1:-$ROOT_DIR/build/simulator-smoke-evidence}"
PORT="${AUTOBYTEUS_FAKE_NODE_PORT:-29876}"
FAKE_NODE_URL="http://127.0.0.1:$PORT/mobile"
IOS_BUNDLE_ID="${IOS_BUNDLE_ID:-org.autobyteus.mobile}"
IOS_SHARE_EXTENSION_BUNDLE_ID="${IOS_SHARE_EXTENSION_BUNDLE_ID:-org.autobyteus.mobile.share}"
MARKETING_VERSION="${MARKETING_VERSION:-0.1.0}"
CURRENT_PROJECT_VERSION="${CURRENT_PROJECT_VERSION:-1}"
# Every UI test runs on the iPhone simulator and none may skip, except `DemoIPadUITests` (iPad layout, autobyteus-279),
# which needs an iPad destination: `xcodebuild … -only-testing:AutoByteusMobileUITests/DemoIPadUITests test`, and
# `NativeMediaPlayerUITests` (autobyteus-574), which needs the fake node started with a video (its file says how), and
# every class whose name ends in `RealNodeUITests`, which needs a real node (its file says how): the smoke leaves those
# out by that suffix, read from the class declarations, so a new real-node UI test class must be named that way.
#
# A UI test runs a second time, once, only when XCTest never got the app started for it and nothing else failed
# (ios-ui-tests-not-started.py). The second run's log, result bundle and summary lines are kept beside the first's.
mkdir -p "$EVIDENCE_DIR"

if [[ ! "$MARKETING_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Simulator smoke requires MARKETING_VERSION to be MAJOR.MINOR.PATCH digits only; received '$MARKETING_VERSION'." >&2
  exit 64
fi
if [[ ! "$CURRENT_PROJECT_VERSION" =~ ^[0-9]+$ ]]; then
  echo "Simulator smoke requires CURRENT_PROJECT_VERSION to be numeric only; received '$CURRENT_PROJECT_VERSION'." >&2
  exit 64
fi

export IOS_BUNDLE_ID IOS_SHARE_EXTENSION_BUNDLE_ID MARKETING_VERSION CURRENT_PROJECT_VERSION
"$ROOT_DIR/scripts/generate-project.sh"
python3 "$ROOT_DIR/scripts/fake-mobile-server.py" --port "$PORT" --added-phone-name "Home Mac" >"$EVIDENCE_DIR/fake-mobile-server.log" 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" >/dev/null 2>&1 || true' EXIT
sleep 1

# The device: IOS_SIMULATOR_NAME (default iPhone 17) on the newest runtime the selected Xcode can run.
UDID="$("$ROOT_DIR/scripts/select-ios-simulator.py")"
"$ROOT_DIR/scripts/boot-ios-simulator.sh" "$UDID"

# The UI tests left out: the two fixed ones above, and every class declared with the `RealNodeUITests` suffix.
SKIP_ARGS=(
  -skip-testing:AutoByteusMobileUITests/DemoIPadUITests
  -skip-testing:AutoByteusMobileUITests/NativeMediaPlayerUITests
)
REAL_NODE_CLASSES=""
while IFS= read -r class_name; do
  SKIP_ARGS+=("-skip-testing:AutoByteusMobileUITests/$class_name")
  REAL_NODE_CLASSES="$REAL_NODE_CLASSES $class_name"
done < <(sed -nE 's/^[[:space:]]*(final[[:space:]]+)?class[[:space:]]+([A-Za-z0-9_]+RealNodeUITests)([^A-Za-z0-9_].*)?$/\2/p' \
  "$ROOT_DIR"/AutoByteusMobileUITests/*.swift | sort -u)
echo "Simulator smoke leaves out the real-node UI test classes:${REAL_NODE_CLASSES:- none}"

# One run of UI tests: `run_ui_tests <result bundle> <log> <the tests, as xcodebuild options>`.
run_ui_tests() {
  local result_bundle="$1" log="$2"
  shift 2
  rm -rf "$result_bundle"
  xcodebuild \
    -project "$ROOT_DIR/AutoByteusMobile.xcodeproj" \
    -scheme AutoByteusMobile \
    -destination "platform=iOS Simulator,id=$UDID" \
    -resultBundlePath "$result_bundle" \
    "$@" \
    IOS_BUNDLE_ID="$IOS_BUNDLE_ID" \
    IOS_SHARE_EXTENSION_BUNDLE_ID="$IOS_SHARE_EXTENSION_BUNDLE_ID" \
    MARKETING_VERSION="$MARKETING_VERSION" \
    CURRENT_PROJECT_VERSION="$CURRENT_PROJECT_VERSION" \
    AUTOBYTEUS_TEST_NODE_URL="$FAKE_NODE_URL" \
    AUTOBYTEUS_SMOKE_TESTS_REQUIRED=1 \
    test | tee "$log"
}

# Says it where a reader of the run looks: its annotations, the job's summary and summary.txt.
report() {
  echo "::warning::$1"
  if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then echo "- $1" >>"$GITHUB_STEP_SUMMARY"; fi
  echo "$1" >>"$EVIDENCE_DIR/summary.txt"
}

# `Target/Class/test` as XCTest writes it in its log: `-[Target.Class test]`.
log_name() {
  local target_and_class="${1%/*}"
  echo "-[${target_and_class/\//.} ${1##*/}]"
}

rm -f "$EVIDENCE_DIR/summary.txt"
FIRST_LOG="$EVIDENCE_DIR/xcodebuild-test.log"
LOGS=("$FIRST_LOG")
ui_status=0
run_ui_tests "$EVIDENCE_DIR/AutoByteusMobile.xcresult" "$FIRST_LOG" \
  -only-testing:AutoByteusMobileUITests "${SKIP_ARGS[@]}" || ui_status=$?

if [[ "$ui_status" -ne 0 ]]; then
  if ! NOT_STARTED="$("$ROOT_DIR/scripts/ios-ui-tests-not-started.py" "$FIRST_LOG")"; then
    echo "Simulator smoke failed: the UI tests are not run again." >&2
    exit "$ui_status"
  fi
  SECOND_LOG="$EVIDENCE_DIR/xcodebuild-test-second-run.log"
  SECOND_TESTS=()
  while IFS= read -r test_id; do
    SECOND_TESTS+=("-only-testing:$test_id")
    message="$(grep -F -m1 "error: $(log_name "$test_id") : " "$FIRST_LOG" | sed 's/.*] : //')"
    report "UI test $test_id runs a second time: XCTest did not start the app for it: $message"
  done <<<"$NOT_STARTED"
  LOGS+=("$SECOND_LOG")
  second_status=0
  run_ui_tests "$EVIDENCE_DIR/AutoByteusMobile-second-run.xcresult" "$SECOND_LOG" "${SECOND_TESTS[@]}" || second_status=$?
  if [[ "$second_status" -ne 0 ]]; then
    echo "Simulator smoke failed: the second run of the UI tests failed." >&2
    exit "$second_status"
  fi
  while IFS= read -r test_id; do
    if ! grep -qF "Test Case '$(log_name "$test_id")' passed" "$SECOND_LOG"; then
      echo "Simulator smoke failed: UI test $test_id did not pass in its second run." >&2
      exit 3
    fi
  done <<<"$NOT_STARTED"
fi

if grep -Eq 'Test skipped|with [1-9][0-9]* tests skipped' "${LOGS[@]}"; then
  echo "Simulator smoke failed: UI smoke tests were skipped." >&2
  exit 2
fi
for test_name in testFakeNodeOpensAndRestoresWithFakeMobileMarker testUnreachableNodeShowsNativeDiagnosticWhenSmokeEnvironmentIsPresent; do
  if ! grep -Eq "Test Case .*${test_name}.* passed" "${LOGS[@]}"; then
    echo "Simulator smoke failed: expected UI test ${test_name} did not pass." >&2
    exit 3
  fi
done
if ! grep -q 'AUTOBYTEUS_FAKE_MOBILE_READY' "$EVIDENCE_DIR/fake-mobile-server.log" "${LOGS[@]}" 2>/dev/null; then
  # The marker assertion lives inside the result bundle screenshot/evaluation. This note keeps the
  # text log honest without requiring WebKit accessibility text to be logged by xcodebuild.
  echo "Fake mobile marker assertion executed by UI test; marker text may only appear in xcresult attachments." > "$EVIDENCE_DIR/fake-mobile-marker-note.txt"
fi

"$ROOT_DIR/scripts/ios-signing-readiness.sh" "$EVIDENCE_DIR/signing-readiness" | tee "$EVIDENCE_DIR/signing-readiness.log"
cat >> "$EVIDENCE_DIR/summary.txt" <<SUMMARY
Simulator UDID: $UDID
Fake node URL: $FAKE_NODE_URL
App bundle ID: $IOS_BUNDLE_ID
Share extension bundle ID: $IOS_SHARE_EXTENSION_BUNDLE_ID
iOS marketing version: $MARKETING_VERSION
iOS build number: $CURRENT_PROJECT_VERSION
Smoke UI tests: executed and passed without skips
Expected fake marker: AUTOBYTEUS_FAKE_MOBILE_READY
Xcode result bundle: $EVIDENCE_DIR/AutoByteusMobile.xcresult
Test log: $EVIDENCE_DIR/xcodebuild-test.log
Signing readiness: $EVIDENCE_DIR/signing-readiness/ios-signing-readiness.txt
SUMMARY
cat "$EVIDENCE_DIR/summary.txt"
