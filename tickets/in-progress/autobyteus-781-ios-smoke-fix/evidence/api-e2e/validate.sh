#!/bin/bash
# Temporary (autobyteus-781 SR-017 API/E2E): Release iOS job "Build And Test iOS App" from a fresh clone of the fix commit,
# steps in the job's order; then AC-S2 (a throwaway ZzzRealNodeUITests, removed after).
set -uo pipefail
R=/private/tmp/api781-rel; C=$R/clone-fix; L=$R/logs-fix; B=$R/ios-build; mkdir -p $L $B $R/tmp
UDID=$(cat $R/sim-udid.txt)
export TMPDIR=$R/tmp IOS_BUNDLE_ID=org.autobyteus.mobile IOS_SHARE_EXTENSION_BUNDLE_ID=org.autobyteus.mobile.share MARKETING_VERSION=1.5.16 CURRENT_PROJECT_VERSION=1 IOS_SIMULATOR_NAME="api781rel iPhone 17" IOS_APP_SCHEME=AutoByteusMobile
IOS_SIMULATOR_DESTINATION="platform=iOS Simulator,id=$UDID"
step() { echo "== $(date '+%H:%M:%S') $1"; }
step clone; git clone -q --no-local /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-ios-smoke $C && git -C $C checkout -q 123da58dc4 && git -C $C log --oneline -1 || exit 10
cd $C
step install; pnpm install --frozen-lockfile > $L/install.log 2>&1; echo "install exit $?"
step icon-check; pnpm --dir autobyteus-web ios-icon:check > $L/icon-check.log 2>&1; echo "icon-check exit $?"
step demo-build; autobyteus-ios/scripts/prepare-demo-web.sh --build > $L/demo-build.log 2>&1; echo "demo-build exit $?"
step contract-check; autobyteus-ios/scripts/ios-release-contract-check.py > $L/contract-check.log 2>&1; echo "contract-check exit $?"
step generate; autobyteus-ios/scripts/generate-project.sh > $L/generate.log 2>&1; echo "generate exit $?"
step build; xcodebuild -project autobyteus-ios/AutoByteusMobile.xcodeproj -scheme "$IOS_APP_SCHEME" -destination "$IOS_SIMULATOR_DESTINATION" IOS_BUNDLE_ID="$IOS_BUNDLE_ID" IOS_SHARE_EXTENSION_BUNDLE_ID="$IOS_SHARE_EXTENSION_BUNDLE_ID" MARKETING_VERSION="$MARKETING_VERSION" CURRENT_PROJECT_VERSION="$CURRENT_PROJECT_VERSION" build > $L/xcodebuild-simulator-build.log 2>&1; echo "build exit $?"
step core-tests; rm -rf $B/AutoByteusMobileCoreTests.xcresult; xcodebuild -project autobyteus-ios/AutoByteusMobile.xcodeproj -scheme "$IOS_APP_SCHEME" -destination "$IOS_SIMULATOR_DESTINATION" -resultBundlePath $B/AutoByteusMobileCoreTests.xcresult -only-testing:AutoByteusMobileCoreTests -only-testing:AutoByteusMobileAppHostedTests IOS_BUNDLE_ID="$IOS_BUNDLE_ID" IOS_SHARE_EXTENSION_BUNDLE_ID="$IOS_SHARE_EXTENSION_BUNDLE_ID" MARKETING_VERSION="$MARKETING_VERSION" CURRENT_PROJECT_VERSION="$CURRENT_PROJECT_VERSION" test > $L/xcodebuild-core-tests.log 2>&1; echo "core-tests exit $?"
step smoke-AC-S1; autobyteus-ios/scripts/ios-simulator-smoke.sh $R/smoke-ac-s1 > $L/smoke-ac-s1.log 2>&1; echo "smoke-AC-S1 exit $?"
step add-zzz; cat > autobyteus-ios/AutoByteusMobileUITests/ZzzRealNodeUITests.swift <<'SWIFT'
import XCTest

/// Throwaway (autobyteus-781 SR-017 API/E2E, AC-S2): a real-node class the smoke must leave out by its suffix. Not committed.
final class ZzzRealNodeUITests: XCTestCase {
    func testNeedsARealNode() throws {
        throw XCTSkip("AC-S2 throwaway: needs a real node")
    }
}
SWIFT
git status --short
step smoke-AC-S2; autobyteus-ios/scripts/ios-simulator-smoke.sh $R/smoke-ac-s2 > $L/smoke-ac-s2.log 2>&1; echo "smoke-AC-S2 exit $?"
step remove-zzz; rm -f autobyteus-ios/AutoByteusMobileUITests/ZzzRealNodeUITests.swift; git status --short; echo "clean: $(git status --porcelain | grep -c Zzz)"
step done
