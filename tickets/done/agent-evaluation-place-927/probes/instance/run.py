import sys,json,time
d,text=sys.argv[1],sys.argv[2]; sys.argv=[sys.argv[0],d]; sys.path.insert(0,'/private/tmp/e927ti')
from gql import gql
s=gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id isCustom} llmModels{modelIdentifier}}}')
m=[x for p in s['data']['providerModelCatalogSnapshots'] if p['ownerProvider']['isCustom'] for x in p['llmModels']]; print('model',m)
if not m:
    pid=[p['ownerProvider']['id'] for p in s['data']['providerModelCatalogSnapshots'] if p['ownerProvider']['isCustom']]; print(pid, str(gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}',{'p':pid[0]}))[:300]); s=gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id isCustom} llmModels{modelIdentifier}}}'); m=[x for p in s['data']['providerModelCatalogSnapshots'] if p['ownerProvider']['isCustom'] for x in p['llmModels']]
import os; ws=d+'/../ws-'+str(int(time.time())); os.makedirs(ws); ws=os.path.realpath(ws)
r=gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',{'i':{'agentDefinitionId':'rt-check','runtimeKind':'autobyteus','llmModelIdentifier':m[0]['modelIdentifier'],'autoExecuteTools':True,'workspaceRootPath':ws}}); print(str(r)[:400])
open(d+'/run','w').write(r['data']['createAgentRun']['runId'])
