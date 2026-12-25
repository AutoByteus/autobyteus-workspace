# autobyteus-834 N-4: the storage goes away and returns while a program writes (AC-010). Run after `up`.
. ~/n4/n4-lib.sh
mkdir -p $M/w
# One write and one read every 0.3 s; prints only what is slow or changes, then checks every write that said ok.
cat > $T/probe.pl <<'P'
use Time::HiRes qw(time sleep); my ($m,$secs)=@ARGV; my $t0=time; my $i=0; my $last=''; my $longest=0; my @good;
while (time-$t0<$secs){ $i++; my $a=time; my $ok='ok';
 if(open(my $f,'>',"$m/w/p$i")){ print $f "x$i" or $ok="print: $!"; close($f) or $ok="close: $!"; } else {$ok="open: $!"}
 my $d=time-$a; $longest=$d if $d>$longest;
 if($d>0.5||$ok ne $last){ printf "   at %5.1f s: write %s, took %.1f s\n",$a-$t0,$ok,$d } $last=$ok; push @good,$i if $ok eq 'ok'; sleep 0.3 }
my $bad=0; for(@good){ open(my $f,'<',"$m/w/p$_") or do{$bad++;next}; my $c=<$f>; $bad++ if $c ne "x$_" }
printf "   %d writes said ok, %d of them missing or wrong; longest call %.1f s\n",scalar @good,$bad,$longest; unlink glob "$m/w/p*";
P
echo "== A. away 3 s (a new stream after 3 s)"; (sleep 2; away a; sleep 3; back a) & S=$!; perl $T/probe.pl $M 9; wait $S
echo "== B. away 14 s"; (sleep 2; away a; sleep 14; back a) & S=$!; perl $T/probe.pl $M 22; wait $S
echo "== C. silent 20 s (frozen): ended after 6 s without a byte"; (sleep 2; freeze a; sleep 20; back a) & S=$!; perl $T/probe.pl $M 32; wait $S
echo "== still mounted: $(mounted $M), the other computer all along: $(echo hi > $N/w/other && cat $N/w/other)"
