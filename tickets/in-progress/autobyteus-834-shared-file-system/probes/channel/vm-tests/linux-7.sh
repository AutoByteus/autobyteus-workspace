cut -d. -f1 /proc/uptime; . ~/p/vm-lib.sh; cd ~/p; : > client.log; mkdir -p $M/w
for cut in yes yes yes; do echo "== cut: $cut"; echo "--$cut" >> client.log; [ $cut = yes ] && { (sleep 1; storage_stop; sleep 3; storage) & }; dd if=/dev/urandom of=$M/w/c bs=1M count=900 2>/dev/null & D=$!
for i in $(seq 1 45); do kill -0 $D 2>/dev/null || break; sleep 1; echo -n "$(( $(stat -c %s ~/disk/w/c 2>/dev/null || echo 0) >> 20 )) "; done; echo; rm $M/w/c; done; grep -v loop client.log
