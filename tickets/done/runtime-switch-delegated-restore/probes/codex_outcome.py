import json, os, glob
base = os.path.expanduser('~/.autobyteus/server-data/memory/agents')
for d in glob.glob(base + '/*'):
    try: m = json.load(open(d + '/run_metadata.json'))
    except Exception: continue
    if not m.get('delegatedFrom'): continue
    tp = d + '/raw_traces_active.jsonl'
    types = set()
    for l in open(tp, errors='replace'):
        try: types.add(json.loads(l).get('trace_type'))
        except Exception: pass
    if types & {'user', 'assistant'}: continue
    pid = m.get('platformAgentRunId') or (m.get('pendingRuntimeSwitch') or {}).get('from', {}).get('platformAgentRunId')
    files = glob.glob(os.path.expanduser('~/.codex/sessions/**/*%s*.jsonl' % pid), recursive=True) if pid else []
    outcome = '?'
    for f in files:
        txt = open(f, errors='replace').read()
        outcome = 'usage_limit' if 'usage_limit_exceeded' in txt else ('task_complete' if 'task_complete' in txt else 'no-complete')
    print(os.path.basename(d), m.get('runtimeKind'), m.get('startedAt'), sorted(t for t in types if t), outcome, len(files))
