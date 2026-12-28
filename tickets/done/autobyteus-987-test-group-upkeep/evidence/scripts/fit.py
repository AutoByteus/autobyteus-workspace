# For each test file: the product source folders it imports; which group "owns" those folders by its Code line; flag files whose imports point to another group.
import re,os,subprocess,collections,json
R='/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-987-test-group-upkeep'
cat=open(R+'/TEST-CATALOG.md').read().split('\n## Groups\n',1)[1]
G={}
for b in re.split(r'\n### (?=`)',cat)[1:]:
    i=re.match(r'`([a-z0-9-]+)`',b).group(1)
    code=re.search(r'- Code: (.*)',b).group(1)
    nm=re.search(r'named ([a-zA-Z, -]+)',code); G[i]=dict(named=[x.strip().lower() for x in nm.group(1).split(',')] if nm else [],proves=re.search(r'- Proves: (.*)',b).group(1),code=re.findall(r'`([^`]+)`',code),rawcode=code,folders=re.findall(r'  - `([^`]+)`',b))
out=subprocess.run(['node','scripts/test-catalog/files.mjs',*G],cwd=R,capture_output=True,text=True).stdout
files={};cur=None
for l in out.splitlines():
    m=re.match(r'## ([a-z0-9-]+):',l)
    if m: cur=m.group(1)
    elif l.startswith('  ') and cur: files[l.strip()]=cur
def owner(p):
    best=None
    for g,d in G.items():
        for c in d['code']:
            c2=re.sub(r'[*{].*$','',c).rstrip('/')
            if len(c2)>12 and (p==c2 or p.startswith(c2+'/') or (('*' in c) and p.startswith(c2))) and (best is None or len(c2)>best[0]): best=(len(c2),g)
    m=re.match(r'autobyteus-web/(?:components|services|composables|utils|stores)/([^/]+)',p)
    if m:
        n=re.sub(r'(Store|Presentation|Utils?)$','',m.group(1)).lower()
        for g,d in G.items():
            for x in d['named']:
                if x and (n==x) and (best is None or 40>best[0]): best=(40,g)
    if p.startswith('autobyteus-web/components/mobile') : return 'phone'
    return best[1] if best else None
IMP=re.compile(r'''(?:from\s+|import\s*\(\s*|import\s+|mock\(\s*|importActual[^(]*\(\s*)["']([^"']+)["']''')
res={};
for f,g in files.items():
    try: t=open(os.path.join(R,f),errors='ignore').read()
    except: continue
    s=set()
    for i in IMP.findall(t):
        if i.startswith('.'): p=os.path.normpath(os.path.join(os.path.dirname(f),i))
        elif i[:2] in('~/','@/'): p='autobyteus-web/'+i[2:]
        else: continue
        if '/tests/' in p or '__tests__' in p or 'test-support' in p or 'fixtures' in p: continue
        s.add(re.sub(r'\.(js|ts|mjs|vue)$','',p))
    res[f]=(g,sorted(s))
json.dump({'G':G,'files':files,'res':res},open('/tmp/987fit.json','w'))
print('files',len(files),'with product imports',sum(1 for v in res.values() if v[1]))
flag=collections.defaultdict(list)
for f,(g,s) in res.items():
    o=collections.Counter(x for x in map(owner,s) if x)
    if o and g not in o: flag[g].append((f,o.most_common(3)))
print('flagged',sum(map(len,flag.values())))
for g in sorted(flag,key=lambda g:-len(flag[g])):
    n=sum(1 for v in files.values() if v==g); print(f'\n## {g}: {len(flag[g])} of {n}')
    c=collections.Counter(tuple(o[:1][0][:1]) for _,o in flag[g]); print('   ',c.most_common(6))
