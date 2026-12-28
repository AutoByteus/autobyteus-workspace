exec(open('/tmp/987.py').read())
pk=json.load(open('/tmp/987-picks.json'))
g,l=cat('origin/personal'); fs=tree('origin/personal')
e2e=lambda p:p.startswith('autobyteus-server-ts/tests/e2e/') or (p.startswith('autobyteus-web/tests/e2e/'))
E=collections.Counter(groupOf(p,l) for p in fs if e2e(p)); print('e2e/probe files',sum(E.values()))
import statistics as st
v=[sum(E[k] for k in u) for u in pk.values()]; print('e2e/probe files inside picks: median',st.median(v),'mean',round(st.mean(v)),'max',max(v)); print('server e2e only at 22 s/file, hours, median', round(st.median([sum(1 for p in fs if p.startswith('autobyteus-server-ts/tests/e2e/') and groupOf(p,l) in u) for u in pk.values()])*22/3600,2))
o=json.load(open('/tmp/987-cmds.json'))
# distinct e2e/probe files named in run commands per ticket
R_=collections.defaultdict(set)
for x in o:
    if x['ticket'] in pk:
        for m in re.findall(r'([\w.-]+\.e2e\.test\.ts|[\w-]+-probe\.mjs)',x['cmd']): R_[x['ticket']].add(m)
q=[(len(R_[t]),sum(E[k] for k in pk[t]),t) for t in R_]
print('tickets with named e2e runs',len(q),'median named files',st.median(a for a,_,_ in q),'median in picks',st.median(b for _,b,_ in q))
for a,b,t in sorted(q,key=lambda z:-z[1])[:25]: print(t,'ran',a,'of',b)
# touched folder lines within big groups
base={}
for n in pk:
    f='tickets/done/'+n+'/implementation-handoff.md'; m=git('log','--first-parent','-m','--diff-filter=A','--format=%h','origin/personal','--',f).split()[-1]
    base[n]=[p for p in git('diff','--name-only','--no-renames',m+'^1',m).split('\n') if p and isTest(p)]
for G in ('collaboration','run-history','agent-runs','app-runtime','phone','projects','teams','runtime-management','app-pages','memory','ts-agent','ts-llm','ts-tools','remote-collaboration','web-shell','message-gateway','orgs','node-access'):
    n=sum(1 for p in fs if groupOf(p,l)==G); T=[[p for p in base[t] if groupOf(p,l)==G] for t in base if G in pk[t]]; h=[len(x) for x in T if x]
    print(G,'files',n,'picked',len(T),'changed in',len(h),'median files changed when hit',st.median(h) if h else 0,'files never touched',n-len({p for x in T for p in x}))
