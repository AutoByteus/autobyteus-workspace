exec(open('/tmp/987.py').read())
import statistics as st
o=json.load(open('/tmp/987-cmds.json')); pk=json.load(open('/tmp/987-picks.json'))
fs=tree('origin/personal');g,l=cat('origin/personal')
H=collections.Counter();D={}
for x in o: H[x['ticket']]+=x['dur']/3600; D[x['ticket']]=min(D.get(x['ticket'],'99'),x['day'])
rows=[];miss=0
for n in pk:
    k=n if n in H else next((t for t in H if t in n or n in t),None)
    if not k or D[k]<'12-14': miss+=1; continue
    m=git('log','--first-parent','-m','--diff-filter=A','--format=%h','origin/personal','--','tickets/done/'+n+'/implementation-handoff.md').split()[-1]
    ch=[p for p in git('diff','--name-only','--no-renames',m+'^1',m).split('\n') if p and not p.startswith('tickets/')]
    s=sum(1 for p in ch if not isTest(p) and re.search(r'\.(ts|vue|mjs|js|swift|kt|py|go)$',p)); 
    share=sum(1 for p in fs if groupOf(p,l) in pk[n])/len(fs)
    rows.append((D[k],n,s,H[k],share,len(pk[n])))
print('tickets',len(rows),'unmatched',miss)
def rank(v):
    s=sorted(range(len(v)),key=lambda i:v[i]);r=[0]*len(v)
    for a,i in enumerate(s): r[i]=a
    return r
def rho(a,b):
    x,y=rank(a),rank(b);mx,my=st.mean(x),st.mean(y)
    return round(sum((p-mx)*(q-my) for p,q in zip(x,y))/(sum((p-mx)**2 for p in x)*sum((q-my)**2 for q in y))**.5,2)
print('rank corr hours~source files',rho([r[3] for r in rows],[r[2] for r in rows]),' hours~share picked',rho([r[3] for r in rows],[r[4] for r in rows]),' share~source',rho([r[4] for r in rows],[r[2] for r in rows]))
for lo,hi in(('12-14','12-20'),('12-21','12-23'),('12-24','12-31')):
    v=[r for r in rows if lo<=r[0]<=hi]
    print(lo,hi,'n',len(v),'median src',st.median(r[2] for r in v),'median h',round(st.median(r[3] for r in v),2),'median min per source file',round(st.median(r[3]*60/max(r[2],1) for r in v),2),'total min/total src',round(sum(r[3] for r in v)*60/max(1,sum(r[2] for r in v)),2))
for a,b in((0,15),(16,60),(61,9999)):
    for lo,hi in(('12-14','12-20'),('12-21','12-23'),('12-24','12-31')):
        v=[r[3] for r in rows if a<=r[2]<=b and lo<=r[0]<=hi]
        if v: print('  src',a,b,lo,hi,'n',len(v),'median h',round(st.median(v),2))
