# autobyteus-834 N-4: every N-4 probe in one test VM, one after the other. Output is the evidence.
. ~/n4/n4-lib.sh
cd ~
section() { echo; echo "######## $1"; }
section "system"; uname -sr; [ "$OS" = Darwin ] && sw_vers -productVersion || . /etc/os-release && [ "$OS" = Linux ] && echo "$PRETTY_NAME"; $PROG version
section "which folders may be shared (check)"
if [ "$OS" = Darwin ]; then F="/ /System /etc $HOME $HOME/.ssh /Users/Admin/.SSH $HOME/Library/Keychains /Volumes/nothing/x relative /Volumes/autobyteus-files/x $T/new-folder"
else F="/ /etc $HOME $HOME/.ssh /mnt/x/y relative /Volumes/autobyteus-files/x $T/new-folder"; fi
for f in $F; do echo "check $f -> $($PROG check "$f" 2>&1)"; done
rm -rf $T/disk $T/local $T/two
section "ordinary file work, local disk and through the door (n4-work.sh)"; up $T/disk >/dev/null; echo "mounted: $(mounted $M) $(mounted $N)"; ls -ld $M | cut -c1-10; bash $T/n4-work.sh 2>&1
section "storage away and back while a program writes (n4-away.sh)"; bash $T/n4-away.sh 2>&1
section "two connected computers, program restart, large folder (n4-two.sh)"; up $T/disk >/dev/null; bash $T/n4-two.sh 2>&1; cd ~; clean_all
section "disk pulled, another in its place, put back; exFAT"
if [ "$OS" = Darwin ]; then
  bash $T/n4-disk-mac.sh 2>&1 | grep -v Terminated
  section "the same work directly on exFAT and through the door (n4-exfat-time.sh)"; bash $T/n4-exfat-time.sh 2>&1 | grep -v Terminated
else
  bash $T/n4-disk-linux.sh 2>&1 | grep -v Terminated
fi
clean_all; sleep 1
section "left running"; echo "program processes: $(pgrep -f '[a]utobyteus-file-server (share|door)' | wc -l | tr -d ' ')"
