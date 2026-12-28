# CRR-001: DEC-012's bar (share of the second part's merges that also touch the first) for parts the package did not measure.
# usage: cochange-check.py <worktree>
import subprocess, re, os, sys
os.chdir(sys.argv[1])
g = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, errors='replace').stdout
S = 'autobyteus-server-ts/src/'; W = 'autobyteus-web/'; T = 'autobyteus-ts/src/'
PS = rf'{S}personal-settings/|PersonalSetting|personalSetting|personal-setting'
PS = rf'{S}personal-settings/|PersonalSetting|personalSetting|personal-setting'
NF = rf'{S}node-files/'
AB = rf'{W}components/settings/About'
C = {
 'settings / personal settings': (rf'{S}services/server-settings|{S}api/graphql/types/server-settings|{W}(components/settings/(ServerSettings|About|Display|Language|Featured|LiveResponse|ShowInternal)|stores/serverSettings|pages/settings)', PS),
 'agent-definitions / personal settings': (rf'{S}agent-(definition|customization)|{W}components/agents/|{W}stores/agentDefinition', PS),
 'team-org-definitions / personal settings': (rf'{S}(agent-team-definition|agent-org-definition|collaboration-definition-admission)/|{W}components/agent(Teams|Orgs)/', PS),
 'nodes / node files': (rf'{S}private-network/|{W}(components/settings/nodes|electron/privateNetwork)/|{W}stores/(node(Row|List|Store|Change)|ownVpn|privateNetwork)', NF),
 'user-files / node files': (rf'{S}(services/(run-file-changes|reference-files|published-artifacts|media-storage)|api/rest/.*file)', NF),
 'settings / About page': (rf'{S}services/server-settings|{W}components/settings/ServerSettings', AB),
 'updates / About page': (rf'{S}update-notifications/|{W}(electron/updater|stores/(appUpdate|updateChecks)|components/(notifications|app))', AB),
 'agent-tools host / browser tools': (rf'{S}agent-tools/(mcp|search|shared|[^/]+\.ts)', rf'{S}agent-tools/browser/'),
 'user-files / published artifacts': (rf'{S}services/(run-file-changes|reference-files|media-storage)|{S}api/rest/.*(file|media)|{W}.*(download|eventMonitorFilePaths|pdf)', rf'{S}(services/published-artifacts|agent-tools/published-artifacts)'),
}
F = []
for h in g('log', '--first-parent', '--merges', '--format=%H %cs %s', '--since=2026-10-01', 'origin/personal').splitlines():
    h, d, s = h.split(' ', 2)
    f = [x for x in g('diff', '--name-only', h + '^1', h).splitlines() if '__tests__' not in x and '/tests/' not in x and 'tickets/' not in x]
    if len(f) < 400: F.append((d, s, f))
for k, (a, b) in C.items():
    A, B = re.compile(a), re.compile(b); ao = 0; bo = []; both = []
    for d, s, f in F:
        x = any(A.search(p) for p in f); y = any(B.search(p) for p in f)
        if x and y: both.append(f'{d} {s[:90]}')
        elif y: bo.append(f'{d} {s[:90]}')
        elif x: ao += 1
    t = len(both) + len(bo)
    print(f'\n{k}: first only {ao}, second only {len(bo)}, both {len(both)} -> {100*len(both)//t if t else "-"}%')
    [print('   both  ', x) for x in both]; [print('   second', x) for x in bo]
