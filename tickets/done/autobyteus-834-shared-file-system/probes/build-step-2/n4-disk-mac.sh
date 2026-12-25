# autobyteus-834 N-4, macOS VM: the shared disk is pulled, another disk of the same name and size takes its place, it
# comes back (AC-011); on APFS and on exFAT, where file numbers do not last (P-8). A "stick" is a disk image.
. ~/n4/n4-lib.sh
V=/Volumes/Stick
state() { sleep 2.5; echo "   program: $(tail -1 $T/share.log | cut -d, -f1-3)"; }
attach() { hdiutil attach -quiet -nobrowse "$1"; }
detach() { hdiutil detach -force -quiet $V; }
clean_all; [ -d $V ] && detach
for kind in APFS ExFAT; do
  echo "################ $kind"
  rm -f $T/stick.dmg $T/other.dmg
  hdiutil create -quiet -size 200m -fs $kind -volname Stick $T/stick.dmg
  hdiutil create -quiet -size 200m -fs $kind -volname Stick $T/other.dmg
  attach $T/stick.dmg; mkdir -p $V/Projects/one/two; echo one > $V/Projects/f; echo c > $V/Projects/one/two/c; sync
  echo "== disks: $($PROG disks)"; echo "== whole disk: $($PROG check $V)"; echo "== folder on it: $($PROG check $V/Projects)"
  up $V/Projects; state; echo "   mounted: $(mounted $M) $(mounted $N); read through the door: $(cat $M/f)"; echo two > $M/g; exec 7>> $M/g
  echo "== ordinary work on it"
  mkdir $M/w; cd $M/w; took sh -c 'for i in $(seq 1 100); do echo "f $i" > f$i; done; git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one && echo more >> f1 && git commit -qam two; echo "status lines $(git status --porcelain | wc -l | tr -d " "), commits $(git log --oneline | wc -l | tr -d " "), fsck errors $(git fsck 2>&1 | grep -ci error)"'
  took sh -c 'bad=0; for i in $(seq 1 30); do git init -q ../r$i && git -C ../r$i config user.name p || bad=$((bad+1)); done; echo "30 new repositories, $bad failed"'
  cd ~; sync; sleep 1
  echo "== the disk is pulled"; detach; state
  took sh -c "ls $M 2>&1 | head -2"; took sh -c "cat $M/f"; took sh -c "echo x > $M/new"
  echo "   in /Volumes: $(ls /Volumes | tr '\n' ',')"
  echo "== another disk of the same name and size is in its place, with a folder of the same name"
  attach $T/other.dmg; mkdir -p $V/Projects; echo other > $V/Projects/f; state; echo "   $($PROG check $V/Projects)"
  took sh -c "cat $M/f"; took sh -c "echo x > $M/new"; echo "   on the other disk: $(ls $V/Projects | tr '\n' ' ')"; detach
  echo "== the disk is put back"; attach $T/stick.dmg; state
  echo "   read: $(cat $M/f) $(cat $M/g)"; echo three >&7; echo "   write through the file held open all along: exit $?"; exec 7>&-; echo "   on the disk: $(tr '\n' ' ' < $V/Projects/g)"
  echo "== the program restarts; a file stays open"; exec 7>> $M/one/two/c
  start_share $V/Projects; sleep 3
  echo again >&7; echo "   write to the open file: exit $?"; exec 7>&-; echo "   read: $(tr '\n' ' ' < $M/one/two/c)"; (cd $M/w && echo "   status lines $(git status --porcelain | wc -l | tr -d ' '), user $(git config user.name)")
  clean_all; sleep 3; detach && echo "== done"
done
