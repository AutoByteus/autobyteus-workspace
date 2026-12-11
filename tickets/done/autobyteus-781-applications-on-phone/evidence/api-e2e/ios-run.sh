#!/bin/bash
# Temporary (autobyteus-781 API/E2E, API-10/API-12): runs test methods of ApplicationsRealNodeUITests on my own simulator
# against the node of native-apps-node.mjs, with a screen recording. Usage:
#   ios-run.sh <label> <iphone|ipad> <stack root> <method>...    (build first: ios-run.sh build <iphone|ipad>)
# Output under /private/tmp/api781/ios-results/<label>.{log,xcresult,mp4}.
R=/private/tmp/api781; IOS=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-api-e2e/autobyteus-ios
UDID=$(cat $R/ios/$2-udid.txt); mkdir -p $R/ios-results; cd $IOS || exit 1
COMMON=(-project AutoByteusMobile.xcodeproj -scheme AutoByteusMobile -destination "id=$UDID" -derivedDataPath $R/ios-dd
  IOS_BUNDLE_ID=org.autobyteus.mobile IOS_SHARE_EXTENSION_BUNDLE_ID=org.autobyteus.mobile.share)
if [ "$1" = build ]; then
  xcodebuild "${COMMON[@]}" build-for-testing > $R/ios-results/build-$2.log 2>&1; echo "build exit=$?"; exit
fi
L=$1; STACK=$3; shift 3
SEL=(); for m in "$@"; do SEL+=("-only-testing:AutoByteusMobileUITests/ApplicationsRealNodeUITests/$m"); done
EXTRA=(); [ "$UDID" = "$(cat $R/ios/ipad-udid.txt)" ] && EXTRA=(TEST_RUNNER_AUTOBYTEUS_781_LANDSCAPE=1)
rm -rf $R/ios-results/$L.mp4 $R/ios-results/$L.xcresult
xcrun simctl io $UDID recordVideo --codec=h264 --force $R/ios-results/$L.mp4 > /dev/null 2>&1 & REC=$!
sleep 1
env TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_INFO=$STACK/stack-info.json TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_SECRETS=$STACK/secrets.json "${EXTRA[@]}" \
  xcodebuild "${COMMON[@]}" -resultBundlePath $R/ios-results/$L.xcresult "${SEL[@]}" test-without-building > $R/ios-results/$L.log 2>&1
echo exit=$?; kill -INT $REC; wait $REC 2>/dev/null
grep -E "^MARK|Test Case.*(passed|failed|skipped)|error:|XCTAssert" $R/ios-results/$L.log | cut -c1-300
