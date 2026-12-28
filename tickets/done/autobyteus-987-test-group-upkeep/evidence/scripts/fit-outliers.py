import json,re,collections,importlib.util,sys,io,contextlib
src=open('/tmp/987fit.py').read()
with contextlib.redirect_stdout(io.StringIO()): exec(src)
GEN={'server-lifecycle','web-shell'}
short=lambda p:p.replace('autobyteus-server-ts/','S/').replace('autobyteus-web/','W/').replace('autobyteus-ts/','T/')
rows=collections.defaultdict(list)
for f,(g,s) in res.items():
    o=collections.Counter(x for x in map(owner,s) if x and x not in GEN)
    if not o or g in GEN|{'others','migrations','phone','ts-other'}: continue
    top,n=o.most_common(1)[0]
    own=o.get(g,0)
    if own==0 or (n>=3*own and n>=3): rows[g].append((short(f),own,o.most_common(3)))
print(sum(map(len,rows.values())))
for g in sorted(rows):
    print('##',g)
    for r in sorted(rows[g]): print('  ',r[0],'own',r[1],' '.join(f'{a}:{b}' for a,b in r[2]))
