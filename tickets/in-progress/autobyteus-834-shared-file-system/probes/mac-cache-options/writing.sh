# autobyteus-834, macOS test VM: how much slower writing many files is with the built options and program, by how a program writes (QR-002).
. ~/n4/n4-lib.sh
cp ~/mc/afs-built ~/t/autobyteus-file-server; export DELAY_MS=${1:-0}
BASE=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer
FILES=acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3
cp ~/mc/carrier-stand-in-delayed.mjs $T/carrier-stand-in.mjs
timed() { local a=$(now); bash -c "$2" >/dev/null 2>&1; echo "  $(perl -e "printf '%6.2f', $(now)-$a") s  $1"; }
rm -rf ~/src ~/src.git; mkdir ~/src; for d in $(seq 1 20); do mkdir ~/src/d$d; for f in $(seq 1 25); do head -c 4096 /dev/urandom > ~/src/d$d/f$f; done; done
(cd ~/src && git init -q . && git add -A && git -c user.name=x -c user.email=e@e commit -qm one); git clone -q --bare ~/src ~/src.git; tar -C ~/src -cf ~/src.tar $(cd ~/src; ls)
echo "delay each way ${1:-0} ms, 500 files of 4 KB, $($PROG version)"
for o in ${2:-actimeo=3 $FILES,nonegnamecache $FILES actimeo=3 $FILES,nonegnamecache}; do
  echo "== $o"; MACOPTS=$BASE,$o; clean_all; rm -rf $T/disk; start_share $T/disk --make; start_door a; link a; mount_door a $M; mkdir -p $M/w; cd $M/w; export S=$HOME/src
  timed "cp, file by file" 'mkdir a; for d in $S/d*; do for f in $d/*; do cp $f a/${d##*/}-${f##*/}; done; done'
  timed "cp -R" 'mkdir b; cp -R $S/d* b/'
  timed "tar unpacks" 'mkdir c; tar -xf $S.tar -C c; [ $(find c -type f | wc -l) = 500 ] || echo INCOMPLETE >&2'
  timed "git clone" 'git clone -q $S.git e'
  timed "python writes" 'mkdir f; python3 -c "for i in range(500): open(f\"f/{i}\",\"w\").write(\"x\"*4096)"'
  timed "node writes" 'mkdir g; node -e "for(let i=0;i<500;i++)fs.writeFileSync(\"g/\"+i,\"x\".repeat(4096))"'
  timed "temporary file and rename, python" 'mkdir h; python3 -c "
import os
for i in range(500):
  open(f\"h/{i}.t\",\"w\").write(\"x\"*4096); os.rename(f\"h/{i}.t\",f\"h/{i}\")"'
  cd ~
done; clean_all
