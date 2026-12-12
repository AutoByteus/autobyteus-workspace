#!/bin/bash
# Run from repository root; the test code lives only in a scratch copy of autobyteus-ios.
set -eu
R=/private/tmp/api789
S=$(cd "$(dirname "$0")" && pwd)
if [ "$1" = prepare ]; then
  pnpm --dir autobyteus-web build:mobile-web --demo
  autobyteus-ios/scripts/prepare-demo-web.sh
  cp -R autobyteus-ios "$R/ios"
  xcrun simctl create api789 com.apple.CoreSimulator.SimDeviceType.iPhone-14 com.apple.CoreSimulator.SimRuntime.iOS-26-1 > "$R/udid"
  "$R/ios/scripts/generate-project.sh"
  exit
fi
cd "$R/ios"
dest=$(cat "$R/udid")
args=(-project AutoByteusMobile.xcodeproj -scheme AutoByteusMobile -destination "id=$dest" -derivedDataPath "$R/ios-dd" -jobs 1 -parallel-testing-enabled NO IOS_BUNDLE_ID=org.autobyteus.mobile IOS_SHARE_EXTENSION_BUNDLE_ID=org.autobyteus.mobile.share)
if [ "$1" = build ]; then
  python3 - "$S/api-12-ios.swift" <<'PY'
import sys,pathlib
p=pathlib.Path("AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift")
s=p.read_text()
p.write_text(s[:s.index('override func setUp')]+'override func setUp() { continueAfterFailure = false }\n'+open(sys.argv[1]).read()+s[s.index('    private struct Stack'):])
PY
  xcodebuild "${args[@]}" build-for-testing
else
  env TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_INFO="$R/ios-node/stack-info.json" TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_SECRETS="$R/ios-node/secrets.json" \
    xcodebuild "${args[@]}" -resultBundlePath "$R/$1.xcresult" "-only-testing:AutoByteusMobileUITests/ApplicationsRealNodeUITests/$2" test-without-building
fi
