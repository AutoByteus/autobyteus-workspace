#!/usr/bin/env bash
# runlog.py on the test machine, records newer than $1 (epoch seconds of its clock).
cd "$(dirname "$0")" && /var/tmp/ab60-vm-round2/ssh.sh "python3 - $1" < runlog.py
