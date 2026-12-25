# autobyteus-834 N-6, Linux VM: the one unexplained 38 s run of P-11. A 900 MB copy onto the shared folder with the link
# cut for 3 s when 300 MB have arrived, REPEATS times. Each line: the whole time, the copy's and the sync's result, how
# much had arrived when the link was cut and when it was back, and whether the storage side has the source's bytes.
# STORAGE=<address>: the storage side is another VM (start_share there, and storage-side.mjs on <folder>/w/cut), so that
# the two ends have a kernel each, as two computers have. Without it, both ends are in this VM. STOP=1: stop at the first
# repeat that fails.
. ~/n4/n4-lib.sh
cd ~
if [ -n "$STORAGE" ]; then
  SHARE=tcp:$STORAGE:9834
  clean_all; start_door a; link a; mount_door a $M
  size() { curl -s http://$STORAGE:9835/size; }
  stored() { curl -s http://$STORAGE:9835/cksum; }
else
  rm -rf $T/disk; up $T/disk >/dev/null
  size() { stat -c %s $T/disk/w/cut 2>/dev/null || echo 0; }
  stored() { cksum < $T/disk/w/cut; }
fi
mkdir -p $M/w; rm -f $M/w/cut
dd if=/dev/urandom of=$T/src bs=1M count=900 2>/dev/null; SUM=$(cksum < $T/src)
echo "mounted: $(mounted $M); program $($PROG version); $(uname -sr); storage ${STORAGE:-in this VM}"
a=$(now); dd if=$T/src of=$M/w/cut bs=1M 2>/dev/null; sync $M/w/cut; echo "without a cut: $(perl -e "printf '%.1f', $(now)-$a") s"; rm -f $M/w/cut; sleep 2
for r in $(seq 1 ${REPEATS:-50}); do
  (until [ $(size) -ge 314572800 ]; do sleep 0.05; done; at=$(size); away a; sleep 3; echo "$((at / 1048576)) $(($(size) / 1048576))" > $T/cut.at; back a) & S=$!
  a=$(now); dd if=$T/src of=$M/w/cut bs=1M 2>/dev/null; copy=$?; sync $M/w/cut; flushed=$?; t=$(perl -e "printf '%.1f', $(now)-$a")
  wait $S
  [ "$(stored)" = "$SUM" ] && bytes=right || bytes=WRONG
  read at back_ < $T/cut.at
  echo "repeat $r: $t s, copy $copy, sync $flushed, cut at $at MB, $back_ MB when back, bytes $bytes"
  [ -n "$STOP" ] && [ "$copy$flushed$bytes" != 00right ] && break
  rm -f $M/w/cut; sleep 2
done
clean_all; rm -f $T/src
