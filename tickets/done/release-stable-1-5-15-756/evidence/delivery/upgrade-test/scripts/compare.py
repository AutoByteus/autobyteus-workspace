# Is everything the old version showed still shown by the new build? Usage: python3 -I compare.py before.json after.json
import json, sys, re
b = json.load(open(sys.argv[1])); a = json.load(open(sys.argv[2]))
def strings(v):
    if isinstance(v, str): yield v
    elif isinstance(v, dict):
        for x in v.values(): yield from strings(x)
    elif isinstance(v, list):
        for x in v: yield from strings(x)
for side in ('A', 'B'):
    if not a[side].get('runs'):
        print(side, 'not read'); continue
    for run, old in b[side]['runs'].items():
        new = a[side]['runs'].get(run, {})
        pool = list(strings(new))
        olds = [(m.get('kind'), m.get('role') or m.get('toolName'), m.get('content') or '') for m in old.get('conversation', [])]
        missing = [(k, r, c[:70]) for k, r, c in olds if c and not any(c in s or (len(s) > 60 and s in c) for s in pool)]
        print(side, run[:34], 'old messages', len(olds), 'new frames', len(new.get('frames', new.get('conversation', []))), 'missing', len(missing), new.get('error', ''))
        for m in missing: print('    ', m)
    for key in ('agentDefinitions', 'agentTeamDefinitions', 'agentOrgDefinitions', 'workspaces', 'projects', 'projectTasks', 'peerNodes', 'listApplications', 'applicationPackages', 'serverSettings', 'phoneSettings', 'phoneDevices', 'orgHistory'):
        diffs = []
        def walk(o, n, path):
            if isinstance(o, dict):
                if not isinstance(n, dict): diffs.append((path, o, n)); return
                for k, v in o.items(): walk(v, n.get(k, '<absent>'), path + '.' + k)
            elif isinstance(o, list):
                if not isinstance(n, list) or len(o) != len(n): diffs.append((path + ' (length)', len(o), len(n) if isinstance(n, list) else n)); 
                if isinstance(n, list):
                    ident = lambda x: x.get('id') or x.get('taskId') or x.get('projectId') or x.get('workspaceRootPath') or x.get('nodeId') or x.get('deviceId') or x.get('packageId') if isinstance(x, dict) else None
                    if o and all(ident(x) for x in o):
                        index = {ident(x): x for x in n if isinstance(x, dict) and ident(x)}
                        for x in o: walk(x, index.get(ident(x), '<absent>'), path + '[' + str(ident(x))[-24:] + ']')
                    else:
                        for i, x in enumerate(o): walk(x, n[i] if i < len(n) else '<absent>', path + '[%d]' % i)
            elif o != n: diffs.append((path, o, n))
        walk(b[side].get(key), a[side].get(key), key)
        for d in diffs[:12]:
            print(side, 'DIFF', d[0], '|', re.sub(r'6170[0-9a-f]{40,}', '<PKG>', str(d[1]))[:120], '=>', re.sub(r'6170[0-9a-f]{40,}', '<PKG>', str(d[2]))[:120])
    print(side, 'migrations new:', [(m['migrationId'], m['status']) for m in a[side]['getAppDataMigrations'] if m['migrationId'] not in {x['migrationId'] for x in b[side]['getAppDataMigrations']}])
    print(side, 'migrations not succeeded:', [(m['migrationId'], m['status']) for m in a[side]['getAppDataMigrations'] if m['status'] != 'SUCCEEDED'])
print('attachments same:', a['attachments'] == b['attachments'])
for key in ('savedOverrideState', 'issues', 'briefs', 'brief', 'executions', 'configurationStatus', 'savedOverride'):
    same = a['application'].get(key) == b['application'].get(key)
    print('application', key, 'same' if same else 'DIFF ' + re.sub(r'6170[0-9a-f]{40,}', '<PKG>', json.dumps(a['application'].get(key)))[:400])
for key in ('registry', 'access', 'localStorage'):
    print('desktop', key, 'same' if a['desktop'][key] == b['desktop'][key] else 'DIFF %s => %s' % (b['desktop'][key], a['desktop'][key]))
