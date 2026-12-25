#!/usr/bin/env bash
# Logs the test user in at the machine's own login screen and waits until its session is up.
R=/var/tmp/ab60-vm-round2; cd "$(dirname "$0")" || exit 1
up() { $R/ssh.sh 'loginctl list-sessions --no-legend | grep -q " tester seat0 "' ; }
up && { echo "already logged in"; exit 0; }
python3 -I vm.py key shift; sleep 5
python3 -I vm.py click 640 350; sleep 8
for attempt in 1 2 3; do
  python3 -I vm.py type "$(cat $R/tester-password)"; python3 -I vm.py key ret
  for i in $(seq 12); do sleep 2; up && { sleep 8; echo "logged in (attempt $attempt)"; exit 0; }; done
  python3 -I vm.py key shift; sleep 3
done
echo "login failed"; exit 1
