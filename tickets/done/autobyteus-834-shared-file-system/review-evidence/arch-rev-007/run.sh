#!/bin/bash
# In a test VM only. usage: run.sh <folder with autobyteus-file-server, carrier-stand-in-delayed.mjs, n4-lib.sh, git-shapes.py, edit-existing.py> <rounds> [mac mount options for the cache]
HERE=$(cd "$1" && pwd); . $HERE/n4-lib.sh; PROG=$HERE/autobyteus-file-server; T=$HOME/n4r7; mkdir -p $T; export DELAY_MS=1
cp $HERE/carrier-stand-in-delayed.mjs $T/carrier-stand-in.mjs
uname -sr; $PROG version; git --version
mkdir -p $T/local; echo "== control: both on the local folder"; python3 $HERE/git-shapes.py $T/local $T/local 5
[ -n "${3:-}" ] && MACOPTS=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer,$3
clean_all; start_share $T/disk --make; start_door a; link a; mount_door a $M; [ "$(mounted $M)" = 1 ] || { echo "not mounted"; exit 1; }
echo "== on the mount ${3:-(options of the design)}"; python3 $HERE/git-shapes.py $T/disk $M $2
echo "== edits, control"; python3 $HERE/edit-existing.py $T/local $T/local 5; echo "== edits on the mount"; python3 $HERE/edit-existing.py $T/disk $M $2; clean_all
