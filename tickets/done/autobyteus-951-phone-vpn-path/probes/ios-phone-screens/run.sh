#!/usr/bin/env bash
# autobyteus-951 probe: runs PhoneVpnScreenProbe.swift in a simulator.
#
# Before:
#   1. Copy PhoneVpnScreenProbe.swift into autobyteus-ios/AutoByteusMobileUITests/ (remove it afterwards).
#   2. Run autobyteus-ios/scripts/prepare-demo-web.sh --build, then generate-project.sh.
#   3. Use a simulator of your own, booted, with the camera allowed once the app is installed:
#      xcrun simctl privacy <udid> grant camera org.autobyteus.mobile
# The simulator shares the Mac's network: do not run this on a Mac that is on an AutoByteus VPN.
#
# The share sheet tests (PhoneVpnShareSheetProbe) run one at a time, in the order of their names. Read the app group's
# store through the preferences service in between (the file on disk lags behind):
#   xcrun simctl spawn <udid> defaults read <app group container>/Library/Preferences/group.org.autobyteus.mobile
#
# Usage: run.sh <simulator udid> <output dir> <run name> [class or class/test ...]   (default: PhoneVpnScreenProbe)
UD="$1"; OUT="$2"; NAME="$3"; shift 3
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(git -C "$HERE" rev-parse --show-toplevel)
IOS="$ROOT/autobyteus-ios"
if [ $# -eq 0 ]; then set -- PhoneVpnScreenProbe; fi
ONLY=""
for t in "$@"; do ONLY="$ONLY -only-testing:AutoByteusMobileUITests/$t"; done
mkdir -p "$OUT"
L="$OUT/$NAME.log"; rm -rf "$L" "$OUT/$NAME.xcresult"
env -i HOME="$HOME" PATH="$PATH" TMPDIR="$TMPDIR" python3 -I "$HERE/stand-in.py" 29877 >> "$OUT/stand-in.log" 2>&1 & S1=$!
env -i HOME="$HOME" PATH="$PATH" TMPDIR="$TMPDIR" python3 -I "$IOS/scripts/fake-mobile-server.py" --port 29878 --added-phone-name "Home Mac" >> "$OUT/fake-node.log" 2>&1 & S2=$!
trap 'kill $S1 $S2 2>/dev/null' EXIT
sleep 1
# $ONLY is a list of options without spaces inside them, so it is split on purpose.
env -i HOME="$HOME" PATH="$PATH" TMPDIR="$TMPDIR" USER="$USER" xcodebuild -project "$IOS/AutoByteusMobile.xcodeproj" -scheme AutoByteusMobile \
  -destination "platform=iOS Simulator,id=$UD" -derivedDataPath "$OUT/derived" -resultBundlePath "$OUT/$NAME.xcresult" $ONLY test > "$L" 2>&1
echo "EXIT $?" >> "$L"
grep -E "Test Case .*(passed|failed)|: error: |Executed [0-9]+ tests|\*\* TEST|\*\* BUILD|^EXIT" "$L" | sed -E 's/.*PhoneVpnScreenProbe\.swift:/line /; s/Test Case .-\[AutoByteusMobileUITests\.//' | head -60
