. ~/p/vm-lib.sh; cd ~/p; : > client.log; mkdir -p $M/w
cat > probe.pl <<'P'
use Time::HiRes qw(time sleep); my ($m,$secs)=@ARGV; my $t0=time; my $i=0; my $last='';
while (time-$t0<$secs){ $i++; my $a=time; my $ok='ok'; if(open(my $f,'>',"$m/w/p$i")){ print $f "x$i"; close($f) or $ok="close: $!"; } else {$ok="open: $!"} my $d=time-$a;
 if($d>0.5||$ok ne $last){ printf "   at %5.1f s: write %s, took %.1f s\n",$a-$t0,$ok,$d } $last=$ok; if($ok eq 'ok'){push @good,$i} sleep 0.3 }
my $bad=0; for(@good){ open(my $f,'<',"$m/w/p$_") or do{$bad++;next}; my $c=<$f>; $bad++ if $c ne "x$_" } printf "   %d writes said ok, %d of them missing or wrong\n",scalar @good,$bad; unlink glob "$m/w/p*";
P
echo "== D. the disk stalls for 15 s during a big copy"; (sleep 1; pkill -STOP own-linux; sleep 15; pkill -CONT own-linux) & S=$!
took bash -c "dd if=/dev/urandom of=$M/w/stall bs=1M count=600 2>&1 | tail -1; cksum < $M/w/stall"; cksum < ~/disk/w/stall; wait $S; grep -c lost client.log; rm $M/w/stall
echo "== E. the link is lost for 3 s during a big copy"; (sleep 1; storage_stop; sleep 3; storage) & S=$!
took bash -c "dd if=/dev/urandom of=$M/w/cut bs=1M count=900 2>&1 | tail -1; sync $M/w/cut; cksum < $M/w/cut"; sleep 1; cksum < ~/disk/w/cut; wait $S; tail -3 client.log; rm $M/w/cut
