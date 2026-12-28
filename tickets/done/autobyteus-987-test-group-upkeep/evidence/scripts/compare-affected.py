"""AC-005: compares two run-affected.sh outputs test by test: file (through the moves), full name and status.

usage: compare-affected.py <before-dir> <after-dir> <moves.txt>
Exits 1 on any difference, and when either side has no tests, so an empty result cannot look equal.
"""
import json, os, sys
from collections import Counter

before, after, moves_file = sys.argv[1:4]
moves = dict(l.rstrip('\n').split(' -> ') for l in open(moves_file, encoding='utf-8') if ' -> ' in l)


def load(folder, mapped):
    tests, files = Counter(), Counter()
    for name in sorted(os.listdir(folder)):
        if not name.endswith('.json'):
            continue
        for f in json.load(open(os.path.join(folder, name), encoding='utf-8'))['testResults']:
            path = f['name']
            path = path[path.index('/autobyteus-server-ts/' if '/autobyteus-server-ts/' in path else '/autobyteus-web/') + 1:]
            path = moves.get(path, path) if mapped else path
            files[path] += 1
            for a in f['assertionResults']:
                tests[path, a['fullName'], a['status']] += 1
    probe = os.path.join(folder, 'web-probe', 'result.json')
    for case, row in json.load(open(probe, encoding='utf-8'))['cases'].items():
        if isinstance(row, dict) and 'title' in row:
            tests['web-probe', f"{case} {row['title']}", row['result']] += 1
    files['web-probe'] += 1
    return tests, files


b, fb = load(before, True)
a, fa = load(after, False)
for label, t, f in (('before', b, fb), ('after', a, fa)):
    print(f"{label}: {sum(t.values())} tests in {len(f)} files; statuses {dict(Counter(s for (_, _, s), n in t.items() for _ in range(n)))}")
for f in sorted(set(fb) ^ set(fa)):
    print('FILE ON ONE SIDE', f)
for label, diff in (('ONLY BEFORE', b - a), ('ONLY AFTER', a - b)):
    for (f, n, s), c in sorted(diff.items()):
        print(f'{label} [{s}] {f} :: {n} x{c}')
print('skipped files:')
for f in sorted(fa):
    rows = [s for (p, _, s), n in a.items() if p == f for _ in range(n)]
    if rows and all(s in ('skipped', 'pending', 'todo') for s in rows):
        print('  ', f, len(rows))
same = a == b and fa == fb and sum(a.values()) > 0
print('identical' if same else 'DIFFERENT')
sys.exit(0 if same else 1)
