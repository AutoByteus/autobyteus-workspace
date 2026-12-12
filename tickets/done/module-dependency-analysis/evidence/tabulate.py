"""Reproduce the 98 investigation tables, not a standing check. Python 3.10+."""
import collections as c
import json
import sys
from pathlib import Path

def components(nodes, edges):
    adj = {n: [] for n in nodes}
    for a,b in edges:
        adj[a].append(b)
    low, index, active, stack, groups = {}, {}, set(), [], []
    def visit(a):
        low[a] = index[a] = len(index)
        active.add(a)
        stack.append(a)
        for b in adj[a]:
            if b not in index:
                visit(b)
                low[a] = min(low[a],low[b])
            elif b in active:
                low[a] = min(low[a],index[b])
        if low[a] == index[a]:
            group = []
            while True:
                x = stack.pop()
                active.remove(x)
                group.append(x)
                if x == a:
                    break
            if len(group)>1:
                groups.append(sorted(group))
    for n in sorted(nodes):
        if n not in index:
            visit(n)
    return sorted(groups,key=lambda g:(-len(g),g))

def project(f,depth):
    return '/'.join(f.split('/')[:-1][:depth]) or '.'

def evidence(rows):
    cnt = c.Counter(k for f,n,t,k in rows)
    f,n,t,k = min(rows,key=lambda x:('VDT'.index(x[3]),x))
    return ['/'.join(str(cnt[q]) for q in 'TVD'), f'{f}:{n} -> {t} ({k})']

def table(name,header,rows):
    with (out/name).open('w',encoding='utf8',newline='') as stream:
        for row in [header.split(),*rows]:
            print(*row,sep='\t',file=stream)

raw = json.loads(Path(sys.argv[1]).read_text())
out = Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
manual = {}
for row in Path(__file__).with_name('assessments.tsv').read_text().splitlines():
    r,a,b,note = row.split('\t')
    assert (r,a,b) not in manual
    manual[r,a,b] = note
seen = set()
pairs,summary,groups,graph,counts = [],[],{},[],c.Counter()
for r,files in sorted(raw['scopes'].items()):
    if not files:
        raise ValueError('empty scope '+r)
    rec = [(f,n,t,k) for s,f,n,t,k in raw['records'] if s==r]
    groups[r]={'file':components(files,{(f,t) for f,n,t,k in rec}),
               'fileWithoutT':components(files,{(f,t) for f,n,t,k in rec if k!='T'})}
    value_group = {f:i for i,g in enumerate(groups[r]['fileWithoutT']) for f in g}
    def links(vals):
        return {value_group[f] for f,_,t,k in vals if k!='T' and f in value_group and value_group[f]==value_group.get(t)}
    for depth in (1,2,3):
        m = {f:project(f,depth) for f in files}
        edges = c.defaultdict(list)
        for f,n,t,k in rec:
            if m[f]!=m[t]:
                edges[m[f],m[t]].append((f,n,t,k))
        nodes = set(m.values())
        scc = components(nodes,edges)
        groups[r][depth]=scc
        hubs,causes = c.Counter(),c.Counter()
        for (a,b),vals in sorted(edges.items()):
            graph.append([r,depth,a,b,evidence(vals)[0]])
            if a>=b or (b,a) not in edges:
                continue
            back = edges[b,a]
            only = [side for side,v in [('left',vals),('right',back)] if all(k=='T' for f,n,t,k in v)]
            if only:
                label = 'T:type-only outbound from '+' and '.join(only)
            else:
                label = manual[r,a,b]
                seen.add((r,a,b))
            both = bool(links(vals) & links(back))
            pairs.append([r,depth,a,b,label,int(both),*evidence(vals),*evidence(back)])
            hubs.update([a,b])
            causes[label[0]]+=1
        counts.update(causes)
        summary.append([r,depth,len(files),len(nodes),len(edges),sum(causes.values()),
            *[causes[k] for k in 'TLCMP'],','.join(str(len(g)) for g in scc) or '-',
            ','.join(f'{k}:{v}' for k,v in hubs.most_common(5)) or '-'])
assert seen==set(manual)
table('summary.tsv','root depth files modules edges pairs T L C M P SCC-sizes top-by-pairs',summary)
table('pairs.tsv','root depth left right assessment valueLinked L-R:T/V/D leftWitness R-L:T/V/D rightWitness',pairs)
table('edges.tsv','root depth from to T/V/D',graph)
table('exceptions.tsv','file line non-source-or-computed',raw['issues'])
def package(r):
    return r.removesuffix('/src')
cross = c.Counter((package(a),package(b)) for a,b,*_ in raw['cross'])
table('packages.tsv','from to occurrences',[(a,b,n) for (a,b),n in sorted(cross.items())])
groups['packages']=components({x for edge in cross for x in edge},cross)
(out/'components.json').write_text(json.dumps(groups,indent=1)+'\n')
print(sum(map(len,raw['scopes'].values())),len(pairs),counts)
