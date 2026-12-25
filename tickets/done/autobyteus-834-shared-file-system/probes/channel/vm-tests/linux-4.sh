. ~/p/vm-lib.sh; H="sudo -n /usr/local/lib/autobyteus-files/helper"; N=/Volumes/autobyteus-files/second
mkdir -p ~/p2; cp ~/p/{door,node,stream}.mjs ~/p/keys.json ~/p2/; cd ~/p2; bg c2.log node node.mjs client $PORT projects; sleep 1.3; door; $H mount second $DOOR $TOKEN; mount | grep -c autobyteus-files; mkdir -p $M/w
echo "== two computers add to the same new file"
for r in 1 2 3; do stat $N/w/log$r >/dev/null 2>&1; echo "first computer" > $M/w/log$r; echo "second computer" >> $N/w/log$r; sleep 4; echo "round $r:" $(cat ~/disk/w/log$r | tr '\n' ';'); done
echo "== lock file made by both at once (O_EXCL)"
cat > x.pl <<'P'
use Fcntl; my $won=0; for my $i (1..200){ sysopen(my $f,"$ARGV[0]/w/lock$i",O_CREAT|O_EXCL|O_WRONLY) and $won++ } print "won $won\n";
P
perl x.pl $M & A=$!; perl x.pl $N & B=$!; wait $A; wait $B; echo "together should be 200"
echo "== seen by the other computer after"
ls $N/w >/dev/null; echo new > $M/w/fresh; a=$(now); until [ -e $N/w/fresh ]; do sleep 0.1; done; echo "   new file: $(perl -e "print $(now)-$a") s"
cat $N/w/fresh >/dev/null; echo changed-text > $M/w/fresh; a=$(now); until grep -q changed $N/w/fresh; do sleep 0.1; done; echo "   changed text: $(perl -e "print $(now)-$a") s"
echo "== a folder renamed by the other computer"; mkdir -p $M/r1/x; echo hi > $M/r1/x/f; exec 8< $N/r1/x/f; mv $M/r1 $M/r2; sleep 4; cat <&8; cat $N/r2/x/f; exec 8<&-
echo "== storage program restarts"; mkdir -p $M/deep/a/b; echo start > $M/deep/a/b/o; exec 7>> $M/deep/a/b/o; pkill -f own-linux; sleep 1; cd ~/p; bg files.log ~/p/own-linux ~/disk ~/p/s.sock; sleep 3; echo after >&7; echo "exit $?"; exec 7>&-; cat $M/deep/a/b/o
echo "== 3000 files, listed and deleted"; mkdir $M/many; (cd ~/disk/many; for i in $(seq 1 3000); do : > f$i; done); sleep 4; ls $M/many | wc -l; took rm -rf $M/many
