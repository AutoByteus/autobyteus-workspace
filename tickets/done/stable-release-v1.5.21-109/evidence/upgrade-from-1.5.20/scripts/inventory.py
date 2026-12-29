# Every file of the node's data folder (except logs) with its hash, and every row of every SQLite table.
# Usage (inside the container): python3 -I inventory.py <data dir> <out.json>
import hashlib, json, os, shutil, sqlite3, sys, tempfile
root, out = sys.argv[1], sys.argv[2]
files, dbs = {}, {}
for base, dirs, names in os.walk(root):
    dirs[:] = [d for d in dirs if d not in ('logs',)]
    for n in names:
        p = os.path.join(base, n); rel = os.path.relpath(p, root)
        if os.path.islink(p) or not os.path.isfile(p): continue
        data = open(p, 'rb').read()
        files[rel] = [len(data), hashlib.sha256(data).hexdigest()]
        if data[:16] == b'SQLite format 3\x00':
            tmp = tempfile.mkdtemp()
            for suffix in ('', '-wal', '-shm'):
                if os.path.exists(p + suffix): shutil.copy(p + suffix, os.path.join(tmp, 'db' + suffix))
            con = sqlite3.connect(os.path.join(tmp, 'db'))
            tables = {}
            for (t,) in con.execute("select name from sqlite_master where type='table' order by name"):
                columns = [c[1] for c in con.execute(f'pragma table_info("{t}")')]
                tables[t] = {'columns': columns, 'rows': sorted(repr(r) for r in con.execute(f'select * from "{t}"'))}
            con.close(); shutil.rmtree(tmp)
            dbs[rel] = tables
json.dump({'files': files, 'dbs': dbs}, open(out, 'w'))
print('files', len(files), 'databases', {k: sum(len(v['rows']) for v in t.values()) for k, t in dbs.items()})
