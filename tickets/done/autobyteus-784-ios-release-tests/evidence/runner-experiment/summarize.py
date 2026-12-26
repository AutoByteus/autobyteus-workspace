import re,sys,glob,datetime as d
for f in sorted(glob.glob(sys.argv[1]+'/*.log')):
    cur=None;test=None;rows=[];res=[];stall=[];prev=None
    for line in open(f,errors='replace'):
        m=re.search(r"Test Case '-\[(\S+) (\w+)\]' (started|passed|failed)(?: \(([\d.]+))?",line)
        if m:
            if m.group(3)=='started': cur=None;test=m.group(2)
            else: res.append((m.group(3),m.group(2),float(m.group(4) or 0)))
            continue
        m=re.search(r"\bt =\s+([\d.]+)s\s+(.*)",line)
        if not m: continue
        x=float(m.group(1));w=m.group(2).strip()
        if cur is not None and not w.startswith('Checking for crash'): rows.append((test,round(x-cur,1)));cur=None
        if w.startswith('Terminate org'): cur=x
    v=sorted(r[1] for r in rows)
    print(f.split('/')[-2:],'tests',len(res),'failed',[r for r in res if r[0]=='failed'],'slowest',[(r[1][4:30],r[2]) for r in sorted(res,key=lambda r:-r[2])[:4]])
    if v: print('   terminate n',len(v),'med',v[len(v)//2],'p90',v[int(len(v)*.9)],'max',v[-3:],[r for r in rows if r[1]>8])
