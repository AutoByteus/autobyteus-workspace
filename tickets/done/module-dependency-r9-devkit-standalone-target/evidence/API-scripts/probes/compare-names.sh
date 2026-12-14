set -u
T=$TMPDIR
echo "=== API-06b: test names HEAD vs base (TAP top-level lines of the two devkit test runs)"
EV=/home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target/tickets/in-progress/module-dependency-r9-devkit-standalone-target/evidence
grep -E "^\s*(ok|not ok) [0-9]+ - " $EV/API-05c-devkit-test-head.log | sed -E 's/^\s*(ok|not ok) [0-9]+ - //; s/ # .*$//' | sort > $T/names-head.txt
echo "names at HEAD: $(wc -l < $T/names-head.txt); at base: $(wc -l < $T/names-base.txt); duplicates HEAD: $(uniq -d $T/names-head.txt | wc -l), base: $(uniq -d $T/names-base.txt | wc -l)"
echo "--- only at HEAD (added):"; comm -13 $T/names-base.txt $T/names-head.txt
echo "--- only at base (lost):"; comm -23 $T/names-base.txt $T/names-head.txt; echo "(end)"
echo
echo "=== pack file list HEAD vs base (diff of tar listings)"
diff $T/list-base.txt $T/list-head.txt; echo "diff exit $? (1 = differences listed above)"
echo "files base: $(wc -l < $T/list-base.txt); HEAD: $(wc -l < $T/list-head.txt)"
