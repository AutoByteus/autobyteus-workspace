# autobyteus-834, macOS test VM: files not remembered, and the door answers a repeated question itself for a moment (door-answers.patch).
# usage: check-3.sh <program> <PROBE_KEEP> [all]
. ~/n4/n4-lib.sh
cp "$1" ~/t/autobyteus-file-server; export PROBE_KEEP=$2 DELAY_MS=1
BASE=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer
FILES=acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3,nonegnamecache
timed() { local a=$(now); bash -c "$2" >/dev/null 2>&1; echo "  $(perl -e "printf '%6.2f', $(now)-$a") s  $1"; }
open_share() { MACOPTS=$BASE,$1; clean_all; rm -rf $T/disk; start_share $T/disk --make; start_door a; link a; mount_door a $M; start_door b; link b; mount_door b $N; [ "$(mounted $M)" = 1 ] || echo "NOT MOUNTED"; }
cp ~/mc/carrier-stand-in-delayed.mjs $T/carrier-stand-in.mjs
echo; echo "== $($PROG version), answers repeated for $2"; open_share $FILES
python3 ~/mc/big-reads.py $T/disk $M
mkdir -p $M/w; cd $M/w
timed "200 MB written" 'dd if=/dev/zero of=big bs=1048576 count=200'; rm big
timed "500 small files written" 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
timed "git init, add, commit of them" 'git init -q . && git add -A && git -c user.name=x -c user.email=e@e commit -qm one'
timed "git status, at once" 'git status --porcelain'
sleep 5; timed "git status, 5 s later" 'git status --porcelain'
cd ~
if [ "${3:-}" = all ]; then
  python3 ~/mc/edit-existing.py $T/disk $M 15; python3 ~/mc/edit-more.py $T/disk $M 15; python3 ~/mc/git-after-another.py $T/disk $M 40
  echo; echo "== ordinary work, storage away and frozen"; cp ~/sr008/carrier-stand-in.mjs $T/carrier-stand-in.mjs
  open_share $FILES; bash $T/n4-work.sh 2>&1; open_share $FILES; bash $T/n4-away.sh; clean_all
  cp ~/sr008/autobyteus-file-server ~/mc/sr008-program; cp $PROG ~/sr008/autobyteus-file-server
  for s in saves many-saves agent-shapes; do sed "s/actimeo=3/$FILES/" ~/sr008/$s.sh > ~/sr008/$s-new.sh; echo; echo "== $s.sh"; bash ~/sr008/$s-new.sh ~/sr008 | grep -v ^PASS; done
  cp ~/mc/sr008-program ~/sr008/autobyteus-file-server
fi
clean_all
