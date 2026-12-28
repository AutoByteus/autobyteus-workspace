#!/bin/bash
# S-01 (root): mDNS on the home bridge between computers, and none of the lab's on the VM's uplink.
cd /home/labuser/lab
UP=$(ip route show default | awk '{print $5; exit}')
echo "uplink: $UP"
for n in a b; do echo "interfaces as Node lists them on $n:"; ip netns exec $n node -e 'console.log(Object.entries(require("os").networkInterfaces()).map(([k,v])=>k+" "+v.filter(a=>a.family==="IPv4").map(a=>a.address+" mac="+a.mac).join(",")).join(" | "))'; done
timeout 45 tcpdump -n -i br-home udp port 5353 > /tmp/mdns-home.txt 2>/dev/null &
timeout 45 tcpdump -n -i $UP udp port 5353 > /tmp/mdns-up.txt 2>/dev/null &
sleep 2
sudo -u labuser timeout 120 node drive.mjs a lang.mjs zh-CN
sudo -u labuser timeout 120 node drive.mjs a j01a.mjs J-01-a-found-zh.png
wait
echo "home bridge: $(wc -l < /tmp/mdns-home.txt) mDNS packets; from 10.77.0.11: $(grep -c ' 10.77.0.11.5353 >' /tmp/mdns-home.txt), 10.77.0.12: $(grep -c ' 10.77.0.12.5353 >' /tmp/mdns-home.txt), 10.77.0.14: $(grep -c ' 10.77.0.14.5353 >' /tmp/mdns-home.txt), 10.88.: $(grep -c ' 10.88\.' /tmp/mdns-home.txt)"
grep -m3 "_autobyteus._tcp" /tmp/mdns-home.txt | cut -c1-240
echo "uplink: $(grep -c -E '10\.77\.|10\.88\.|autobyteus' /tmp/mdns-up.txt) packets with a lab address or AutoByteus name, of $(wc -l < /tmp/mdns-up.txt) mDNS packets"
