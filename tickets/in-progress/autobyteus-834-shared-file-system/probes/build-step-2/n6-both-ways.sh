# autobyteus-834 N-6, two Linux VMs that share to each other and copy a big file to each other at the same moment. Both
# kernels then hold unsent data while their own storage program has to write: the circular wait of one kernel, across two.
#   up: this VM's share with storage-side.mjs, and the source file.   mount <port>: the other VM's share, at the host relay.
#   copy: 900 MB onto the other VM's share.   check: the checksum of the source and of what arrived here.   down.
. ~/n4/n4-lib.sh
cd ~
case $1 in
  up)
    stop $T/storage-side.pid; clean_all > /dev/null 2>&1; rm -rf $T/disk $T/src
    start_share $T/disk --make; mkdir -p $T/disk/w
    nohup node $T/storage-side.mjs $T/share.sock $T/disk/w/cut > $T/storage-side.log 2>&1 < /dev/null & echo $! > $T/storage-side.pid
    dd if=/dev/urandom of=$T/src bs=1M count=900 2>/dev/null; echo "up: $($PROG version)" ;;
  mount)
    export SHARE=tcp:192.168.64.1:$2; start_door a; link a; mount_door a $M; mkdir -p $M/w; rm -f $M/w/cut; echo "mounted: $(mounted $M)" ;;
  copy)
    a=$(now); dd if=$T/src of=$M/w/cut bs=1M 2>/dev/null; copy=$?; sync $M/w/cut; flushed=$?
    echo "copy $copy, sync $flushed, $(perl -e "printf '%.1f', $(now)-$a") s" ;;
  check) echo "source $(cksum < $T/src); arrived here $(cksum < $T/disk/w/cut)" ;;
  down) stop $T/storage-side.pid; clean_all; rm -rf $T/src $T/disk ;;
esac
