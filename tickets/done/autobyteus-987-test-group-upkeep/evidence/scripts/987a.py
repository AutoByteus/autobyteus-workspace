exec(open('/tmp/987.py').read())
revs={'823 (12-13)':git('log','-1','--first-parent','--until=2026-12-13T23:59','--format=%h','origin/personal').strip(),'12-20':git('log','-1','--first-parent','--until=2026-12-20T23:59','--format=%h','origin/personal').strip(),'12-24':git('log','-1','--first-parent','--until=2026-12-24T23:59','--format=%h','origin/personal').strip(),'now':'origin/personal'}
S={}
for k,r in revs.items():
    g,l=cat(r); fs=tree(r); c=collections.Counter(groupOf(p,l) for p in fs); S[k]=(g,l,fs,c)
    print(k,r,'groups',len(g),'lines',len(l),'files',len(fs),'unplaced',c.get(None,0),'top',sum(n for _,n in c.most_common(5)))
g0,l0,f0,c0=S['823 (12-13)']; g1,l1,f1,c1=S['now']
print('added groups',set(g1)-set(g0),'removed',set(g0)-set(g1))
print('titles changed',[ (k,g0[k]['title'],g1[k]['title']) for k in g0 if k in g1 and g0[k]['title']!=g1[k]['title']])
print('text changed',[k for k in g0 if k in g1 and g0[k]['text']!=g1[k]['text']])
print('lines added',len(set(l1)-set(l0)),'removed',len(set(l0)-set(l1)),'moved group',[(k,l0[k],l1[k]) for k in l0 if k in l1 and l0[k]!=l1[k]])
for k in sorted(set(l1)-set(l0)): print('  +',l1[k],k)
for k in sorted(set(l0)-set(l1)): print('  -',l0[k],k)
# files that changed group
a={p:groupOf(p,l0) for p in f0}; b={p:groupOf(p,l1) for p in f1}
print('same path other group',[(p,a[p],b[p]) for p in a if p in b and a[p]!=b[p]])
ren=git('diff','-M60%','--diff-filter=R','--name-status',revs['823 (12-13)'],'origin/personal').split('\n')
n=0
for r in ren:
    q=r.split('\t')
    if len(q)==3 and isTest(q[1]) and isTest(q[2]):
        n+=1
        if groupOf(q[1],l0)!=groupOf(q[2],l1): print('  renamed across groups',groupOf(q[1],l0),'->',groupOf(q[2],l1),q[1],q[2])
print('renamed tests',n)
def layer(p):
    if '/tests/e2e/' in p and p.startswith('autobyteus-server-ts'): return 'server-e2e'
    if '/tests/integration/' in p: return 'server-int'
    if p.startswith('autobyteus-server-ts'): return 'server-unit+'
    if p.startswith('autobyteus-web/tests/e2e'): return 'web-probe'
    if p.startswith('autobyteus-web'): return 'web-unit'
    if p.startswith('autobyteus-ts'): return 'ts'
    return 'other'
L=['server-unit+','server-int','server-e2e','web-unit','web-probe','ts','other']
t=collections.defaultdict(collections.Counter)
for p in f1: t[b[p]][layer(p)]+=1
print('\ngroup\t12-13\tnow\tgrowth\t'+'\t'.join(L))
for k,n in c1.most_common(): print(k,c0.get(k,0),n,n-c0.get(k,0),*[t[k][x] for x in L],sep='\t')
