#!/bin/bash
# run-tom.sh <script file>: runs it in linux-c as the ordinary user tom
/Users/normy/.cache/mac-vm-834/t.sh exec -i linux-c bash -c 'cat > /tmp/t.sh; chmod 644 /tmp/t.sh; sudo -iu tom timeout 100 bash /tmp/t.sh' < "$1" 2>&1 | grep -v Terminated | head -80
