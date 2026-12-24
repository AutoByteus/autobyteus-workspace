#!/bin/bash
# J-03 (root): A asks on the local row and cancels; B's owner, who has not been told, then presses Accept.
cd /home/labuser/lab
A() { sudo -u labuser timeout 120 node drive.mjs a act.mjs "$@"; }
step() { echo; echo "--- $*"; }
sudo -u labuser timeout 120 node drive.mjs a unpair.mjs; sudo -u labuser timeout 120 node drive.mjs b unpair.mjs
sleep 2
step "A asks on the local row"; sudo -u labuser timeout 120 node drive.mjs a reopen.mjs >/dev/null; A click local-network-pair-computer-b; A wait local-network-cancel-computer-b; sudo -u labuser timeout 120 node drive.mjs b reopen.mjs
step "A cancels"; A click local-network-cancel-computer-b; A gone local-network-cancel-computer-b; A state after-cancel
step "B's owner presses Accept"; sudo -u labuser timeout 120 node drive.mjs b accept-stale.mjs
A state after-b-accept
