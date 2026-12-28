exec(open('/tmp/987.py').read())
import statistics as st, os
tk=[l.split()[:2] for l in open('/tmp/987-tickets.txt')]
def section(t,start):
    m=re.search(r'^(#+)\s.*'+start+r'.*$',t,re.M)
    if not m: return ''
    lvl=len(m[1]); rest=t[m.end():]
    e=re.search(r'^#{1,%d}\s'%lvl,rest,re.M)
    return rest[:e.start()] if e else rest
def picks(sec,known):
    if re.match(r'\s*[`*]*N/A',sec): return None
    cut=re.search(r'(?im)^\s*[#*\-\s]*\**(unaffected|not picked|not reached|search\b|searches|union\b|coverage decisions|coverage$|decisions|selected|no run status|existing coverage|implementation only)',sec)
    s=sec[:cut.start()] if cut else sec
    s=re.split(r'(?i)(?:not picked|unaffected)\b',s)[0]
    out=set(); tab=any(re.match(r'^\|\s*:?-+',l) for l in s.split('\n'))
    def ids(cell):
        r=set()
        for m in re.finditer(r'(?<![\w/.-])([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(?![\w/.]|-\w)',cell):
            if m[1] in known: r.add(m[1])
        if re.search(r'\*-runtime|every runtime|all (seven )?runtime|runtime groups',cell): r|={k for k in known if k.endswith('-runtime')}
        if re.search(r'-, ',cell) and '-runtime' in cell:
            for m in re.finditer(r'([a-z]+)-(?=,)',cell):
                if m[1]+'-runtime' in known: r.add(m[1]+'-runtime')
        for m in re.finditer(r'\{([a-z,\s]+)\}-runtime',cell): r|={x.strip()+'-runtime' for x in m[1].split(',') if x.strip()+'-runtime' in known}
        return r
    for l in s.split('\n'):
        if tab:
            if l.startswith('|'): out|=ids(l.split('|')[1])
        else: out|=ids(l)
    return out
skipped=[]; rows=[]; freq=collections.Counter(); 
for d,n in tk:
    if n=='autobyteus-823-test-selection' or n=='autobyteus-839-testing-everywhere': continue
    base='tickets/done/'+n
    rev=git('log','-1','--format=%h','origin/personal','--',base+'/implementation-handoff.md').strip()
    g,l=cat(rev); fs=tree(rev); grp={p:groupOf(p,l) for p in fs}; sz=collections.Counter(grp.values())
    h=open(f'{R}/{base}/implementation-handoff.md',errors='replace').read()
    i=picks(section(h,'Test Impact Plan'),g)
    if i is None: skipped.append(n); continue
    cp=f'{R}/{base}/api-e2e-coverage-investigation.md'
    a=picks(section(open(cp,errors='replace').read(),'Independent Group Pick'),g) if os.path.exists(cp) else set()
    a=a or set(); u=i|a
    tot=len(fs)
    # tests this ticket changed: commits whose message or files mention ticket folder is unreliable; use the merge that brought the ticket folder
    rows.append((d,n,len(i),len(a),len(u),100*sum(sz[k] for k in i)/tot,100*sum(sz[k] for k in a)/tot,100*sum(sz[k] for k in u)/tot,sum(sz[k] for k in u)))
    for k in u: freq[k]+=1
print('date\tticket\timpl\tapi\tunion\timpl%\tapi%\tunion%\tfiles')
for r in rows: print(*[f'{x:.0f}' if isinstance(x,float) else x for x in r],sep='\t')
def summ(rs,name):
    for lab,ix in(('impl groups',2),('api groups',3),('union groups',4),('impl %',5),('api %',6),('union %',7)):
        v=[r[ix] for r in rs if r[ix]>0]
        print(name,lab,'n',len(v),'median',round(st.median(v),1),'mean',round(st.mean(v),1),'max',round(max(v),1))
summ(rows,'ALL'); summ([r for r in rows if r[0]<='2026-12-16'],'to 12-16'); summ([r for r in rows if '2026-12-17'<=r[0]<='2026-12-23'],'17-23'); summ([r for r in rows if r[0]>='2026-12-24'],'from 12-24')
print('no-catalog plan',skipped); print('unparsed impl',[r[1] for r in rows if r[2]==0]); print('unparsed api',[r[1] for r in rows if r[3]==0])
print('frequency',freq.most_common())
json.dump(rows,open('/tmp/987-rows.json','w'))
