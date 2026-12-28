# CRR-002: co-change of every part of every group, own code taken from the catalog's Code lines (all of it),
# not only from product folders whose tests are all in one group. usage: all_parts.py <worktree>
import subprocess,re,os,sys,collections,fnmatch
os.chdir(sys.argv[1])
sh=lambda *a:subprocess.run(a,capture_output=True,text=True,errors='replace').stdout
cat=open('TEST-CATALOG.md').read().split('\n## Groups\n',1)[1]
def braces(s):
    m=re.search(r'\{([^}]*)\}',s)
    return [x for o in m[1].split(',') for x in braces(s[:m.start()]+o+s[m.end():])] if m else [s]
paths=[];names=[]
for b in re.split(r'\n### (?=`)','\n'+cat)[1:]:
    g=re.match(r'`([a-z0-9-]+)`',b)[1]; c=re.search(r'- Code: (.*)',b)
    if not c or g in('others','server-lifecycle','web-shell','build-release','app-sdks'): continue
    c=re.sub(r'\([^)]*\)','',c[1])
    for p in re.findall(r'`([^`]+)`',c): paths+=[(q.rstrip('/'),g) for q in braces(p) if '/' in q]
    for m in re.finditer(r'autobyteus-web/(\S+)/ named ([^;]+)',c):
        for n in m[2].split(','): names.append((n.strip().lower().replace('-',''),g,'stores' if m[1]=='stores' else ''))
paths+=[('autobyteus-server-ts/src/agent-execution','agent-runs')]
paths.sort(key=lambda x:-len(x[0])); names.sort(key=lambda x:-len(x[0]))
cache={}
def owner(f):
    if f in cache:return cache[f]
    r=None
    for p,g in paths:
        if f==p or f.startswith(p+'/') or ('*' in p and fnmatch.fnmatch(f,p+'*')) or (g=='agent-runs' and f.startswith(p+'/')): r=(p,g);break
    if not r:
        m=re.match(r'autobyteus-web/(components|services|composables|utils|stores)/(.+)',f)
        if m:
            segs=[s.split('.')[0].lower().replace('-','') for s in m[2].split('/')]
            segs=[re.sub('^use','',s) for s in segs]
            for n,g,only in names:
                if only and m[1]!=only: continue
                if any(s.startswith(n) for s in segs): r=('web:'+n,g);break
    cache[f]=r;return r
M=[]
for h in sh('git','log','--first-parent','--merges','--format=%H','--since=2026-10-01','c6f7f8ce80').split():
    f=[x for x in sh('git','diff','--name-only',h+'^1',h).splitlines() if not re.search(r'__tests__|/tests/|^tickets/|\.(spec|test)\.',x)]
    if len(f)<400: M.append([(x,owner(x)) for x in f])
N=len(M); base=collections.Counter()
for m in M:
    for g in {o[1] for _,o in m if o}: base[g]+=1
def report(label,g,hit):
    t=[m for m in M if any(hit(f,o) for f,o in m)]
    if len(t)<4:return None
    S=[{o[1] for f,o in m if o and not hit(f,o)} for m in t]
    own=sum(g in s for s in S)
    if own*2>=len(t):return None
    c=collections.Counter(h for s in S for h in s-{g})
    top=sorted(((n/len(t)/(base[h]/N),h,n) for h,n in c.items() if n*2>len(t)),reverse=True)[:4]
    return (label,g,own,len(t),top)
print(N,'merges')
units=sorted({(p,g) for p,g in paths}|{('web:'+n,g) for n,g,_ in names},key=lambda x:(x[1],x[0]))
print('\n== parts of the Code lines: own under half, another group over half (lift = share / that group\'s usual share)')
few=0
for p,g in units:
    r=report(p,g,lambda f,o:o==(p,g))
    if r and r[4]: print(f'{g:22}{p:75} own {r[2]}/{r[3]} ',[(h,n,round(l,1)) for l,h,n in r[4]])
print('\n== single web source files with their own spec')
import glob
tl={}
for b in re.split(r'\n### (?=`)','\n'+cat)[1:]:
    g=re.match(r'`([a-z0-9-]+)`',b)[1]
    for f in re.findall(r'  - `([^`]+)`',b): tl[f.rstrip('/')]=g
def tg(f):
    d=os.path.dirname(f)
    while d:
        if d in tl:return tl[d]
        d=os.path.dirname(d)
allf=sh('git','ls-files','autobyteus-web','autobyteus-server-ts/src').splitlines(); src=collections.defaultdict(set)
for f in allf:
    if '__tests__' not in f and not re.search(r'\.(spec|test)\.',f): src[os.path.basename(f).split('.')[0]].add(f)
seen={}
for f in allf:
    if '__tests__' in f and re.search(r'\.(spec|test)\.',f):
        b=os.path.basename(f).split('.')[0]; root=f.split('/__tests__')[0]
        for s in src[b]:
            if os.path.dirname(s)==root or s.startswith(root+'/'): seen[s]=tg(f)
print(len(seen),'files')
for s,g in sorted(seen.items(),key=lambda x:(x[1] or '',x[0])):
    r=report(s,g,lambda f,o:f==s)
    if r and r[4] and r[2]*3<=r[3]: print(f'{g:22}{s[15:]:75} own {r[2]}/{r[3]} ',[(h,n,round(l,1)) for l,h,n in r[4]])
