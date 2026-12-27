import re,glob,datetime as d
seen=set();n=0;bucket={}
for f in sorted(glob.glob('job-*.log')):
    cur=None;test=None;start=None;boot=None;rows=[];idx=0;base=None
    for line in open(f,errors='replace'):
        ts=line[:19]
        m=re.search(r"Test Case '-\[(\S+) (\w+)\]' started",line)
        if m: cur=None;test=m.group(2);cls=m.group(1);continue
        m=re.search(r"Start Test at (\S+ \S+)",line)
        if m:
            start=d.datetime.fromisoformat(m.group(1)); idx+=1
            if base is None: base=start
        m=re.search(r"\bt =\s+([\d.]+)s\s+(.*)",line)
        if not m or start is None: continue
        x=float(m.group(1));w=m.group(2).strip()
        if cur is not None and not w.startswith('Checking for crash'):
            rows.append((idx,round((start-base).total_seconds()),test,round(x-cur,1)));cur=None
        if w.startswith('Terminate org'): cur=x
    k=str(rows)
    if not rows or k in seen: continue
    seen.add(k);n+=1
    print(f[4:-4],[ (i,s,t[4:22],v) for i,s,t,v in rows if v>10])
    for i,s,t,v in rows: bucket.setdefault((i,t[4:30]),[]).append(v)
print(n)
for k in sorted(bucket): v=sorted(bucket[k]); print(k,len(v),'med',v[len(v)//2],'>10:',sum(a>10 for a in v),'max',v[-1])
