"""Writes the regrouped folder lines and the changed group texts into TEST-CATALOG.md."""
import re,json,sys
p=sys.argv[1]+'/TEST-CATALOG.md'; s=open(p).read(); nl=json.load(open('/tmp/987moves2.txt.json'))['lines']
W='autobyteus-web/{components,services,composables,utils,stores}/ named '
S='autobyteus-server-ts/src/'
T={ # id: (title, proves, needed when, code)
'team-org-definitions':('Team and org definitions','What a team or org is made of: its definition files, creating, editing and deleting one, its members, roles and handoffs, what a definition is refused for, the team and org pages.','Changes to team or org definitions, their pages or their checks; for running one pick `teams` or `orgs`.',f'`{S}agent-team-definition`; `{S}agent-org-definition`; `{S}collaboration-definition-admission`; {W}agentorgdefinition, agentorgs, agentteams'),
'teams':('Agent teams: runs','Team runs: launch, members, membership changes, team streams, team views.','Changes to running a team; for the definition pick `team-org-definitions`.',f'`{S}agent-team-execution`; {W}teamexecution'),
'orgs':('Agent orgs: runs','Org runs: launch, containers and their units, saved settings, org views.','Changes to running an org; for the definition pick `team-org-definitions`.',f'`{S}agent-org-execution`; {W}agentorgexecution'),
'collaboration':('Collaboration and delegation','Delegation, collaborators, task agents, inter-agent messages and their streams, and the agent tools for them (delegate, message, list agents, handoff rules).','Changes to delegating work or agents talking to each other.',f'`{S}agent-collaboration`; `{S}agent-communication`; `{S}services/team-communication`; `{S}agent-tools/{{agent-communication,agent-discovery,delegated-agents,task-delegation}}`; {W}agentcollaboration, collaboration, collaborationmessages, collaborators, peerruns'),
'node-access':('Node access','Who may do what on a node: access rules, route permissions, access codes, owner credentials, reachable addresses.','Changes to who may do what on a node. Any new route.',f'`{S}node-access`; `{S}server-addressing`; {W}nodeaccess; `autobyteus-web/electron/nodeAccess`'),
'secrets':('Secrets and the Key Vault','Stored secrets: the vault, provider credentials, importing keys, sharing them with other nodes, the test vault, the Key Vault page.','Changes to how a secret is stored, read, imported or shared.',f'`{S}secret-management`; `autobyteus-web/components/settings/vault`'),
'integrations':('Integrations and the credential proxy','Connecting an outside service for agents: the integration catalog and page, connections, git and API calls through the credential proxy, provider relays.','Changes to integrations, the credential proxy or a provider relay.',f'`{S}credential-proxy`; {W}integrations'),
'github-connection':('GitHub connection','The node\'s own GitHub connection: private repositories for agent packages and skills, access rules, rate limits, the connection line.','Changes to how the node reads GitHub, or to agent packages or skills from private repositories.',f'`{S}integrations/github`; `autobyteus-web/components/github`'),
'extensions':('Extensions','Extensions, what an extension gives agents (its tools on both tool routes and its skills, for the agents that have it ticked), the voice input extension.','Changes to extensions, the extension contract, or the tools an extension declares.',f'`{S}extensions`; `{S}declared-agent-tools` (applications declare tools in the same form: `application-agent-tools`); {W}extensions'),
'llm-providers':('LLM providers and models','Providers, API keys in use, custom providers, the model lists and which model a run may use (server and web).','Changes to providers or models.',f'`{S}llm-management`; {W}catalog; `autobyteus-web/components/settings/providerApiKey`'),
'model-routing':('Model Routing','The Model Router: its settings, choosing a runtime and model for a start or at a usage limit, switch proposals, the request log.','Changes to Model Routing or to what happens at a usage limit.',f'`{S}model-routing`; `{S}agent-tools/model-routing`; `autobyteus-web/components/settings/model-routing`'),
'embeddings':('Embeddings','The embedding models: downloads, the index, nearest search, the Embedding settings.','Changes to embeddings; for what searches with them pick `memory` or `projects`.',f'`{S}embeddings`; `autobyteus-web/components/settings/embedding`'),
'remote-collaboration':('Remote collaboration','Agents of different nodes working together: pairing peers, remote runs, delegation and messages between nodes.','Changes to runs, delegation or messages that cross nodes.',f'`{S}remote-collaboration`; {W}nodecollaboration; `autobyteus-web/components/workspace/remote`'),
'nodes':('Nodes and the private network','The user\'s nodes and how they reach each other: the Nodes page, node list and node switching, the private network, own VPN, files on another node.','Changes to the Nodes page, connecting a node, the private network or node files.',f'`{S}private-network`; `{S}node-files`; `autobyteus-web/components/settings/nodes`; `autobyteus-web/electron/privateNetwork`; autobyteus-web/stores/ named node, ownVpn, privateNetwork'),
'run-history':('Run history','Stored runs: their records, projections and history lists on the server, reopening a run, and the web\'s reading of them.','Changes to what a run stores, or to reading or reopening it; for how runs are listed pick `run-list`.',f'`{S}run-history`; {W}runhistory'),
'run-list':('Run list and run tree','The web\'s run list and run tree: rows, groups, order, status, folding, archive, tasks under a run.','Changes to how runs are listed in the sidebar.',f'{W}runlist, runtree; `autobyteus-web/components/workspace/history`'),
'agent-tools':('Agent tools: host and shared rules','How the server gives agents its tools: the tool host and sessions, results, long command limits, the browser tools.','Changes to the tool host, to the form of tool results or to the browser tools. A tool of one feature is in that feature\'s group.',f'`{S}agent-tools/{{browser,mcp,search}}`'),
'media-tools':('Media tools','The agents\' image, audio and speech tools and the default media models.','Changes to generating media.',f'`{S}agent-tools/media`; `{S}multimedia-management`; `autobyteus-web/components/settings/MediaDefaultModelsCard.vue`'),
'person-profile':('Person profile','The user\'s own name and picture: saving them, who may read them, where they show.','Changes to the profile or the user\'s picture.',f'`{S}person-profile`; `autobyteus-web/components/settings/profile`'),
'settings':('Settings','Server settings, personal settings, the Settings pages.','Changes to settings.',f'`{S}personal-settings`; `{S}services/server-settings*`; {W}settings'),
}
E={ # small text edits
'user-files':[('run file changes, media, file previews','run file changes, stored media, file previews'),(f'; `{S}multimedia-management`',''),('- Code: ',f'- Code: `{S}agent-tools/published-artifacts`; ')],
'projects':[('Projects, project tasks, task search,','Projects, project tasks and the agent tools for them, task search,'),('- Code: ',f'- Code: `{S}agent-tools/project-tasks`; ')],
'memory':[('- Code: ',f'- Code: `{S}agent-tools/memory`; ')],
'desktop-shell':[('server process;','server process, the server start and stop screens;'),('named browser, launch-profile, local-file-protocol, shell','named browser, launch-profile, local-file-protocol, server, shell')],
'updates':[('Update notifications, node updates','Update notifications and the Notification Center, node updates'),('`autobyteus-web/stores/capabilities`','`autobyteus-web/stores/capabilities`; `autobyteus-web/components/notifications`')],
'web-shell':[(', notifications, popover',', popover')],
'antigravity-runtime':[('The AGY runtime: transport,','The AGY runtime: its CLI, transport,'),('failures, teams on AGY, and whether its CLI can run.','failures, teams on AGY.')],
'runtime-availability':[('What can run on a node now: which','What can run on a node now, asked the same way of every runtime: which'),("or the launch check.","or the launch check; for the CLI, sign-in or client of one runtime pick that runtime's group.")],
'computers':[('application computers, VNC, Docker nodes.','application computers, the node desktop (VNC).')],
}
head,body=s.split('\n## Groups\n',1); blocks=re.split(r'\n(?=### `)','\n'+body); pre,blocks=blocks[0],blocks[1:]
B={re.match(r'### `([^`]+)`',b).group(1):b for b in blocks}; order=list(B)
AFTER={'team-org-definitions':'agent-packages','run-list':'run-history','nodes':'remote-access','secrets':'node-access','integrations':'extensions','github-connection':'integrations','model-routing':'llm-providers','embeddings':'model-routing','media-tools':'user-files','person-profile':'settings'}
for g,a in AFTER.items(): order.insert(order.index(a)+1,g)
out=[]
for g in order:
    if g in T: t,pr,nw,c=T[g]; b=f'### `{g}`: {t}\n- Proves: {pr}\n- Needed when: {nw}\n- Code: {c}\n- Folders:\n'
    else:
        b=B[g]; b=b[:b.index('- Folders:')]+'- Folders:\n'
        for x,y in E.get(g,[]): assert x in b,(g,x); b=b.replace(x,y,1)
    b+=''.join(f'  - `{d}`\n' for d in sorted(k for k,v in nl.items() if v==g)); out.append(b)
R=[('tests construct that owner. Typically `agent-runs`, `teams`, `orgs`, `collaboration`,','tests construct that owner. Typically `agent-runs`, `teams`, `orgs`, `collaboration`,'),
('`agent-tools`, `mcp-and-tool-lists`, `collaboration`,','`agent-tools`, `mcp-and-tool-lists`, `collaboration`, `projects`,'),
('`agent-runs`, `streaming`, `run-history`, `teams`,','`agent-runs`, `streaming`, `run-history`, `run-list`, `teams`,'),
('`migrations`, `projects`, `remote-collaboration` (startup e2e)','`migrations`, `projects`, `nodes` and `remote-collaboration` (startup e2e)')]
for x,y in R: assert x in head,x; head=head.replace(x,y,1)
open(p,'w').write(head+'\n## Groups\n'+pre+'\n'+'\n'.join(out))
