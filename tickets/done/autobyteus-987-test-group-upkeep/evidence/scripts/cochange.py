import subprocess,re
R='/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-987-test-group-upkeep'
g=lambda *a:subprocess.run(['git','-C',R,*a],capture_output=True,text=True).stdout
S='autobyteus-server-ts/src/'; W='autobyteus-web/'
wd=lambda *n:'|'.join(f'{W}(components|services|composables|utils|stores)/([^/]+/)*{x}' for x in n)
C={
'agent-runs / turn failures':(rf'{S}(agent-execution/(?!backends|turn-failures|compaction)|standalone-agent-run-root|run-events/run-event-hub)|{W}services/(runOpen|runStatus|runInterrupt|eventMonitor|rootExecution)',rf'{S}(agent-execution/turn-failures|run-events/usage-limit)|{W}services/runContinuation|TurnFailure|turnFailure|turn-failure'),
'run-history server / run list web':(rf'{S}run-history/',rf'{W}(components/runList|components/workspace/history|utils/runTree|stores/(run(List|Tree|History)))'),
'remote-collab / nodes+private network':(rf'{S}remote-collaboration/|{W}services/nodeCollaboration|{W}components/workspace/remote',rf'{S}(private-network|node-files)/|{W}components/settings/nodes/|{W}electron/privateNetwork|{W}stores/(node(Row|List|Store|Change)|ownVpn|privateNetwork)'),
'collaboration / definition admission':(rf'{S}(agent-collaboration|agent-communication)/',rf'{S}collaboration-definition-admission/'),
'delegation+collaborators / messages':(rf'{S}agent-collaboration/(delegation|collaborators|running|execution/task|execution/remote)',rf'{S}(agent-communication|services/team-communication|agent-collaboration/(message-sender|execution/communication))|{W}services/collaborationMessages'),
'node-access / secrets':(rf'{S}(node-access|server-addressing)/|{W}electron/nodeAccess',rf'{S}secret-management/|KeyVault'),
'node-access / credential proxy':(rf'{S}(node-access|server-addressing)/|{W}electron/nodeAccess',rf'{S}credential-proxy/'),
'secrets / credential proxy':(rf'{S}secret-management/',rf'{S}credential-proxy/'),
'credential proxy / integrations':(rf'{S}credential-proxy/',rf'{S}integrations/|{W}components/(github|integrations)/'),
'extensions / integrations':(rf'{S}(extensions|declared-agent-tools)/|{W}(components/settings/extensions|services/extensions)',rf'{S}integrations/|{W}components/(github|integrations)/'),
'llm-providers / model routing':(rf'{S}llm-management/|{W}components/settings/providerApiKey',rf'{S}model-routing/|{W}components/settings/model-routing'),
'llm-providers / embeddings':(rf'{S}llm-management/|{W}components/settings/providerApiKey',rf'{S}embeddings/|{W}components/settings/embedding/'),
'memory / memory search':(rf'{S}(agent-memory|agent-episodic-catalog)/',rf'{S}memory-search/|{W}components/memory/MemorySearch|{W}stores/memorySearch'),
'desktop shell / embedded browser':(rf'{W}electron/(server|shell|launch-profile|windows|application|local-file-protocol)/',rf'{W}electron/browser/|{W}stores/browserShell|BrowserPanel'),
'desktop shell / Windows WSL':(rf'{W}electron/(server/|shell/|launch-profile/|browser/|local-file-protocol/)',rf'{W}electron/windows/|{W}components/windowsSetup'),
'build-release / server docker':(r'scripts/(desktop-package|application-sdk|module-cycles)|autobyteus-web/(scripts|linux-install)|\.github/workflows',r'autobyteus-server-ts/docker/|docker-launcher|server-docker'),
'app-runtime engine / app orchestration':(rf'{S}(application-engine|application-backend-api-gateway|application-storage|standalone-application-host|application-platform)/',rf'{S}(application-orchestration|application-agent-(communication|streaming))/'),
'team definitions / team runs':(rf'{S}agent-team-definition/|{W}components/agentTeams/',rf'{S}agent-team-execution/|{W}(services/teamExecution|components/workspace/team)'),
'org definitions / org runs':(rf'{S}agent-org-definition/|{W}components/agentOrgs/|{W}services/agentOrgDefinition',rf'{S}agent-org-execution/|{W}services/agentOrgExecution'),
'agent-tools mcp / project-task tools':(rf'{S}agent-tools/mcp/',rf'{S}agent-tools/project-tasks/'),
'projects / project-task tools':(rf'{S}projects/',rf'{S}agent-tools/project-tasks/'),
'collaboration / task+message tools':(rf'{S}(agent-collaboration|agent-communication)/',rf'{S}agent-tools/(task-delegation|team-communication|delegated-agents|agent-discovery)/'),
'user files / media tools':(rf'{S}(services/(run-file-changes|published-artifacts|reference-files))|{S}api/rest/.*user-file',rf'{S}(agent-tools/media|multimedia-management)/'),
'settings / person profile':(rf'{S}(services/server-settings|personal-settings)|{W}components/settings/ServerSettings',rf'{S}person-profile/|{W}components/settings/profile'),
'app-catalog / app-runtime':(rf'{S}application-(packages|bundles)/',rf'{S}application-(engine|orchestration|platform)/'),
}
ms=[l for l in g('log','--first-parent','--merges','--format=%H','--since=2026-10-01','origin/personal').split()]
F=[]
for h in ms:
    F.append([x for x in g('diff','--name-only',h+'^1',h).splitlines() if '__tests__' not in x and '/tests/' not in x and not x.startswith('tickets')])
F=[f for f in F if len(f)<400]
print('merges',len(F))
for k,(a,b) in C.items():
    A,B=re.compile(a),re.compile(b); both=ao=bo=0
    for f in F:
        x=any(A.search(p) and not B.search(p) for p in f); y=any(B.search(p) for p in f)
        both+=x and y; ao+=x and not y; bo+=y and not x
    small=both+bo or 1
    print(f'{k:42} first only {ao:3}  second only {bo:3}  both {both:3}  together {100*both//max(1,both+ao+bo):3}%  of second-half changes also touch first: {100*both//small}%')
