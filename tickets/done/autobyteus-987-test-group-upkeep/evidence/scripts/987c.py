# every test command of implementation + API/E2E runs since 2026-12-01, with ticket (worktree name), duration, files run
import json,os,re,glob,sys,datetime,collections
P='/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-987-test-group-upkeep/tickets/done/autobyteus-823-test-selection/probes/role_time.py'
src=open(P).read(); 
TEST=re.compile(r"vitest|test:unit|test:integration|test:e2e|test:nuxt|test:electron|test:conversation-order|test:native-input|mobile-shell-probe|-probe\.mjs|unittest|node --test|xcodebuild[^|\n]*test|connectedAndroidTest",re.I)
WHOLE=re.compile(r"(test:unit|test:integration|test:e2e|test:nuxt|test:electron|test:e2e:mobile-shell)(?![:\w-])(?![^\n;&|]*?(tests?/|\.spec|\.test|--cases|\s-t\s|--testNamePattern|components|composables|stores|services|utils|electron/|\$))",re.I)
READ=re.compile(r"^\s*(cat|sed|grep|git|ls|tail|head|awk|python3? -)")
root='/Users/normy/.autobyteus/server-data/memory/agent_teams'; since=datetime.datetime(2026,12,1).timestamp()
out=[]
for team in glob.glob(root+'/software_engineering_team_*'):
  for role in('implementation_engineer','api_e2e_engineer'):
    for run in glob.glob(f'{team}/{role}_*'):
      fs=sorted(glob.glob(run+'/raw_traces_*.jsonl'))
      if not fs or os.path.getmtime(fs[-1])<since: continue
      ev=[]
      for f in fs:
        if os.path.getmtime(f)<since: continue
        for l in open(f,errors='replace'):
          try: e=json.loads(l)
          except Exception: continue
          if e.get('ts',0)>=since and e.get('trace_type') in('tool_call','tool_result','system_task_notification'): ev.append(e)
      ev.sort(key=lambda e:e['ts'])
      calls={}; cur='?'; notes=[(e['ts'],e.get('content') or '') for e in ev if e['trace_type']=='system_task_notification']
      for e in ev:
        a=e.get('tool_args') or {}; c=a.get('command') or a.get('cmd') or ''
        if isinstance(c,list): c=' '.join(map(str,c))
        if e['trace_type']=='tool_call':
          m=re.findall(r'autobyteus-worktrees/([\w.-]+)',c) or re.findall(r'tickets/(?:in-progress|done)/([\w.-]+)',c)
          if m: cur=re.sub(r'-(api-e2e|review|validation|impl).*$','',m[-1])
          calls[e.get('tool_call_id')]=(e['ts'],c,a,cur)
        elif e['trace_type']=='tool_result':
          q=calls.get(e.get('tool_call_id'))
          if not q: continue
          s,c,a,t=q
          if not TEST.search(c): continue
          r=e.get('tool_result'); r=r if isinstance(r,str) else json.dumps(r)
          en=e['ts']; bg=bool(a.get('run_in_background'))
          if bg:
            d=a.get('description') or ''; h=next((x for x,y in notes if x>s and d and d in y),None)
            if h is None: continue
            en=h
          nf=sum(int(x) for x in re.findall(r'Test Files\s+(?:\\u001b\[[\d;]*m|\x1b\[[\d;]*m|\d+ failed|\s|\|)*(\d+) passed',r))
          dur=en-s
          if dur<3 and not nf: continue
          out.append(dict(role=role[:4],team=os.path.basename(team)[-8:],ticket=t,day=datetime.datetime.fromtimestamp(s).strftime('%m-%d'),dur=dur,files=nf,bg=bg,whole=bool(WHOLE.search(c)),cat='test-catalog:files' in c,cmd=c[:1500]))
json.dump(out,open('/tmp/987-cmds.json','w')); print(len(out))
