# autobyteus-834: does a shorter memory in the macOS file client help git, and what does it cost? Runs in the macOS test VM.
# usage: run.sh <delay each way, ms>
. ~/n4/n4-lib.sh
export DELAY_MS=$1
BASE=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer
cp ~/mc/carrier-stand-in-delayed.mjs $T/carrier-stand-in.mjs
timed() { local a=$(now); bash -c "$2" >/dev/null 2>&1; echo "  $(perl -e "printf '%6.2f', $(now)-$a") s  $1"; }
one() {
  echo; echo "== $1: $2"
  MACOPTS=$BASE,$2
  clean_all; chmod -R u+w $T/disk 2>/dev/null; rm -rf $T/disk
  start_share $T/disk --make; start_door a; link a; mount_door a $M || return
  python3 ~/mc/git-after-another.py $T/disk $M 40
  python3 ~/mc/seen-after.py $T/disk $M
  mkdir -p $M/w; cd $M/w
  timed "500 small files written" 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
  timed "git init, add, commit of them" 'git init -q . && git add -A && git -c user.name=x -c user.email=e@e commit -qm one'
  timed "git status, five times" 'for i in 1 2 3 4 5; do git status --porcelain; done'
  timed "a project of 2000 files in 200 folders unpacked" 'mkdir p && tar -xf ~/mc/p.tar -C p'
  timed "ls -lR of it, five times" 'for i in 1 2 3 4 5; do ls -lR p; done'
  timed "grep -r in it, five times" 'for i in 1 2 3 4 5; do grep -r nothing p; done'
  cd ~
}
echo "delay each way: $1 ms"; sw_vers -productVersion; $PROG version
one "today's design" actimeo=3
one "one second" actimeo=1
one "folders not remembered" acregmin=3,acregmax=3,acdirmin=0,acdirmax=0,acrootdirmin=0,acrootdirmax=0
one "no unknown names remembered" actimeo=3,nonegnamecache
one "nothing remembered" noac
clean_all
