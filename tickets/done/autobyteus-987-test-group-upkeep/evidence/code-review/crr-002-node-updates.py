# CRR-002: node updates, and the parts under half that need a decision. usage: crr-002-node-updates.py <worktree>
import subprocess,re,os,sys
os.chdir(sys.argv[1])
g=lambda *a:subprocess.run(['git',*a],capture_output=True,text=True,errors='replace').stdout
S='autobyteus-server-ts/src/';W='autobyteus-web/'
UPD=rf'{S}update-notifications/|{W}(electron/updater|components/notifications|services/updateNotifications)/|{W}electron/application/.*[uU]pdate|{W}components/settings/(UpdateChecks|About)|{W}stores/(appUpdate|updateA|updateN|updateC|capabilities/)|{S}api/graphql/types/update-'
NODES=rf'{S}private-network/|{W}components/settings/nodes/(?!.*Update)|{W}electron/privateNetwork|{W}stores/(node(?!.*Update)|ownVpn|privateNetwork)|{W}components/settings/NodeManager'
C={
'node auto-update (electron)':({'updates':UPD,'nodes':NODES},rf'{W}electron/nodeAutoUpdate/'),
'node update button/store (web)':({'updates':UPD,'nodes':NODES},rf'{W}components/settings/nodes/.*Update|{W}stores/nodeServerUpdate'),
'node-update (server)':({'updates':UPD,'nodes':NODES},rf'{S}node-update/'),
'all node updates':({'updates':UPD,'nodes':NODES,'nodes, only private network':rf'{S}private-network/|{W}electron/privateNetwork','nodes, only page':rf'{W}components/settings/nodes/(?!.*Update)'},rf'{W}electron/nodeAutoUpdate/|{W}components/settings/nodes/.*Update|{W}stores/nodeServerUpdate|{S}node-update/'),
'node desktop':({'computers':rf'{S}(computers|application-computers|desktop-streams)/|{W}.*(ComputersPanel|DesktopTile|managedComputers|sharedFolders|VncSession|DesktopConnection|desktopStream|computersClient|NodeDesktop)','remote-access':rf'{S}remote-access/'},rf'{S}node-desktop/'),
'agent package definitions':({'agent-packages':rf'{S}agent-packages/|{W}.*[aA]gentPackage','definitions':rf'{S}(agent-definition|agent-team-definition|agent-org-definition)/'},rf'{S}agent-package-definitions/'),
'skill update notices':({'skills':rf'{S}(skills|agent-customization/.*skill)|{W}(components|stores|services)/.*[sS]kill'},rf'{S}skill-update-notices/'),
'tool list updates':({'mcp-and-tool-lists':rf'{S}(mcp-gateway|mcp-server-management)/|{W}.*[mM]cp'},rf'{S}tool-list-updates/'),
'mcp gateway':({'mcp-and-tool-lists':rf'{S}(tool-list-updates|mcp-server-management)/|{W}.*[mM]cp','agent-tools':rf'{S}agent-tools/mcp/','node-access':rf'{S}node-access/'},rf'{S}mcp-gateway/'),
'server addressing':({'node-access':rf'{S}node-access/|{W}.*[nN]odeAccess'},rf'{S}server-addressing/'),
'background task notices':({'background-tasks':rf'{S}.*background-task(?!-notices)|{W}.*[bB]ackgroundTask'},rf'{S}background-task-notices/'),
}
F=[]
for l in g('log','--first-parent','--merges','--format=%H %cs %s','--since=2026-10-01','c6f7f8ce80').splitlines():
    h,d,s=l.split(' ',2)
    f=[x for x in g('diff','--name-only',h+'^1',h).splitlines() if not re.search('__tests__|/tests/|^tickets/',x)]
    if len(f)<400:F.append((d,s,f))
for k,(o,b) in C.items():
    B=re.compile(b);t=[x for x in F if any(B.search(p) for p in x[2])]
    r={n:[any(re.search(a,p) and not B.search(p) for p in x[2]) for x in t] for n,a in o.items()}
    print(f'\n{k}: '+', '.join(f'{n} {sum(v)}/{len(t)}' for n,v in r.items()))
    if k in('all node updates','agent package definitions','skill update notices','tool list updates','server addressing'):
        for i,x in enumerate(t): print('  ',x[0],x[1][:80],'|',' '.join(n for n in r if r[n][i]) or '-', '| files of the part:',sum(bool(B.search(p)) for p in x[2]))
