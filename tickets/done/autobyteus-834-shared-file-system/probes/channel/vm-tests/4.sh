. ~/p/vm-lib.sh; N=/Volumes/autobyteus-files/second
mkdir -p ~/p2 $N; cp -R ~/p/{door,node,stream}.mjs ~/p/keys.json ~/p2/; cd ~/p2; bg c2.log node node.mjs client $PORT second2; sleep 1; tail -1 c2.log
# the prototype knows one share name; use the right one
pkill -f 'client 47834 second2'; bg c2.log node node.mjs client $PORT projects; sleep 1.3; door; MACOPTS=$MACOPTS,dumbtimer; mount_mac $TOKEN $N; mount | grep -c autobyteus-files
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
