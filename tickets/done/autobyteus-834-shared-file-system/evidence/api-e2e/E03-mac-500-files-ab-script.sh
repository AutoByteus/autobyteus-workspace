#!/bin/bash
# macOS: 500 small files (4 KB) into the share, three times, with the NFS calls macOS made. usage: e03-ab.sh <label>
set -u
L=$(mktemp -d); mkdir $L/small && for i in $(seq 1 500); do head -c 4096 /dev/urandom > $L/small/s$i; done
S=/Volumes/autobyteus-files/projects/ab-$1; rm -rf $S; mkdir $S
for k in 1 2 3; do
  /usr/bin/python3 -I - $L/small $S/small$k <<'PY'
import subprocess, sys, time, re
def calls():
    out = subprocess.run(['nfsstat', '-c'], capture_output=True, text=True).stdout.splitlines()
    counts = {}
    for i, line in enumerate(out):
        names = line.split()
        if names and all(re.fullmatch(r'[A-Za-z]+', n) for n in names) and i + 1 < len(out):
            values = out[i + 1].split()
            if len(values) == len(names) and all(v.isdigit() for v in values):
                for n, v in zip(names, values):
                    counts.setdefault(n, int(v))
    return counts
before = calls(); t = time.monotonic()
subprocess.run(['cp', '-R', sys.argv[1], sys.argv[2]], check=True); subprocess.run(['sync'])
took = time.monotonic() - t; after = calls()
made = {n: after[n] - before.get(n, 0) for n in after if after[n] - before.get(n, 0) > 20}
print(f'500 small files: {took:.1f} s; calls macOS made: ' + ', '.join(f'{n} {v}' for n, v in sorted(made.items(), key=lambda x: -x[1])))
PY
done
rm -rf $L
