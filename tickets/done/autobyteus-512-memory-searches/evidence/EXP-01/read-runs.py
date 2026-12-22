import json,glob,os,re
for f in sorted(glob.glob('out/*.jsonl')):
    calls=[];model=None
    for l in open(f):
        try: m=json.loads(l)
        except ValueError: continue
        if m.get('type')=='assistant':
            model=m['message'].get('model') or model
            calls+=[(c['name'],c['input']) for c in m['message']['content'] if c['type']=='tool_use']
    s=[i for n,i in calls if n.endswith('search_memory')]; j=[i['file_path'].split('/')[-3] for n,i in calls if n=='Read' and 'work_journal' in i.get('file_path','')]
    g=[i for n,i in calls if n=='Grep' and ('work_journal' in json.dumps(i) or 'agent_teams' in json.dumps(i))]
    o=f.replace('.jsonl','.outline.md'); t=open(o).read().lower() if os.path.exists(o) else ''
    c={'under 900 words':bool(re.search(r'\b(900|8\d\d|7\d\d|6\d\d)\b',t)),'example first':'example' in t[:900],'footnotes':'footnote' in t,'limits section':'limit' in t or 'cannot do' in t or "doesn't do" in t}
    print(os.path.basename(f)[:-6],model,'| searches:',json.dumps(s),'| journals opened:',j,'| journal greps:',len(g),'| corrections (word check):',sum(c.values()),[k for k in c if c[k]])
