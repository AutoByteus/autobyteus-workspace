. ~/p/vm-lib.sh; H="sudo -n /usr/local/lib/autobyteus-files/helper"; $H unmount projects; $H unmount second; pkill -f node.mjs; pkill -f own-linux; sleep .3; files linux
export NODE_OPTIONS="--import /home/tom/p/delay.mjs"; : > client.log; : > storage.log; storage; client; $H mount projects $DOOR $TOKEN; mkdir -p $M/w
echo "== write a big file"; dd if=/dev/zero of=$M/w/huge bs=1M count=${BIG:-1500} 2>&1 | tail -1; sync $M/w/huge; echo "== read it back (cache dropped by a new mount)"; $H unmount projects; client; $H mount projects $DOOR $TOKEN; dd if=$M/w/huge of=/dev/null bs=1M 2>&1 | tail -1; sleep 5; rm $M/w/huge
echo "== many small files"; mkdir $M/s; cd $M/s; took bash -c 'for i in $(seq 1 6000); do echo "f$i" > f$i; done'; cd ~/p
echo "storage computer:"; grep loop storage.log; echo "connected computer:"; grep loop client.log
