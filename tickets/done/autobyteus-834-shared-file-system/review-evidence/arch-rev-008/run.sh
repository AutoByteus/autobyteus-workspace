#!/bin/bash
# macOS test VM only. usage: run.sh <folder with planned, corrected (programs), n4-lib.sh, carrier-stand-in-delayed.mjs, own-and-cut.py>
HERE=$(cd "$1" && pwd); . $HERE/n4-lib.sh; T=$HOME/n4r8; mkdir -p $T; export DELAY_MS=1; cp $HERE/carrier-stand-in-delayed.mjs $T/carrier-stand-in.mjs
MACOPTS=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer,acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3,nonegnamecache
for w in "planned 0s" "planned 50ms" "corrected 50ms"; do set -- $w; PROG=$HERE/$1; export PROBE_KEEP=$2
  clean_all; rm -rf $T/disk; start_share $T/disk --make; start_door a; link a; mount_door a $M; [ "$(mounted $M)" = 1 ] || { echo NOT MOUNTED; exit 1; }
  echo "== rule: $1, answers repeated for $2"; python3 $HERE/own-and-cut.py $T/disk $M 20; done; clean_all
