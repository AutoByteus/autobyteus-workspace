#!/bin/bash
# macOS, round 2 (AC-008, QR-002): round-trip time through the share, a big file this Mac did not write read in small
# pieces, and 500 small files timed three times. The listings part is e19-work.sh.
set -u
S=/Volumes/autobyteus-files/projects
now() { /usr/bin/python3 -I -c 'import time; print(time.time())'; }
sec() { /usr/bin/python3 -I -c "print('%.1f' % ($(now) - $1))"; }
/usr/bin/python3 -I - <<'PY'
import os, time, statistics
s = '/Volumes/autobyteus-files/projects'
names = [f'{s}/rtt/f{i}' for i in range(200)]
took = []
for p in names:
    t = time.perf_counter(); os.stat(p); took.append((time.perf_counter() - t) * 1000)
took.sort()
print(f'a look at a file the storage computer answers: median {statistics.median(took):.2f} ms, 9 of 10 under {took[179]:.2f} ms')
PY
ping -c 20 -i 0.2 192.168.64.1 | tail -1 | sed 's/^/ping Mac to the forwarder: /'
t=$(now); n=$(dd if=$S/made-on-office-a bs=8k 2>/dev/null | shasum -a 256 | cut -c1-16); echo "200 MB made on the storage computer, read 8 KB at a time in $(sec $t) s, sum $n"
t=$(now); n=$(cat $S/made-on-office-b | shasum -a 256 | cut -c1-16); echo "another 200 MB, read with cat in $(sec $t) s, sum $n"
L=$(mktemp -d); mkdir $L/small && for i in $(seq 1 500); do head -c 4096 /dev/urandom > $L/small/s$i; done
dd if=/dev/urandom of=$L/big bs=1048576 count=200 2>/dev/null
rm -rf $S/e03-r2; mkdir $S/e03-r2
for k in 1 2 3; do t=$(now); cp -R $L/small $S/e03-r2/small$k && sync; echo "500 small files (4 KB) written, run $k: $(sec $t) s"; done
for k in 1 2; do t=$(now); cp $L/big $S/e03-r2/big$k && sync; echo "200 MB written, run $k: $(sec $t) s"; done
echo "contents: $(diff -r -x '._*' $L/small $S/e03-r2/small3 >/dev/null && cmp $L/big $S/e03-r2/big2 && echo same || echo DIFFERENT)"
cd $S/e03-r2/small1 && git init -q . && git config user.email e@e && git config user.name e
t=$(now); git add -A && git commit -qm many; echo "git add and commit of the 500 files: $(sec $t) s"
t=$(now); git status --porcelain | wc -l | tr -d ' ' | sed 's/^/git status lines: /'; echo "git status took $(sec $t) s"
rm -rf $L
