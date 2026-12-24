# autobyteus-834, macOS test VM: what else changes when files are not remembered (SR-010). Folder ~/mc holds the probes, ~/sr008 those of evidence 14.
. ~/n4/n4-lib.sh
export DELAY_MS=1
cp ~/mc/carrier-stand-in-delayed.mjs $T/carrier-stand-in.mjs
BASE=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer
FILES=acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3
timed() { local a=$(now); bash -c "$2" >/dev/null 2>&1; echo "  $(perl -e "printf '%6.2f', $(now)-$a") s  $1"; }
open_share() { MACOPTS=$BASE,$1; clean_all; rm -rf $T/disk; start_share $T/disk --make; start_door a; link a; mount_door a $M; start_door b; link b; mount_door b $N; [ "$(mounted $M)" = 1 ] || echo "NOT MOUNTED"; }
for o in actimeo=3 $FILES $FILES,nonegnamecache; do
  echo; echo "== $o"; open_share $o
  python3 ~/mc/edit-more.py $T/disk $M 15
  [ $o = actimeo=3 ] || python3 ~/mc/edit-existing.py $T/disk $M 5 | awk -F'edit: ' '{print "  edit: " $2}' | sort | uniq -c
  mkdir -p $M/w; cd $M/w
  timed "500 small files written" 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
  timed "git init, add, commit of them" 'git init -q . && git add -A && git -c user.name=x -c user.email=e@e commit -qm one'
  timed "git status, five times" 'for i in 1 2 3 4 5; do git status --porcelain; done'
  timed "200 MB written" 'dd if=/dev/zero of=big bs=1048576 count=200'
  timed "200 MB read" 'cat big'
  cd ~
done
echo; echo "== storage away (n4-away.sh), $FILES"; export DELAY_MS=0
open_share $FILES; bash $T/n4-away.sh
clean_all
sed "s/actimeo=3/$FILES/" ~/sr008/saves.sh > ~/sr008/saves-new.sh; sed "s/actimeo=3/$FILES/" ~/sr008/many-saves.sh > ~/sr008/many-new.sh; sed "s/actimeo=3/$FILES/" ~/sr008/agent-shapes.sh > ~/sr008/shapes-new.sh
for s in saves-new many-new shapes-new; do echo; echo "== $s.sh, $FILES"; bash ~/sr008/$s.sh ~/sr008; done
