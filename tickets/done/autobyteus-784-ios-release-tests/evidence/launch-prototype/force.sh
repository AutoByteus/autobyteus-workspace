#!/bin/bash
# usage: force.sh <log> <seconds> <daemon...>   freezes daemons of the prototype simulator while test B launches
LOG=$1; SEC=$2; T=$3; shift 3; UD=$(cat udid); PIDS=""
for d in "$@"; do PIDS="$PIDS $(xcrun simctl spawn $UD launchctl list | awk -v d=$d '$3 ~ d"$" {print $1}')"; done
xcodebuild -project LaunchProto.xcodeproj -scheme LaunchProto -destination "id=$UD" -derivedDataPath dd -only-testing:ProtoUITests/LaunchTests/testA -only-testing:ProtoUITests/LaunchTests/$T test-without-building > $LOG 2>&1 &
X=$!
for i in $(seq 1 240); do grep -q "PROTO B START" $LOG && break; sleep 0.25; done
echo "stop $PIDS"; kill -STOP $PIDS; sleep $SEC; kill -CONT $PIDS; echo cont
wait $X; echo exit $?
grep -E "PROTO|Test Case|error:|Failed|t = " $LOG | cut -c1-330 | sed -n '/PROTO B START/,$p' | head -60
