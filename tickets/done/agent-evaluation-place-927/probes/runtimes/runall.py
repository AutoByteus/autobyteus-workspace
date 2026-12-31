import sys,time,subprocess,os,random,glob,concurrent.futures as cf
sys.path.insert(0,'/private/tmp/e927rt'); from api import *
T='/private/tmp/e927rt'; P='/Applications/AutoByteus.app/Contents/MacOS/AutoByteus'
d=sys.argv[1]; only=sys.argv[2:]
MODELS={'claude_agent_sdk':'haiku','codex_app_server':'gpt-6-luna','antigravity_cli':'gemini-4-carbon-low','grok_build':'grok-4.5','deepseek_harness':'deepseek-v4-flash','autobyteus':'deepseek-v4-flash'}
def tc(*a,timeout=400):
    r=subprocess.run([P,T+'/probe/test-copy.mjs',*a,'--dir',f'{T}/{d}'],capture_output=True,text=True,timeout=timeout,env={**os.environ,'ELECTRON_RUN_AS_NODE':'1'})
    return r.returncode,(r.stdout+r.stderr).strip()
def one(k):
    ws=f'{T}/ws/{d}-{k}-{int(time.time())}'; os.makedirs(ws); n=random.randint(1000,9999)
    open(ws+'/number.txt','w').write(str(n)); open(ws+'/check.sh','w').write(open(T+'/check.sh').read())
    out=[f'== {k} / {MODELS[k]}  expected {4127+n}']; t=time.time()
    r=gql(d,'mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',{'i':{'agentDefinitionId':'rt-check','runtimeKind':k,'llmModelIdentifier':MODELS[k],'autoExecuteTools':True,'workspaceRootPath':ws}})
    if 'errors' in r or not r['createAgentRun']['success']: return '\n'.join(out+['CREATE '+str(r)[:500]])
    run=r['createAgentRun']['runId']; out.append('run '+run)
    for text in ['Run "sh check.sh" in your workspace folder and answer with the number it prints.','Which number did you just tell me? Answer from this conversation, without any tool.']:
        c,o=tc('say','--run',run,'--text',text)
        if c: out.append('SAY '+o[:500]); break
        c,o=tc('wait','--run',run,'--quiet','12','--timeout','240'); out.append(('' if not c else 'WAIT ')+o[-300:].replace('\n',' | '))
        if c: break
    f=ws+'/result.txt'; out.append(open(f).read().strip() if os.path.exists(f) else 'NO result.txt'); out.append(f'{time.time()-t:.0f} s')
    return '\n'.join(out)
if __name__=='__main__':
    r=gql(d,'mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){__typename}}',{'i':{'sourceKind':'LOCAL_PATH','source':T+'/pkg'}}); print('import',str(r)[:300])
    with cf.ThreadPoolExecutor(6) as ex:
        for x in ex.map(one,only or list(MODELS)): print(x,flush=True)
