import sys,json,time,os,subprocess,glob
d='/private/tmp/e927ti/c'; sys.argv=[sys.argv[0],d]; sys.path.insert(0,'/private/tmp/e927ti')
from gql import gql
P='/Applications/AutoByteus.app/Contents/MacOS/AutoByteus'; gql('mutation{checkAgentRuntimes}'); time.sleep(4)
for k,m in {'claude_agent_sdk':'haiku','codex_app_server':'gpt-6-luna','antigravity_cli':'gemini-4-carbon-low','grok_build':'grok-4.5'}.items():
    ws=f'{d}/ws/{k}'; os.makedirs(ws)
    r=gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',{'i':{'agentDefinitionId':'rt-check','runtimeKind':k,'llmModelIdentifier':m,'autoExecuteTools':True,'workspaceRootPath':ws}})['data']['createAgentRun']
    if not r['success']: print(k,r); continue
    open(d+'/run','w').write(r['runId']); subprocess.run([P,'/private/tmp/e927ti/say.mjs',d,'Answer with the single word ready.'],env={**os.environ,'ELECTRON_RUN_AS_NODE':'1'},capture_output=True)
    f=f"{d}/server-data/memory/agents/{r['runId']}"
    for i in range(40):
        t=open(f+'/raw_traces_active.jsonl').read() if os.path.exists(f+'/raw_traces_active.jsonl') else ''
        if '"trace_type":"assistant"' in t: break
        time.sleep(2)
    i=json.load(open(f+'/run_metadata.json')).get('platformAgentRunId'); print(k,'answered' if '"trace_type":"assistant"' in t else 'NO ANSWER',i,flush=True)
    open(d+'/ids','a').write(f'{k} {i}\n')
