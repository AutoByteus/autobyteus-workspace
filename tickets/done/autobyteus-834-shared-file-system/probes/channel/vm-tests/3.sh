. ~/p/vm-lib.sh; door; : > client.log
# One write and one uncached read every 0.3 s; prints only slow or failed ones.
cat > probe.pl <<'P'
use Time::HiRes qw(time sleep); my ($m,$secs)=@ARGV; my $t0=time; my $i=0; my $last='';
while (time-$t0<$secs){ $i++; my $a=time; my $ok='ok'; if(open(my $f,'>',"$m/w/p$i")){ print $f "x$i"; close($f) or $ok="close: $!"; } else {$ok="open: $!"} my $d=time-$a;
 if($d>0.5||$ok ne $last){ printf "   at %5.1f s: write %s, took %.1f s\n",$a-$t0,$ok,$d } $last=$ok; if($ok eq 'ok'){push @good,$i} sleep 0.3 }
my $bad=0; for(@good){ open(my $f,'<',"$m/w/p$_") or do{$bad++;next}; my $c=<$f>; $bad++ if $c ne "x$_" } printf "   %d writes said ok, %d of them missing or wrong\n",scalar @good,$bad; unlink glob "$m/w/p*";
P
echo "== A. away for 3 s"; (sleep 2; storage_stop; sleep 3; storage) & perl probe.pl $M 9; wait
echo "== B. away for 14 s"; (sleep 2; storage_stop; sleep 14; storage) & perl probe.pl $M 22; wait
echo "== C. silent for 20 s (frozen, like a pulled cable)"; (sleep 2; pkill -STOP -f 'node.mjs storage'; sleep 20; pkill -CONT -f 'node.mjs storage') & perl probe.pl $M 32; wait
mount | grep -c autobyteus-files; cat client.log
