# Is everything the old version showed still there? Usage: python3 -I compare.py before.json after.json
import json, sys
b, a = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
def walk(o, n, path, out):
    if isinstance(o, dict):
        if not isinstance(n, dict): out.append((path, o, n)); return
        for k, v in o.items(): walk(v, n.get(k, '<absent>'), f'{path}.{k}', out)
    elif isinstance(o, list):
        if not isinstance(n, list) or len(o) > len(n): out.append((path + ' (length)', len(o), len(n) if isinstance(n, list) else n)); return
        key = lambda x: next((x[k] for k in ('migrationId','agentRunId','teamRunId','runId','agentDefinitionId','teamDefinitionId','id','key','taskId','projectId','workspaceRootPath','workspaceId','packageId') if isinstance(x, dict) and x.get(k)), None)
        if o and all(key(x) for x in o):
            idx = {key(x): x for x in n if isinstance(x, dict)}
            for x in o: walk(x, idx.get(key(x), '<absent>'), f'{path}[{str(key(x))[-28:]}]', out)
        else:
            for i, x in enumerate(o): walk(x, n[i], f'{path}[{i}]', out)
    elif o != n: out.append((path, o, n))
for name in b:
    diffs = []
    walk(b[name], a.get(name, '<absent>'), name, diffs)
    print(f'{name}: {"same" if not diffs else str(len(diffs)) + " differences"}')
    for d in diffs[:14]:
        print('    ', d[0], '|', json.dumps(d[1])[:110], '=>', json.dumps(d[2])[:110])
