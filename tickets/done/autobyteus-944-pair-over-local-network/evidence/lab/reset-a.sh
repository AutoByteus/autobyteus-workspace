#!/bin/bash
# (root) A has never run AutoByteus again; same account on both computers; B holds no pair.
cd /home/labuser/lab
echo '{"joined":true,"accounts":{}}' > /home/lab/a/lab-control.json; echo '{"joined":true,"accounts":{}}' > /home/lab/b/lab-control.json
./lab.sh stop-app a; ./lab.sh fresh a; ./lab.sh app a; sleep 45
sudo -u labuser timeout 150 node drive.mjs a s1.mjs | grep -E "installed" 
sudo -u labuser timeout 150 node drive.mjs b unpair.mjs
