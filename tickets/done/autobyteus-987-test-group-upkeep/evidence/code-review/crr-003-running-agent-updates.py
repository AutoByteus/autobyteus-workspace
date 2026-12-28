# CRR-003: files touched per part, in every merge since 2026-10-01 that touches either half of running-agent-updates. usage: crr-003-running-agent-updates.py <worktree>
import subprocess,re,os,sys
os.chdir(sys.argv[1])
g=lambda *a:subprocess.run(['git',*a],capture_output=True,text=True,errors='replace').stdout
S='autobyteus-server-ts/src/'
P={'skill-notices':rf'{S}skill-update-notices/','tool-lists':rf'{S}tool-list-updates/','skills':rf'{S}skills/|autobyteus-web/(components|stores|services)/.*[sS]kill','mcp':rf'{S}(mcp-gateway|mcp-server-management)/|autobyteus-web/.*[mM]cp'}
for l in reversed(g('log','--first-parent','--merges','--format=%H %cs %s','--since=2026-10-01','c6f7f8ce80').splitlines()):
    h,d,s=l.split(' ',2)
    f=[x for x in g('diff','--name-only',h+'^1',h).splitlines() if not re.search('__tests__|/tests/|^tickets/',x)]
    if len(f)>=400: continue
    n={k:sum(bool(re.search(v,x)) for x in f) for k,v in P.items()}
    if n['skill-notices'] or n['tool-lists']: print(d,s[:70].ljust(70),n)
print(g('log','--diff-filter=A','--format=%cs','--','autobyteus-server-ts/src/tool-list-updates').split()[-1:])
