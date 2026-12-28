exec(open('/tmp/987.py').read())
g,l=cat('origin/personal'); fs=tree('origin/personal')
for G in ('collaboration','run-history','agent-runs','app-runtime','phone','projects','teams','runtime-management'):
    print('\n=====',G,g[G]['title']); print('\n'.join(x[:420] for x in g[G]['text'][:3]))
    ln=collections.OrderedDict()
    for p in fs:
        if groupOf(p,l)==G:
            d=p
            while '/' in d:
                d=d.rsplit('/',1)[0]
                if d+'/' in l: break
            ln.setdefault(d,[]).append(p[len(d)+1:])
    for d,v in ln.items(): print(f'  {d} [{len(v)}]: '+', '.join(re.sub(r"(\.integration|\.e2e|\.built-server)?\.(test|spec)\.\w+$|\.mjs$","",x) for x in v)[:420])
