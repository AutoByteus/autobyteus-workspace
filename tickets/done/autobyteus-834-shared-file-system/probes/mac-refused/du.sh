. ~/n4/n4-lib.sh; cp ~/sr008/carrier-stand-in.mjs $T/carrier-stand-in.mjs; cp ~/mc/autobyteus-file-server ~/t/autobyteus-file-server
MACOPTS=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,dumbtimer,acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3,nonegnamecache
csrutil status; id -un
fresh() { MACOPTS=$MACOPTS; clean_all; start_share $T/disk --make; start_door a; link a; mount_door a $M; echo "mounted $(mounted $M)"; }
try() { local a=$(now); "$@" 2>&1 | head -3; echo "   exit ${PIPESTATUS[0]}, $(perl -e "printf '%.2f', $(now)-$a") s, still mounted: $(mounted $M); folder kept: $(ls -ld $M 2>&1 | cut -c1-10)"; }
echo "== diskutil unmount"; fresh; try diskutil unmount $M
echo "== diskutil unmount force"; fresh; try diskutil unmount force $M
echo "== a program inside; plain, then force"; fresh; (cd $M && exec sleep 60) & sleep 1; try diskutil unmount $M; try diskutil unmount force $M; kill %1 2>/dev/null
echo "== the storage away (stream gone); force"; fresh; away a; sleep 1; try diskutil unmount force $M
echo "== the door gone; force"; fresh; unlink_ a; stop_door a; sleep 1; try diskutil unmount force $M
echo "== then mounted again"; fresh; echo hi > $M/again && cat $M/again
clean_all
