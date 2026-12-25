# autobyteus-834, macOS test VM: files not remembered, with larger blocks (SR-010): big files, git with pauses, edits, frozen storage.
. ~/n4/n4-lib.sh
export DELAY_MS=1
BASE=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer
FILES=acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3,nonegnamecache
timed() { local a=$(now); bash -c "$2" >/dev/null 2>&1; echo "  $(perl -e "printf '%6.2f', $(now)-$a") s  $1"; }
open_share() { MACOPTS=$BASE,$1; clean_all; rm -rf $T/disk; start_share $T/disk --make; start_door a; link a; mount_door a $M; start_door b; link b; mount_door b $N; [ "$(mounted $M)" = 1 ] || echo "NOT MOUNTED"; }
cp ~/mc/carrier-stand-in-delayed.mjs $T/carrier-stand-in.mjs
for o in actimeo=3 $FILES $FILES,rsize=131072,wsize=131072 $FILES,rsize=262144,wsize=262144 $FILES,rsize=1048576,wsize=1048576; do
  echo; echo "== $o"; open_share $o
  python3 ~/mc/big-reads.py $T/disk $M
  mkdir -p $M/w; cd $M/w
  timed "200 MB written" 'dd if=/dev/zero of=big bs=1048576 count=200'; rm big
  timed "500 small files written" 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
  timed "git init, add, commit of them" 'git init -q . && git add -A && git -c user.name=x -c user.email=e@e commit -qm one'
  timed "git status, at once" 'git status --porcelain'
  sleep 5; timed "git status, 5 s later" 'git status --porcelain'
  sleep 5; timed "git status, 5 s later" 'git status --porcelain'
  cd ~
done
NEW=$FILES,rsize=262144,wsize=262144
echo; echo "== edits, git and names, $NEW"; open_share $NEW
python3 ~/mc/edit-existing.py $T/disk $M 15; python3 ~/mc/edit-more.py $T/disk $M 15; python3 ~/mc/git-after-another.py $T/disk $M 40
echo; echo "== storage away and frozen (n4-away.sh), the stand-in without delay"; cp ~/sr008/carrier-stand-in.mjs $T/carrier-stand-in.mjs
open_share $NEW; bash $T/n4-away.sh; clean_all
for s in saves many-saves agent-shapes; do sed "s/actimeo=3/$NEW/" ~/sr008/$s.sh > ~/sr008/$s-new.sh; echo; echo "== $s.sh"; bash ~/sr008/$s-new.sh ~/sr008 | grep -v ^PASS; done
