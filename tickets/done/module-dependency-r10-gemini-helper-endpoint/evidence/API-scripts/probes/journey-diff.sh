E=$1
H=$E/API-08a-journey-head.log; B=$E/API-08b-journey-base.log
grep '^OBS' $H > /tmp/api105r10/obs-head.txt; grep '^OBS' $B > /tmp/api105r10/obs-base.txt
echo "OBS lines: HEAD $(wc -l < /tmp/api105r10/obs-head.txt), base $(wc -l < /tmp/api105r10/obs-base.txt); scenario errors: HEAD $(grep -c 'SCENARIO ERROR' /tmp/api105r10/obs-head.txt), base $(grep -c 'SCENARIO ERROR' /tmp/api105r10/obs-base.txt)"
echo "--- INFO lines (not compared):"; grep '^INFO' $H | cut -c1-150; grep '^INFO' $B | cut -c1-150
echo "--- diff of the OBS lines, base -> HEAD:"
diff /tmp/api105r10/obs-base.txt /tmp/api105r10/obs-head.txt; echo "diff exit $? (0 = the two journeys are observation-for-observation identical)"
