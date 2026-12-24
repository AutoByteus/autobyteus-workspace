# autobyteus-834 N-4: two connected computers at once (AC-009), the program restarting, a large listing. Run after `up`.
. ~/n4/n4-lib.sh
mkdir -p $M/w
echo "== two computers add to the same new file"
for r in 1 2 3; do ls $N/w/log$r >/dev/null 2>&1; echo "first computer" > $M/w/log$r; echo "second computer" >> $N/w/log$r; sleep 4; echo "round $r: $(tr '\n' ';' < $T/disk/w/log$r)"; done
echo "== lock file made by both at once (O_EXCL), 200 names, 3 rounds"
cat > $T/excl.pl <<'P'
use Fcntl; my $won=0; for my $i (1..200){ sysopen(my $f,"$ARGV[0]/w/lock$ARGV[1]-$i",O_CREAT|O_EXCL|O_WRONLY) and $won++ } print "$won\n";
P
for r in 1 2 3; do perl $T/excl.pl $M $r > $T/won.a & A=$!; perl $T/excl.pl $N $r > $T/won.b & B=$!; wait $A; wait $B; echo "   round $r: $(cat $T/won.a) + $(cat $T/won.b) = $(($(cat $T/won.a) + $(cat $T/won.b)))"; done
echo "== seen by the other computer after"
ls $N/w >/dev/null; echo new > $M/w/fresh; a=$(now); until [ -e $N/w/fresh ]; do sleep 0.1; done; echo "   new file: $(perl -e "printf '%.1f', $(now)-$a") s"
cat $N/w/fresh >/dev/null; echo changed-text > $M/w/fresh; a=$(now); until grep -q changed $N/w/fresh; do sleep 0.1; done; echo "   changed text: $(perl -e "printf '%.1f', $(now)-$a") s"
echo "== a folder renamed by one computer while the other works in it"
rm -rf $M/r1 $M/r2; mkdir -p $M/r1/x; echo hi > $M/r1/x/f; cat $N/r1/x/f; exec 8< $N/r1/x/f; mv $M/r1 $M/r2; sleep 4; echo "   open file: $(cat <&8)"; echo "   new name: $(cat $N/r2/x/f)"; echo "   old name: $(ls $N/r1 2>&1 | head -1)"; exec 8<&-
echo "== the program on the storage computer restarts while a file is open and a folder is worked in"
rm -rf $M/deep; mkdir -p $M/deep/a/b/c; echo start > $M/deep/a/b/c/open.txt; exec 7>> $M/deep/a/b/c/open.txt; cd $M/deep/a/b/c
start_share $T/disk; sleep 2
echo after >&7; echo "   write to the open file: exit $?"; exec 7>&-; echo "   read: $(tr '\n' ' ' < open.txt)"; echo "   folder: $(ls)"; echo "   on the disk: $(tr '\n' ' ' < $T/disk/deep/a/b/c/open.txt)"; cd ~
echo "== 3000 files made on the storage computer, listed and deleted from a connected one"
rm -rf $T/disk/many; mkdir -p $T/disk/many; (cd $T/disk/many && for i in $(seq 1 3000); do : > f$i; done); sleep 4
echo "   listed: $(ls $M/many | wc -l | tr -d ' ') of 3000"; took rm -rf $M/many; echo "   left on the disk: $(ls $T/disk/many 2>/dev/null | wc -l | tr -d ' ')"
echo "== links on the storage computer that lead outside"
ln -sfn /etc $T/disk/w/out; echo "   through the link: $(ls -d $M/w/out/hosts) (followed by this computer itself)"; readlink $M/w/out
