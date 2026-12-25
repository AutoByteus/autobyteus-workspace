# autobyteus-834 N-4, macOS VM: the same work directly on an exFAT disk and through the door, back to back, to see what
# the door adds to the cost of the disk itself.
. ~/n4/n4-lib.sh
V=/Volumes/Stick
work() {
  cd "$1" || return 1
  echo " 100 files, git init, two commits:"; took sh -c 'for i in $(seq 1 100); do echo "f $i" > f$i; done; git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one && echo more >> f1 && git commit -qam two'
  echo " 30 new repositories:"; took sh -c 'for i in $(seq 1 30); do git init -q ../r$i && git -C ../r$i config user.name p; done'
  cd ~
}
clean_all; [ -d $V ] && hdiutil detach -force -quiet $V
rm -f $T/stick.dmg; hdiutil create -quiet -size 200m -fs ExFAT -volname Stick $T/stick.dmg; hdiutil attach -quiet -nobrowse $T/stick.dmg
mkdir -p $V/Projects/direct/w $V/Projects/door
echo "== directly on the exFAT disk"; work $V/Projects/direct/w
up $V/Projects/door >/dev/null; mkdir -p $M/w
echo "== through the door, onto the same disk"; work $M/w
clean_all; sleep 3; hdiutil detach -force -quiet $V && echo "== done"
