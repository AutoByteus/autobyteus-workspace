# Every file of a data root (except logs) with its hash, and every row of every SQLite table. Usage: python3 -I inventory.py <root> <out.json>
import hashlib, json, os, shutil, sqlite3, sys, tempfile
root, out = sys.argv[1], sys.argv[2]
files, dbs = {}, {}
for base, dirs, names in os.walk(os.path.join(root, 'server-data')):
    dirs[:] = [d for d in dirs if d not in ('logs',)]
    for n in names:
        p = os.path.join(base, n); rel = os.path.relpath(p, root)
        if os.path.islink(p) or not os.path.isfile(p): continue
        data = open(p, 'rb').read()
        files[rel] = [len(data), hashlib.sha256(data).hexdigest()]
        if data[:16] == b'SQLite format 3\x00':
            tmp = tempfile.mkdtemp(dir=os.path.dirname(out))
            for suffix in ('', '-wal', '-shm'):
                if os.path.exists(p + suffix): shutil.copy(p + suffix, os.path.join(tmp, 'db' + suffix))
            con = sqlite3.connect(os.path.join(tmp, 'db'))
            tables = {}
            for (t,) in con.execute("select name from sqlite_master where type='table' order by name"):
                try: tables[t] = sorted(hashlib.sha256(repr(r).encode()).hexdigest() for r in con.execute(f'select * from "{t}"'))
                except Exception as e: tables[t] = ['unreadable: ' + type(e).__name__]
            con.close(); shutil.rmtree(tmp)
            dbs[rel] = tables
json.dump({'files': files, 'dbs': dbs}, open(out, 'w'))
print('files', len(files), 'databases', {k: sum(len(v) for v in t.values()) for k, t in dbs.items()})
