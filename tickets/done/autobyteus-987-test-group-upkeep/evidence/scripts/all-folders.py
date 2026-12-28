"""For each catalog folder whose product folder can be derived, in how many merges since 2026-10-01 that touch it is its own group's
other code touched, and which other group is touched more often. Prints folders under half with their group and at least half with another."""
import re,subprocess,collections,os
sh=lambda *a:subprocess.run(a,capture_output=True,text=True).stdout
cat=open('TEST-CATALOG.md').read().split('\n## Groups\n',1)[1]; line={}
for b in re.split(r'\n### (?=`)','\n'+cat)[1:]:
    g=re.match(r'`([a-z0-9-]+)`',b)[1]
    for f in re.findall(r'  - `([^`]+)`',b): line[f]=g
def src(f):
    m=re.match(r'(autobyteus-server-ts|autobyteus-ts)/tests/(?:unit|integration|e2e)/(.+?)/$',f)
    if m:
        p=m[1]+'/src/'+m[2]
        for q in (p,p.rsplit('/',1)[0]):
            if os.path.isdir(q) and q.count('/')>=2: return q+'/'
    m=re.match(r'(autobyteus-web/.+?)/__tests__/',f)
    # web folders often mix groups in one source folder: use only folders named for one feature
    return m[1]+'/' if m and os.path.isdir(m[1]) else None
S=collections.defaultdict(set)
for f,g in line.items():
    s=src(f)
    if s: S[s].add(g)
own={s:next(iter(g)) for s,g in S.items() if len(g)==1}   # only source folders all of whose tests are one group
log=sh('git','log','--first-parent','--merges','-m','--since=2026-10-01','--name-only','--format=@%h','c6f7f8ce80')
M=[]
for l in log.splitlines():
    if l.startswith('@'): M.append(set())
    elif l: M[-1].add(l)
def owner(p):
    d=os.path.dirname(p)+'/'
    while d!='/':
        if d in own: return d
        d=os.path.dirname(d.rstrip('/'))+'/' if '/' in d.rstrip('/') else '/'
T=[{owner(p) for p in m if not re.search(r'test|spec',p)}-{None} for m in M]
print(len(T),'merges;',len(own),'product folders with one group')
for s,g in sorted(own.items(),key=lambda x:(x[1],x[0])):
    if sum(v==g for v in own.values())<2: continue
    t=[x for x in T if s in x]
    if len(t)<4: continue
    w=sum(any(own[y]==g and y!=s for y in x) for x in t)
    if w*2>=len(t): continue
    c=collections.Counter(h for x in t for h in {own[y] for y in x}-{g})
    top=[(h,n) for h,n in c.most_common(4) if n*2>=len(t)]
    print(f'{g:24} {s:62} own {w}/{len(t)}', top)
