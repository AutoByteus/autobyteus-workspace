import json,glob,re
for f in sorted(glob.glob('out/*.jsonl')):
    calls=[]
    for l in open(f):
        try:m=json.loads(l)
        except ValueError:continue
        for b in (m.get('message') or {}).get('content') or []:
            if isinstance(b,dict) and b.get('type')=='tool_use': calls.append((b['name'],b['input']))
    n=f[4:-6]; o=open(f'out/{n}.outline.md').read()
    J=sorted({c[1]['file_path'].split('/')[-3] for c in calls if c[0]=='Read' and 'work_journal' in c[1].get('file_path','')})
    print(n,'| searches',sum('search_memory' in c[0] for c in calls),'| memory_type',[c[1]['memory_type'] for c in calls if 'memory_type' in c[1]],'| journals opened',J,'|',next((x.strip() for x in o.split('\n') if re.search('target length',x,re.I)),'?')[:150])
