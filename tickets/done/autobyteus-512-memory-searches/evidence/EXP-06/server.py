import sys,json,os,re,glob
ARM,R,SRC=sys.argv[1],sys.argv[2],sys.argv[3]; M=R+'/memory'
src=open(SRC).read().split('SEARCH_MEMORY_TOOL_DESCRIPTION = [')[1].split('].join')[0]
OLD=' '.join(x[1:-2] if x.endswith(',') else x[1:-1] for x in (l.strip() for l in src.strip().splitlines())).replace('\\"','"').replace('${MEMORY_SEARCH_MAX_LIMIT}','20')
NEW=' '.join(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'new-description.txt')).read().split('\n')).strip()
q={'query':{'type':'string','description':'What you are looking for, in your own words, any language: a sentence or a few words.'},'limit':{'type':'integer','minimum':1,'maximum':20}}
def tool(n,d,p): return {'name':n,'description':d,'inputSchema':{'type':'object','properties':p,'required':['query'],'additionalProperties':False}}
TOOLS=[tool('search_memory',OLD,q)] if ARM=='old' else [tool('search_memory',NEW,{**q,'memory_type':{'type':'string','enum':['semantic','episodic'],'description':'Search only this memory. Leave it out to search both.'}})]
STOP=set('the a an of to in and or for is how what with on by we our it was were did do from'.split())
def words(s): return [x for x in dict.fromkeys(re.findall(r'\w+',s.lower())) if x not in STOP]
def search(files,query,size,limit):
    ws=words(query); out=[]
    for f in files:
        L=open(f).read().split('\n'); best=None
        for i in range(0,len(L),size):
            c='\n'.join(L[i:i+size]); hit=[x for x in ws if re.search(r'\b'+re.escape(x),c.lower())]
            if hit and (best is None or len(hit)>len(best[0])): best=(hit,i,c)
        if best: out.append((len(best[0]),f,best))
    return sorted(out,key=lambda x:-x[0])[:limit]
def epi(a):
    fs=sorted(glob.glob(M+'/agents/*/work_journal/*.md')+glob.glob(M+'/agent_teams/*/*/work_journal/*.md')); sc=a.get('pastWorkOf')
    if sc=='my_agent': fs=[f for f in fs if '/article_writer_' in f]
    if sc=='my_team': fs=[f for f in fs if '/agent_teams/' in f]
    r=[]
    for _,f,(hit,i,c) in search(fs,a['query'],12,a.get('limit') or 10):
        run=f.split('/')[-3]; ag=run.rsplit('_',1)[0]; day=re.search(r'## (\S+)',open(f).read()).group(1); team='Article Team' if '/agent_teams/' in f else None
        d={'agent':ag,'runId':run,'firstDay':day,'latestDay':day,'source':f"{(team+' / ') if team else ''}{ag} · run {run} · {day} · work_journal_active.md:{i+1}-{i+12}",'matches':[{'journalFile':f,'lines':f'{i+1}-{i+12}','day':day,'snippet':'\n'.join(c.split('\n')[:3])[:400],'matchedBy':'text','matchedWords':hit}]}
        if team: d['team']=team
        r.append(d)
    return {'results':r} if r else {'results':[],'note':'No matches; try other words.'}
OWNERS={'article-writer':'Article Writer (Article Team)','team-local-agent%3Aarticle-team%3Aarticle-reviewer':'Article Reviewer (Article Team)','team-local-agent%3Amarketing-team%3Asocial-media-writer':'Social Media Writer (Marketing Team)','release-engineer':'Release Engineer','semantic-global':'Everyone (shared by all agents)'}
def lessons(a):
    r=[]
    for _,f,(h,i,c) in search(glob.glob(M+'/semantic/*/*.md')+glob.glob(M+'/semantic-global/*.md'),a['query'],8,5):
        r.append({'owner':OWNERS[f.split('/')[-2]],'file':f,'lines':f'{i+1}-{i+len(c.split(chr(10)))}','heading':[x for x in c.split('\n') if x.startswith('#')][-1].lstrip('# '),'snippet':'\n'.join([x for x in c.split('\n') if x and not x.startswith('#')][:3])})
    return {'results':r} if r else {'note':'No documents match; try other words.'}
def answer(a): return {k:f(a) for k,f in (('semantic',lessons),('episodic',epi)) if a.get('memory_type') in (None,k)}
for line in sys.stdin:
    m=json.loads(line); i=m.get('id'); me=m.get('method')
    if i is None: continue
    if me=='initialize': res={'protocolVersion':m['params']['protocolVersion'],'capabilities':{'tools':{}},'serverInfo':{'name':'memory','version':'1'}}
    elif me=='tools/list': res={'tools':TOOLS}
    elif me=='tools/call':
        p=m['params']; o=answer(p.get('arguments') or {}); res={'content':[{'type':'text','text':json.dumps(o,ensure_ascii=False)}]}
    else: res={}
    print(json.dumps({'jsonrpc':'2.0','id':i,'result':res}),flush=True)
