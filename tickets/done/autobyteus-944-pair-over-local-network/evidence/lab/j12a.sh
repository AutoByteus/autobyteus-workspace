#!/bin/bash
# J-12a (root): packet loss on B's link, both directions; many independent looks.
cd /home/labuser/lab
B=$(ip netns exec b ip -br -4 addr show eth0 | awk '{print $3}' | cut -d/ -f1)
W=/home/labuser/w/repo/autobyteus-server-ts
probe() { ip netns exec a setpriv --reuid=lab --regid=lab --init-groups env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/home/lab/a node $PWD/j12probe.mjs $B $1; }
echo "B is at $B"
for loss in 0 20 40; do
  tc qdisc del dev v-b root 2>/dev/null; ip netns exec b tc qdisc del dev eth0 root 2>/dev/null
  if [ $loss != 0 ]; then tc qdisc add dev v-b root netem loss $loss%; ip netns exec b tc qdisc add dev eth0 root netem loss $loss%; fi
  printf 'loss %s%% each direction: ' $loss; probe 60
done
tc qdisc del dev v-b root; ip netns exec b tc qdisc del dev eth0 root
echo "netem removed: $(tc qdisc show dev v-b | head -1)"
