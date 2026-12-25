#!/bin/bash
# J-04, J-03, J-05 (root): B is a teammate's computer for A, so both rows offer Pair.
cd /home/labuser/lab
A() { sudo -u labuser timeout 120 node drive.mjs a act.mjs "$@"; }
AR() { sleep 1; sudo -u labuser timeout 120 node drive.mjs a rows.mjs "$@"; }
B() { sudo -u labuser timeout 120 node drive.mjs b act.mjs "$@"; }
BOPEN() { sudo -u labuser timeout 120 node drive.mjs b reopen.mjs "$@"; }
AOPEN() { sudo -u labuser timeout 120 node drive.mjs a reopen.mjs "$@"; }
step() { echo; echo "--- $*"; }
step "setup: remove the J-02 pairing on both computers; B is a teammate's computer"
sudo -u labuser timeout 120 node drive.mjs a unpair.mjs; sudo -u labuser timeout 120 node drive.mjs b unpair.mjs
echo '{"joined":true,"accounts":{"b":"bob@example.com"}}' > /home/lab/a/lab-control.json
echo '{"joined":true,"accounts":{"a":"bob@example.com"}}' > /home/lab/b/lab-control.json
sleep 2; AOPEN; AR J-04-a-both-rows.png
step "J-04 1. A clicks Pair on the private-network row"; A click private-network-pair-computer-b; A wait private-network-cancel-computer-b; AR; BOPEN
step "J-04 2. A then clicks Pair on the local-network row"; A click local-network-pair-computer-b; A wait local-network-cancel-computer-b; AR J-04-a-waiting-local.png; BOPEN J-04-b-one-request-local.png
step "J-04 3. the other way round: Pair on the private-network row again"; A click private-network-pair-computer-b; A wait private-network-cancel-computer-b; AR J-04-a-waiting-private.png; BOPEN
step "J-03 1. A cancels the waiting request"; A click private-network-cancel-computer-b; A gone private-network-cancel-computer-b; AR; BOPEN; A state after-cancel
step "J-03 2. A asks on the local row and B's owner rejects"; A click local-network-pair-computer-b; A wait local-network-cancel-computer-b; BOPEN
sudo -u labuser timeout 60 node drive.mjs b reject.mjs; sleep 12; AR J-03-a-declined.png; A lists; A state after-reject; B state after-reject
step "J-05 1. A asks on the private-network row"; AOPEN >/dev/null; A click private-network-pair-computer-b; A wait private-network-cancel-computer-b; BOPEN
step "J-05 2. B's owner accepts"; B click private-network-accept-computer-a; B gone private-network-accept-computer-a
sleep 10; A state after-accept; B state after-accept; AOPEN >/dev/null; A lists J-05-a-paired.png
