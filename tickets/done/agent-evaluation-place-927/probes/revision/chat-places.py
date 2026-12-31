# Names only: in which vendor folders do entries carry the ID of a chat that AutoByteus started? Reads the run records' IDs and folder listings.
import os,json,re,sys,collections,time
H=os.path.expanduser('~'); mem=sys.argv[1]
ids={}  # id -> runtime
for d,ds,fs in os.walk(mem):
    for f in fs:
        if f in('run_metadata.json',) or 'execution_tree' in f:
            try: j=json.load(open(os.path.join(d,f)))
            except Exception: continue
            st=[j]
            while st:
                x=st.pop()
                if isinstance(x,dict):
                    i=x.get('platformAgentRunId'); 
                    if isinstance(i,str) and re.fullmatch(r'[A-Za-z0-9_-]{20,}',i): ids[i]=str(x.get('runtimeKind') or ids.get(i) or '?')
                    st+=list(x.values())
                elif isinstance(x,list): st+=x
print('chat ids per runtime',collections.Counter(ids.values()))
rx=re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}')
roots=[H+'/.claude',H+'/.codex',H+'/.gemini',H+'/.grok',H+'/Library/Caches',H+'/Library/Application Support/Codex',H+'/.cache',H+'/.local/share',H+'/Documents/Codex','/private/tmp']
def place(root,p):
    r=os.path.relpath(p,root).split(os.sep)
    r=[rx.sub('<ID>',s) for s in r]
    if '.claude' in root and r[0]=='projects' and len(r)>1: r[1]='*'
    if '.grok' in root: r=['*' if (i>0 and r[i-1] in('projects','sessions') and '<ID>' not in s) else s for i,s in enumerate(r)]
    r=['<n>' if re.fullmatch(r'\d+',s) else re.sub(r'\d{4}-\d\d-\d\dT[\d-]+','<t>',s) for s in r]
    return os.path.basename(root)+'/'+'/'.join(r)
for root in roots:
    if not os.path.isdir(root): continue
    c=collections.Counter(); new=collections.defaultdict(float)
    for d,ds,fs in os.walk(root):
        depth=os.path.relpath(d,root).count(os.sep)
        keep=[]
        for n in ds+fs:
            m=[i for i in rx.findall(n) if i in ids]
            if m:
                k=(ids[m[0]],place(root,os.path.join(d,n))); c[k]+=1
                try:new[k]=max(new[k],os.lstat(os.path.join(d,n)).st_mtime)
                except OSError: pass
            elif n in ds and depth<6 and n not in('node_modules','.git'): keep.append(n)
        ds[:]=keep
    agg=collections.Counter()
    for (k,p),v in c.items(): agg[(k,p)]+=v
    for (k,p),v in agg.most_common(25): print(v,k,p,time.strftime('%Y-%m-%d',time.localtime(new[(k,p)])))
