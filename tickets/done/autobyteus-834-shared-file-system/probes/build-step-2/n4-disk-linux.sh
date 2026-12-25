# autobyteus-834 N-4, Linux VM: the shared disk is pulled, another disk takes its place, it comes back (AC-011), and
# exFAT, where file numbers do not last (P-8). The "stick" is a scsi_debug disk, which can be taken out as a real one.
. ~/n4/n4-lib.sh
S=/mnt/stick
disk_of() { lsblk -dno NAME,MODEL | awk '/scsi_debug/ {print "/dev/"$1; exit}'; }
state() { sleep 1.5; echo "   program: $(tail -1 $T/share.log | cut -d, -f1-3)"; }
clean_all; sudo -n umount -f -l $S 2>/dev/null; sudo -n mkdir -p $S
D=$(disk_of); sudo -n mkfs.ext4 -qF $D; sudo -n mount $D $S; sudo -n chown $(id -u) $S; mkdir -p $S/Projects; echo one > $S/Projects/f; sync # pulling the scsi_debug disk loses what is not on it
echo "== disks: $($PROG disks)"; echo "== whole disk: $($PROG check $S)"; echo "== folder on it: $($PROG check $S/Projects)"
up $S/Projects; state; echo "   read through the door: $(cat $M/f)"; echo two > $M/g; exec 7>> $M/g; sync; sleep 1
echo "== the device is pulled; it stays mounted"
echo 1 | sudo -n tee /sys/block/${D#/dev/}/device/delete >/dev/null; state
took sh -c "ls $M"; took sh -c "cat $M/f"; took sh -c "echo x > $M/new"
sudo -n umount -l $S; echo "== and unmounted; nothing may be made on the disk underneath"; state
took sh -c "ls $M"; took sh -c "echo x > $M/new"; echo "   in the folder underneath: $(ls -A $S | wc -l | tr -d ' ') entries"
echo "== another disk is mounted at the same place, with a folder of the same name"
rm -f $T/other.img; truncate -s 100M $T/other.img; mkfs.ext4 -qF $T/other.img; sudo -n mount -o loop $T/other.img $S; sudo -n chown $(id -u) $S; mkdir -p $S/Projects; echo other > $S/Projects/f; state
took sh -c "cat $M/f"; took sh -c "echo x > $M/new"; echo "   on the other disk: $(ls $S/Projects | tr '\n' ' ')"; sudo -n umount $S
echo "== the disk is put back"
for h in /sys/class/scsi_host/host*/scan; do echo "- - -" | sudo -n tee $h >/dev/null; done; sleep 2
D=$(disk_of); sudo -n mount $D $S; sleep 1; state
echo "   read: $(cat $M/f) $(cat $M/g)"; echo three >&7; echo "   write through the file held open all along: exit $?"; exec 7>&-; echo "   $(tr '\n' ' ' < $S/Projects/g)"
clean_all; sleep 2; sudo -n umount $S
echo "== exFAT: no lasting file numbers, no links, no modes"
rm -f $T/ex.img; truncate -s 200M $T/ex.img; mkfs.exfat -q $T/ex.img >/dev/null 2>&1 || mkfs.exfat $T/ex.img >/dev/null
sudo -n mount -o loop,uid=$(id -u),gid=$(id -g) $T/ex.img $S; mkdir -p $S/Projects/one/two; echo a > $S/Projects/a; echo c > $S/Projects/one/two/c
up $S/Projects; state
mkdir $M/g; cd $M/g; took sh -c 'for i in $(seq 1 100); do echo "f $i" > f$i; done; git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one && echo more >> f1 && git commit -qam two; echo "status lines $(git status --porcelain | wc -l), commits $(git log --oneline | wc -l), fsck errors $(git fsck 2>&1 | grep -ci error)"'
took sh -c 'bad=0; for i in $(seq 1 30); do git init -q ../r$i && git -C ../r$i config user.name p || bad=$((bad+1)); done; echo "30 new repositories, $bad failed"'
ln -s f1 l 2>&1 | head -1; chmod 755 f1; echo "   chmod exit $?"; cd ~
exec 7>> $M/one/two/c; exec 8< $M/g/.git/config
echo "== the program restarts (exFAT: our own numbers); the file stays open"; start_share $S/Projects; sleep 2
echo again >&7; echo "   write to the open file: exit $?"; echo "   read: $(tr '\n' ' ' < $M/one/two/c)"; (cd $M/g && echo "   status lines $(git status --porcelain | wc -l), user $(git config user.name)")
echo "   a file renamed before the restart and held open across it: $(cat <&8 2>&1 >/dev/null || true)"; exec 8<&-
echo "== pulled and put back under the same program"; sudo -n umount -l $S; state; took sh -c "ls $M"
sudo -n mount -o loop,uid=$(id -u),gid=$(id -g) $T/ex.img $S; state; echo third >&7; echo "   write to the open file: exit $?"; exec 7>&-; echo "   on the disk: $(tr '\n' ' ' < $S/Projects/one/two/c)"
clean_all; sleep 2; sudo -n umount $S && echo "== done"
