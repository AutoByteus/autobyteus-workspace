#!/usr/bin/env bash
# API-05: the whole smoke UI suite once, then each of its ten tests alone on the same simulator (what a second run meets).
# usage: api05-alone.sh <worktree> <new scratch dir> <out dir for logs>
set -uo pipefail
worktree="$1"; scratch="$2"; out="$3"
T="$worktree/tickets/in-progress/autobyteus-784-ios-release-tests"
row() { echo "| $(date +%H:%M) | API-05 | $1 | $2 |" >>"$T/api-e2e-test-progress.md"; }
mkdir -p "$scratch" "$out"
cp -R "$worktree/autobyteus-ios" "$scratch/autobyteus-ios"
app="$scratch/autobyteus-ios"
"$app/scripts/generate-project.sh" >"$out/generate.log" 2>&1 || { echo "generate failed"; exit 1; }
UDID="$(xcrun simctl create ab784-e2e com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-26-1)" || exit 1
echo "$UDID" >"$out/udid"
python3 "$app/scripts/fake-mobile-server.py" --port 29877 --added-phone-name "Home Mac" >"$out/fake-node.log" 2>&1 &
server=$!
trap 'kill "$server" >/dev/null 2>&1; xcrun simctl shutdown "$UDID" >/dev/null 2>&1; xcrun simctl delete "$UDID"' EXIT
"$app/scripts/boot-ios-simulator.sh" "$UDID" >"$out/boot.log" 2>&1 || { echo "boot failed"; exit 1; }
args=(-project "$app/AutoByteusMobile.xcodeproj" -scheme AutoByteusMobile -destination "platform=iOS Simulator,id=$UDID" -derivedDataPath "$scratch/dd")
settings=(IOS_BUNDLE_ID=org.autobyteus.mobile IOS_SHARE_EXTENSION_BUNDLE_ID=org.autobyteus.mobile.share MARKETING_VERSION=0.1.0 CURRENT_PROJECT_VERSION=1 AUTOBYTEUS_TEST_NODE_URL=http://127.0.0.1:29877/mobile AUTOBYTEUS_SMOKE_TESTS_REQUIRED=1)
row Started "simulator $UDID; build"
xcodebuild "${args[@]}" "${settings[@]}" build-for-testing >"$out/build.log" 2>&1 || { echo "build failed"; tail -30 "$out/build.log"; exit 1; }
xcodebuild "${args[@]}" -only-testing:AutoByteusMobileUITests -skip-testing:AutoByteusMobileUITests/DemoIPadUITests \
  -skip-testing:AutoByteusMobileUITests/NativeMediaPlayerUITests -skip-testing:AutoByteusMobileUITests/ApplicationsRealNodeUITests \
  -skip-testing:AutoByteusMobileUITests/NativeMediaRealNodeUITests -skip-testing:AutoByteusMobileUITests/NativeVideoRealNodeUITests \
  "${settings[@]}" test-without-building >"$out/suite.log" 2>&1
status=$?
summary="whole suite: exit $status; $(grep -E 'Executed [0-9]+ tests?,' "$out/suite.log" | tail -1 | sed 's/^[[:space:]]*//')"
echo "$summary"; row Checkpoint "$summary"
failed=0
for t in DemoUITests/testAKeptShareIsUsedOnce DemoUITests/testFirstScreen DemoUITests/testScanningTheDemoCodeOpensTheDemo \
  DemoUITests/testTheDemoLinkOpensTheDemo DemoUITests/testTheDemoOpensATeamAMemberAndAnOrg DemoUITests/testTheDemoWebViewBlocksTheNetwork \
  DemoUITests/testTryDemoThenLeaveDemoThenColdLaunch AutoByteusMobileUITests/testFakeNodeOpensAndRestoresWithFakeMobileMarker \
  AutoByteusMobileUITests/testUnreachableNodeShowsNativeDiagnosticWhenSmokeEnvironmentIsPresent \
  AddedNodeUITests/testOffersTheComputerConnectsOnTapAndOffersItAboveSavedNodes; do
  log="$out/alone-${t##*/}.log"
  xcodebuild "${args[@]}" "-only-testing:AutoByteusMobileUITests/$t" "${settings[@]}" test-without-building >"$log" 2>&1
  status=$?
  line="$(grep -E 'Executed [0-9]+ tests?,' "$log" | tail -1 | sed 's/^[[:space:]]*//')"
  echo "alone $t: exit $status; $line"; row Checkpoint "alone $t: exit $status"
  [[ $status -eq 0 && "$line" == "Executed 1 test, with 0 failures"* ]] || failed=$((failed + 1))
done
echo "tests that did not pass alone: $failed"; row Completed "tests that did not pass alone: $failed of 10"
