"""List Monitor tool calls and their results in raw traces (autobyteus-622), metadata and error text only."""
import json, os, sys, glob, datetime
ROOT = sys.argv[1]
calls = {}
for f in glob.glob(os.path.join(ROOT, '**', 'raw_traces*.jsonl'), recursive=True):
    run = os.path.basename(os.path.dirname(f))
    for line in open(f, encoding='utf-8', errors='replace'):
        if '"Monitor"' not in line: continue
        try: r = json.loads(line)
        except Exception: continue
        if r.get('tool_name') != 'Monitor': continue
        c = calls.setdefault(r.get('tool_call_id'), {'run': run})
        if r.get('trace_type') == 'tool_call':
            c['ts'] = datetime.datetime.utcfromtimestamp(r.get('ts', 0)).strftime('%Y-%m-%d %H:%M')
            args = r.get('tool_args') or r.get('arguments') or r.get('tool_input')
            c['args'] = args
        else:
            c['error'] = r.get('tool_error'); c['result'] = (str(r.get('tool_result'))[:200] if r.get('tool_result') else None)
for k, c in sorted(calls.items(), key=lambda kv: kv[1].get('ts', '')):
    print(c.get('ts'), c['run'][:50])
    print('   args:', json.dumps(c.get('args'))[:300])
    print('   error:', (c.get('error') or '')[:400].replace('\n', ' '), '| result:', c.get('result'))
print('calls:', len(calls), 'failed:', sum(1 for c in calls.values() if c.get('error')))
