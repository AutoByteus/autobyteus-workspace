import json,re,sys
S=json.load(open(sys.argv[1])); raw=open(sys.argv[2]).read(); D=json.loads(raw[raw.index('{'):raw.rindex('}')+1])
def chk(v,s,p,errs):
    t=s['type']
    ok={'object':isinstance(v,dict),'array':isinstance(v,list),'string':isinstance(v,str),'integer':isinstance(v,int) and not isinstance(v,bool),'number':isinstance(v,(int,float)),'boolean':isinstance(v,bool)}[t]
    if not ok: errs.append(f"{p}: not {t}"); return
    if t=='object':
        for r in s['required']:
            if r not in v: errs.append(f"{p}.{r}: missing")
        for k,x in v.items():
            if k not in s['properties']: errs.append(f"{p}.{k}: unknown field"); continue
            chk(x,s['properties'][k],f"{p}.{k}",errs)
    if t=='array':
        for i,x in enumerate(v): chk(x,s['items'],f"{p}[{i}]",errs)
    if t=='string' and 'pattern' in s and not re.search(s['pattern'],v): errs.append(f"{p}: pattern")
    if t=='integer' and not (s.get('minimum',-1e9)<=v<=s.get('maximum',1e9)): errs.append(f"{p}: range")
errs=[]
for tool in S: 
    if tool not in D: errs.append(f"{tool}: absent"); continue
    chk(D[tool],S[tool],tool,errs)
leads=D.get('submit_leads',{}).get('leads',[]); urls=[l.get('url') for l in leads]
drafts=D.get('submit_drafts',{}).get('drafts',[])
print('schema errors:',errs[:20] or 'none')
print('leads:',len(leads),'unique urls:',len(set(urls)),'score>=5:',sum(1 for l in leads if l.get('score',0)>=5))
print('platforms:',sorted({l.get('platform') for l in leads}))
print('drafts:',len(drafts),'drafts referencing unknown url:',[d['leadUrl'] for d in drafts if d.get('leadUrl') not in urls])
best=sorted([l for l in leads if l.get('score',0)>=5],key=lambda l:-l['score'])[:5]
print('drafts cover the top>=5 leads:', {d['leadUrl'] for d in drafts}==({l['url'] for l in best}))
print('with author:',sum(1 for l in leads if l.get('author')),'with postedAt:',sum(1 for l in leads if l.get('postedAt')))
