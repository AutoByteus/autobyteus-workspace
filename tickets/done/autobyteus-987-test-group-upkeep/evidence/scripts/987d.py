exec(open('/tmp/987b.py').read().split("print('date")[0])
import itertools
ORD=[r for r in rows]
res=[]; pk=collections.Counter(); hit=collections.Counter(); pair=collections.Counter(); nochg=0
picksof={}
for d,n in tk:
    if n in skipped or n in('autobyteus-823-test-selection','autobyteus-839-testing-everywhere'): continue
    base='tickets/done/'+n; f=base+'/implementation-handoff.md'
    m=git('log','--first-parent','-m','--diff-filter=A','--format=%h','origin/personal','--',f).split()
    if not m: continue
    m=m[-1]
    ch=[p for p in git('diff','--name-only','--no-renames','--diff-filter=ACMRTD',m+'^1',m).split('\n') if p and not p.startswith('tickets/')]
    g,l=cat(m); g0,l0=cat(m+'^1')
    if not g: continue
    tests=[p for p in ch if isTest(p)]; srcs=[p for p in ch if not isTest(p) and re.search(r'\.(ts|vue|mjs|kt|swift|go|py)$',p) and '/tests/' not in p and '__tests__' not in p]
    tg=collections.Counter((groupOf(p,l) or groupOf(p,l0)) for p in tests)
    h=open(f'{R}/{f}',errors='replace').read(); i=picks(section(h,'Test Impact Plan'),g) or set()
    cp=f'{R}/{base}/api-e2e-coverage-investigation.md'; a=(picks(section(open(cp,errors='replace').read(),'Independent Group Pick'),g) or set()) if os.path.exists(cp) else set()
    u=i|a
    if not u: continue
    picksof[n]=u
    fs=tree(m); sz=collections.Counter(groupOf(p,l) for p in fs)
    inside=sum(c for k,c in tg.items() if k in u)
    for k in u: pk[k]+=1; hit[k]+= k in tg
    for x in itertools.combinations(sorted(u),2): pair[x]+=1
    res.append((d,n,len(srcs),len(tests),len(tg),len(u),sum(k in tg for k in u),100*sum(sz[k] for k in u)/len(fs),inside,len(tests)))
print(len(res),'tickets'); print('date ticket src tests groupsWithChangedTests picked pickedHit share% changedInside/changed')
for r in res: print(*[f'{x:.0f}' if isinstance(x,float) else x for x in r])
import statistics as st
P=sum(r[5] for r in res); H=sum(r[6] for r in res); print('picked group-slots',P,'with a changed test',H,round(100*H/P)); print('changed tests',sum(r[9] for r in res),'inside picks',sum(r[8] for r in res))
for lab,f in(('src<=10',lambda r:r[2]<=10),('11-40',lambda r:10<r[2]<=40),('41-100',lambda r:40<r[2]<=100),('>100',lambda r:r[2]>100)):
  for per,q in(('to 12-20',lambda r:r[0]<='2026-12-20'),('12-21..27',lambda r:r[0]>='2026-12-21')):
    v=[r for r in res if f(r) and q(r)]
    if v: print(lab,per,'n',len(v),'median picked',st.median(r[5] for r in v),'share',round(st.median(r[7] for r in v)),'hit',round(100*sum(r[6] for r in v)/sum(r[5] for r in v)))
print('group picked hit%'); 
for k,c in pk.most_common(): print(f'{k} {c} {100*hit[k]//c}%',end='; ')
print('\nco-pick (jaccard>=.7)')
for (x,y),c in pair.items():
    j=c/(pk[x]+pk[y]-c)
    if j>=.7 and pk[x]>=5: print(f'{x}+{y} both {c} j={j:.2f}')
json.dump({k:sorted(v) for k,v in picksof.items()},open('/tmp/987-picks.json','w'))
