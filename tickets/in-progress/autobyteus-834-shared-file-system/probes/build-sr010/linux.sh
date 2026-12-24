# autobyteus-834 IR-005, Linux test VM only: the built file server program on a real mount with the Linux options, which
# SR-010 does not change (the door keeps nothing on Linux). usage: linux.sh <folder>
# <folder> holds: autobyteus-file-server (linux), n4-lib.sh, n4-work.sh, n4-away.sh, saves.sh, agent-shapes.sh.
# ~/sr008 holds probes/build-step-2/carrier-stand-in.mjs.
HERE=$(cd "$1" && pwd)
mkdir -p ~/t ~/n4; cp "$HERE/n4-lib.sh" "$HERE/n4-work.sh" "$HERE/n4-away.sh" ~/n4/
. ~/n4/n4-lib.sh
cp "$HERE/autobyteus-file-server" "$PROG"; chmod 755 "$PROG"
cp ~/sr008/carrier-stand-in.mjs $T/carrier-stand-in.mjs
uname -r; $PROG version
echo; echo "== ordinary work (AC-008)"; up $T/disk; echo "mounted: $(mounted $M)"; bash ~/n4/n4-work.sh 2>&1
echo; echo "== storage away and frozen (AC-010)"; up $T/disk; bash ~/n4/n4-away.sh
clean_all; rm -rf $T/disk
S=$(mktemp -d "$HOME/i5saves.XXXXXX")
cp "$HERE/autobyteus-file-server" ~/sr008/carrier-stand-in.mjs "$S/"
for s in saves agent-shapes; do
  echo; echo "== $s.sh"; bash "$HERE/$s.sh" "$S" | grep -v '^PASS'
done
rm -rf "$S"
echo "== linux.sh done"
