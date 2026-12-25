cd ~; O=acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3,nonegnamecache
cp ~/mc/afs-learn ~/mc/afs-built; export PROBE_STATS=$HOME/mc/stats
bash ~/mc/writing.sh 1 $O; echo "calls: $(cat ~/mc/stats)"
export PROBE_LEARN=1; bash ~/mc/writing.sh 1 $O; echo "calls: $(cat ~/mc/stats)"
