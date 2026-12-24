#!/bin/bash
# J-09 (root): computer e (home LAN, no private network, never ran AutoByteus) adds B with B's code and B's local address.
cd /home/labuser/lab
D() { sudo -u labuser timeout 180 node drive.mjs "$@"; }
step() { echo; echo "--- $*"; }
if ! ip netns list | grep -q "^e "; then
  ip netns add e; ip netns exec e ip link set lo up
  ip link add v-e type veth peer name p-e; ip link set p-e netns e; ip netns exec e ip link set p-e name eth0
  ip link set v-e master br-home; ip link set v-e up
  ip netns exec e ip addr add 10.77.0.15/24 dev eth0; ip netns exec e ip link set eth0 up; ip netns exec e ip route add default via 10.77.0.1
  install -d -o lab -g lab /home/lab/e; echo '{}' > /home/lab/e/lab-env.json
  nohup ip netns exec e ping -i 5 -q 10.77.0.1 </dev/null >/dev/null 2>&1 &
fi
./lab.sh stop-app e 2>/dev/null; ./lab.sh fresh e; ./lab.sh app e; sleep 45
printf 'e interfaces: '; ip netns exec e node -e 'console.log(Object.entries(require("os").networkInterfaces()).map(([k,v])=>k+" "+v.filter(a=>a.family==="IPv4").map(a=>a.address).join(",")).join(" | "))'
printf 'from e, B at its tailnet address: '; ip netns exec e curl -s -o /dev/null -w '%{http_code}\n' --max-time 3 http://100.64.0.2:29695/rest/remote-access/status || echo "unreachable"
rm -f /tmp/j09.pcap; tcpdump -n -s0 -i br-home -w /tmp/j09.pcap 'tcp port 29695 and host 10.77.0.15' 2>/dev/null & TD=$!; sleep 1
step "B's owner creates an access code"; D b code.mjs secret/b-code.txt
step "e: the Add node form"; D e addform.mjs secret/b-code.txt
sleep 3; kill $TD; wait $TD 2>/dev/null
step "requests e sent on the home LAN"; ./http-lines.sh /tmp/j09.pcap 100 | grep "^ *[0-9]* 10.77.0.15" 
