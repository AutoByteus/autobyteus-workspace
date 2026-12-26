#!/usr/bin/env bash
# Experiment of autobyteus-784, never merged. run.sh <variant> <out> <products>
set -uo pipefail
VARIANT="$1"; OUT="$2"; PRODUCTS="$3"; mkdir -p "$OUT"
UDID="$(autobyteus-ios/scripts/select-ios-simulator.py)"
RUNFILE="$(ls "$PRODUCTS"/*.xctestrun | head -1)"
sysctl hw.ncpu hw.memsize hw.model | tee "$OUT/machine.txt"
( while :; do echo "### $(date -u +%H:%M:%S) $(uptime | sed 's/.*load/load/')"; memory_pressure -Q 2>/dev/null | tail -1; sysctl -n vm.swapusage; vm_stat | grep -E "free|compressor|Pageouts|Swapouts"; ps -Arco pcpu,rss,comm | head -9; sleep 5; done ) > "$OUT/load.txt" 2>&1 &
SAMPLER=$!
case "$VARIANT" in shots|both) python3 - "$RUNFILE" <<'P'
import plistlib,sys
p=sys.argv[1]; d=plistlib.load(open(p,'rb')); n=0
def walk(x):
    global n
    if isinstance(x,dict):
        if 'PreferredScreenCaptureFormat' in x: x['PreferredScreenCaptureFormat']='screenshots'; n+=1
        for v in x.values(): walk(v)
    elif isinstance(x,list):
        for v in x: walk(v)
walk(d); plistlib.dump(d,open(p,'wb')); print('screenshots set on',n,'targets')
P
;; esac
case "$VARIANT" in preboot|both) xcrun simctl boot "$UDID" || true; xcrun simctl bootstatus "$UDID" -b | tee "$OUT/boot0.txt" ;; esac
date -u +"core %H:%M:%S" | tee -a "$OUT/times.txt"
xcodebuild -xctestrun "$RUNFILE" -destination "platform=iOS Simulator,id=$UDID" -only-testing:AutoByteusMobileCoreTests -only-testing:AutoByteusMobileAppHostedTests test-without-building > "$OUT/core.log" 2>&1; echo "core exit $?" | tee -a "$OUT/times.txt"
xcrun simctl list devices booted | tee -a "$OUT/times.txt"
python3 autobyteus-ios/scripts/fake-mobile-server.py --port 29876 --added-phone-name "Home Mac" > "$OUT/fake.log" 2>&1 &
FAKE=$!
SKIP=(-skip-testing:AutoByteusMobileUITests/DemoIPadUITests -skip-testing:AutoByteusMobileUITests/NativeMediaPlayerUITests -skip-testing:AutoByteusMobileUITests/ApplicationsRealNodeUITests -skip-testing:AutoByteusMobileUITests/NativeMediaRealNodeUITests -skip-testing:AutoByteusMobileUITests/NativeVideoRealNodeUITests)
xcrun simctl boot "$UDID" 2>/dev/null || true; xcrun simctl bootstatus "$UDID" -b | tail -3
for i in 1 2 3; do
  date -u +"ui$i %H:%M:%S" | tee -a "$OUT/times.txt"
  xcodebuild -xctestrun "$RUNFILE" -destination "platform=iOS Simulator,id=$UDID" -resultBundlePath "$OUT/ui$i.xcresult" -only-testing:AutoByteusMobileUITests "${SKIP[@]}" test-without-building > "$OUT/ui$i.log" 2>&1; echo "ui$i exit $?" | tee -a "$OUT/times.txt"
done
date -u +"end %H:%M:%S" | tee -a "$OUT/times.txt"
kill $SAMPLER $FAKE
grep -hE "error:|Executed" "$OUT"/*.log | sort | uniq -c | head -40
