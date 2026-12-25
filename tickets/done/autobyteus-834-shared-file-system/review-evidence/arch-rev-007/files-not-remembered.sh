#!/bin/bash
# ARCH-REV-007 probe, macOS test VM only: folders remembered for 3 s, files not. Edits, git, and the cost, as in probes/mac-cache-options/run.sh.
HERE=$(cd "$1" && pwd); . $HERE/n4-lib.sh; PROG=$HERE/autobyteus-file-server; T=$HOME/n4r7; mkdir -p $T; export DELAY_MS=1
cp $HERE/carrier-stand-in-delayed.mjs $T/carrier-stand-in.mjs
BASE=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer
[ -f $T/p.tar ] || { mkdir -p $T/p; for d in $(seq 1 200); do mkdir -p $T/p/d$d; for f in $(seq 1 10); do head -c 2000 /dev/urandom | base64 > $T/p/d$d/f$f; done; done; tar -C $T/p -cf $T/p.tar .; }; export P=$T/p.tar
timed() { local a=$(now); bash -c "$2" >/dev/null 2>&1; echo "  $(perl -e "printf '%6.2f', $(now)-$a") s  $1"; }
one() { echo; echo "== $1: $2"; MACOPTS=$BASE,$2; clean_all; rm -rf $T/disk; start_share $T/disk --make; start_door a; link a; mount_door a $M || return
  [ "$3" = cost ] || python3 $HERE/edit-existing.py $T/disk $M 15
  python3 $HERE/git-after-another.py $T/disk $M 20
  python3 $HERE/seen-after.py $T/disk $M
  mkdir -p $M/w; cd $M/w
  timed "500 small files written" 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
  timed "git init, add, commit of them" 'git init -q . && git add -A && git -c user.name=x -c user.email=e@e commit -qm one'
  timed "git status, five times" 'for i in 1 2 3 4 5; do git status --porcelain; done'
  timed "a project of 2000 files in 200 folders unpacked" 'mkdir p && tar -xf $P -C p'
  timed "ls -lR of it, five times" 'for i in 1 2 3 4 5; do ls -lR p; done'
  timed "grep -r in it, five times" 'for i in 1 2 3 4 5; do grep -r nothing p; done'; cd ~; }
sw_vers -productVersion
one "files not remembered" acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3
one "the design, for the cost" actimeo=3 cost
one "files not remembered, for the cost again" acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3 cost
clean_all
