import json, os, glob
from collections import Counter
base = os.path.expanduser('~/.autobyteus/server-data/memory/agents')
c = Counter(); examples = {}
for d in glob.glob(base + '/*'):
    mp = d + '/run_metadata.json'; tp = d + '/raw_traces_active.jsonl'
    if not os.path.exists(mp) or not os.path.exists(tp): continue
    try: m = json.load(open(mp))
    except Exception: continue
    types = Counter(); senders = Counter()
    for l in open(tp, errors='replace'):
        try: r = json.loads(l)
        except Exception: continue
        types[r.get('trace_type')] += 1
        if r.get('trace_type') == 'system_task_notification': senders[r.get('sender_id')] += 1
    archived = os.path.exists(d + '/raw_traces_archive') or bool(glob.glob(d + '/*archive*'))
    conv = types['user'] + types['assistant'] > 0
    work = types['tool_call'] + types['tool_result'] + types['reasoning'] > 0
    task = senders['system.task_delegation'] > 0
    key = (('delegated' if m.get('delegatedFrom') else 'own'), m.get('runtimeKind'), 'conv' if conv else ('work-no-conv' if work else ('task-only' if task else 'empty')), 'binding' if m.get('platformAgentRunId') else 'no-binding', 'pending' if m.get('pendingRuntimeSwitch') else '', 'archive' if archived else '')
    c[key] += 1; examples.setdefault(key, os.path.basename(d))
for k, v in sorted(c.items(), key=lambda kv: str(kv[0])):
    if k[2] != 'conv': print(v, k, examples[k])
print('total', sum(c.values()))
