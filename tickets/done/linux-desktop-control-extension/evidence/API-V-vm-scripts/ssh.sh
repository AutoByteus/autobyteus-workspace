#!/usr/bin/env bash
exec ssh -i /var/tmp/ab60-vm-round2/ssh/id -p 2260 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o ConnectTimeout=8 tester@127.0.0.1 "$@"
