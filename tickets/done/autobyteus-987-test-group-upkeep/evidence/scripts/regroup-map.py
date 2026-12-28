"""Every regroup of round 2 as rules: which test file changes group, and the folder moves and catalog lines that follow.
usage: 987map.py <worktree> <out-moves> ; prints the new sizes, moves and lines"""
import re,os,sys,subprocess,collections,json
R=sys.argv[1]; os.chdir(R)
cat=open('TEST-CATALOG.md').read(); body=cat.split('\n## Groups\n',1)[1]
lines={}  # folder -> group
for b in re.split(r'\n### (?=`)','\n'+body)[1:]:
    i=re.match(r'`([a-z0-9-]+)`',b).group(1)
    for f in re.findall(r'  - `([^`]+)`',b): lines[f]=i
ids=list(dict.fromkeys(lines.values()))
out=subprocess.run(['node','scripts/test-catalog/files.mjs',*ids],capture_output=True,text=True).stdout
files={};cur=None
for l in out.splitlines():
    m=re.match(r'## ([a-z0-9-]+):',l)
    if m: cur=m.group(1)
    elif l.startswith('  ') and cur: files[l.strip()]=cur
S='autobyteus-server-ts/tests/'; W='autobyteus-web/'
RULES=[ # (from group, regex, to group)
# 1 team and org definitions
('collaboration',r'collaboration-definition-admission/','team-org-definitions'),
('teams',r'tests/(e2e/agent-team-definitions|unit/agent-team-definition|integration/agent-team-definition)/|components/agentTeams/|/teams/(agentTeamDefinition(Refresh|Store)|agent-team-definition\.|agent-team-detail-probe)','team-org-definitions'),
('orgs',r'unit/agent-org-definition/|components/agentOrgs/|services/agentOrgDefinition/|org-definition-navigation|/orgs/(agentOrgDefinition|agentOrg.*Definition)','team-org-definitions'),
# 2 node access
('node-access',r'secret-management/|server-setting-secret-names','secrets'),
('settings',r'/KeyVault\.','secrets'),
('node-access',r'credential-proxy/','integrations'),
('extensions',r'components/integrations/|utils/integrations/|/integrations-page-probe','integrations'),
('extensions',r'integrations/github|e2e/integrations/|components/github/|github-connection-line-probe','github-connection'),
# 3 llm providers
('llm-providers',r'/model-routing-settings-probe','runtime-availability'),
('llm-providers',r'model-routing/|/model-routing-(decisions|settings)-probe','model-routing'),
('llm-providers',r'embeddings/|/embedding/|/embedding-settings','embeddings'),
# 4 nodes
('remote-collaboration',r'tests/(e2e|integration|unit)/private-network/|node-files/|electron/privateNetwork|components/settings/|ElectronNodeRemovalRevocation|/pages/|api\.nodeRouting|/(nodeChangeDialogStore|nodeListStore|nodeRowStatus|nodeStore|ownVpnStore|privateNetworkNodesStore|windowNodeContextStore)\.|/(node-vocabulary|nodes-sections-layout|remote-nodes-page)-probe|private-network-one-click-pair|utils/__tests__/remote-collaboration/','nodes'),
# 5 run list
('run-history',r'components/runList/|components/workspace/history/|composables/__tests__/run-history/|utils/runTree/|utils/__tests__/run-history/|/(runList|runTree|runSectionMode)Store\.|runHistory(ListedFolders|ListedRuns|Navigation|TeamExecutionRows|TeamRows|SelectionActions)|/(run-expand-motion|unlisted-open-run|large-runs-load-less)','run-list'),
# 6 server docker
# 7 media tools
('agent-tools',r'agent-tools/media/','media-tools'),
('user-files',r'e2e/media/','media-tools'),
('settings',r'/MediaDefaultModelsCard\.','media-tools'),
# 8 person profile
('settings',r'person-profile/|person-picture-access|components/settings/profile/|personProfileStore','person-profile'),
('agent-definitions',r'person-avatar-probe|\.personAvatar\.','person-profile'),
# 9 agent tools by feature
('agent-tools',r'agent-tools/project-tasks/','projects'),
('agent-tools',r'agent-tools/(task-delegation|team-communication|agent-discovery|delegated-agents)/','collaboration'),
('agent-tools',r'agent-tools/memory/','memory'),
('agent-tools',r'agent-tools/published-artifacts/','user-files'),
('agent-tools',r'list-available-agent-runtimes-tool','runtime-availability'),
('agent-tools',r'switch-agent-runtime-account-tool','runtime-accounts'),
# 10 single files
('antigravity-runtime',r'agent-work-journal/','work-journal'),
('settings',r'/MemorySyncCard\.','memory-sync'),
('settings',r'components/server/|/serverStore\.','desktop-shell'),
('web-shell',r'components/notifications/','updates'),
# 11 tests that import no product code, judged by what they say they prove
('computers',r'/nodes-docker-address-probe','nodes'),
('settings',r'/(agent-settings-focused|settings-saved-model-refresh|switch-settings)-cases','run-settings'),
('run-history',r'/stopped-run-model-config-graphql','run-settings'),
('streaming',r'/chat-draft-rows-live-probe','composer'),
('teams',r'/team-reload-member-freshness-probe','team-org-definitions'),
('projects',r'/message-references-every-view','collaboration'),
]
new=dict(files); used=collections.Counter()
for f,g in files.items():
    for i,(a,rx,b) in enumerate(RULES):
        if g==a and re.search(rx,f): new[f]=b; used[i]+=1; break
for i,(a,rx,b) in enumerate(RULES): print(f'{used[i]:3} {a} -> {b}   {rx[:70]}')
# folder lines: walk each old line; pure subtree -> one line; else split
moves={}; nl={}
IDS=set(new.values())|set(files.values())
FORCED=lambda f:('scripts/server-docker-tests/' if f.startswith('scripts/tests/') and new[f]=='server-docker' else S+'unit/agent-tools/mcp/' if f.endswith('unit/agent-tools/tool-result-rule-families.test.ts') else None)
tree=collections.defaultdict(list)
def walk(d,fs):
    gs={new[f] for f in fs}
    if len(gs)==1:
        g=gs.pop(); base=os.path.basename(d.rstrip('/'))
        if base in IDS and base!=g and lines_of(d)!=g:
            t=os.path.dirname(d.rstrip('/'))+'/'+g+'/'
            for f in fs: moves[f]=t+f[len(d):]
            d=t
        assert nl.setdefault(d,g)==g; return
    direct=[f for f in fs if os.path.dirname(f)+'/'==d]; subs=collections.defaultdict(list)
    for f in fs:
        if f not in direct: subs[d+f[len(d):].split('/')[0]+'/'].append(f)
    old=lines_of(d); base=os.path.basename(d.rstrip('/'))
    dg=collections.Counter(new[f] for f in direct)
    for f in direct:
        g=new[f]
        if base==old: t=d if (g==old and not subs) else os.path.dirname(d.rstrip('/'))+'/'+g+'/'
        elif len(dg)==1 and not subs: t=d
        else: t=d+g+'/'
        if t!=d: moves[f]=t+os.path.basename(f)
        nl.setdefault(t,g); assert nl[t]==g,(t,g,nl[t])
    for s,x in subs.items(): walk(s,x)
def lines_of(d):
    while d and d not in lines: d=os.path.dirname(d.rstrip('/'))+'/'
    return lines.get(d)
by=collections.defaultdict(list)
for f in files:
    d=lines_of(os.path.dirname(f)+'/'); L=os.path.dirname(f)+'/'
    while L not in lines: L=os.path.dirname(L.rstrip('/'))+'/'
    by[L].append(f)
for L,fs in by.items():
    keep=[]
    for f in fs:
        t=FORCED(f)
        if t: moves[f]=t+os.path.basename(f); assert nl.setdefault(t,new[f])==new[f]
        else: keep.append(f)
    if keep: walk(L,keep)
# merge lines never nest check
ks=sorted(nl)
for a in ks:
    for b in ks:
        if a!=b and b.startswith(a): print('NEST',a,nl[a],b,nl[b])
o=collections.Counter(files.values()); n=collections.Counter(new.values())
print('\nmoved files',len(moves),'regrouped',sum(files[f]!=new[f] for f in files),'groups',len(n),'lines',len(nl))
for g in sorted(set(o)|set(n)):
    if o[g]!=n[g]: print(f'  {g}: {o[g]} -> {n[g]}')
with open(sys.argv[2],'w') as h:
    for a,b in sorted(moves.items()): h.write(f'{a} -> {b}\n')
json.dump({'lines':nl,'new':new,'old':files},open(sys.argv[2]+'.json','w'))
