# Is every row and file the old version wrote still there? Usage: python3 -I compare-data.py before.json after.json
import ast, json, sys
b, a = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
for db, tables in b['dbs'].items():
    after = a['dbs'].get(db)
    if after is None: print('MISSING DB', db); continue
    for t, old in tables.items():
        new = after.get(t)
        if new is None: print('MISSING TABLE', db, t); continue
        lost = [c for c in old['columns'] if c not in new['columns']]
        added = [c for c in new['columns'] if c not in old['columns']]
        pick = [new['columns'].index(c) for c in old['columns'] if c in new['columns']]
        have = {}
        for r in new['rows']:
            row = ast.literal_eval(r); key = repr(tuple(row[i] for i in pick)); have[key] = have.get(key, 0) + 1
        gone = []
        for r in old['rows']:
            if have.get(r, 0): have[r] -= 1
            else: gone.append(r)
        extra = len(new['rows']) - (len(old['rows']) - len(gone))
        if lost or added or gone or extra:
            print(f'{db} {t}: rows {len(old["rows"])} -> {len(new["rows"])}; unchanged {len(old["rows"]) - len(gone)}; changed-or-gone {len(gone)}; new {extra}'
                  + (f'; columns added {added}' if added else '') + (f'; COLUMNS LOST {lost}' if lost else ''))
    for t in after:
        if t not in tables: print(f'{db} {t}: NEW TABLE with {len(after[t]["rows"])} rows')
bf, af = b['files'], a['files']
print('files', len(bf), '->', len(af), '| removed', sorted(set(bf) - set(af)), '| added', sorted(set(af) - set(bf)))
print('changed files', sorted(k for k in set(bf) & set(af) if bf[k] != af[k]))
