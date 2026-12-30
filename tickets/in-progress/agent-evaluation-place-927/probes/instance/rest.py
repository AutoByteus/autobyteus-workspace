import sys,json,time,os,subprocess
sys.path.insert(0,'/private/tmp/e927ti'); sys.argv=[sys.argv[0],'/private/tmp/e927ti/b']+sys.argv[1:]
from gql import gql
r=gql('mutation{checkAgentRuntimes}'); print('check',str(r)[:120])
t=time.time()
for i in range(60):
    r=gql('{agentRuntimes{runtimeKind installed installedVersion checkInProgress accounts{id active state} key{label problem{problem}}}}')
    if 'data' not in r: print(r); break
    if i>0 and not any(x['checkInProgress'] for x in r['data']['agentRuntimes']): break
    time.sleep(1)
print(f'{time.time()-t:.0f}s'); [print(x['runtimeKind'],x['installed'],x['installedVersion'],[a['state'] for a in x['accounts']],x['key']) for x in r['data']['agentRuntimes']]
