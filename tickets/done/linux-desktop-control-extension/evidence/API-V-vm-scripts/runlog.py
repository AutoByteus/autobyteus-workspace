"""Runs on the test machine (stdin to python3): prints every Operator run's messages and desktop tool calls,
oldest run first, with the VM's clock. Desktop tool results are kept, so an error text is visible."""
import datetime
import glob
import json
import os
import sys

after = float(sys.argv[1]) if len(sys.argv) > 1 else 0.0
rows = []
for path in glob.glob(os.path.expanduser('~/.autobyteus/server-data/memory/agents/*/raw_traces*.jsonl')):
    for line in open(path, encoding='utf-8'):
        record = json.loads(line)
        if record.get('trace_type') == 'system_instruction' or record.get('ts', 0) <= after:
            continue
        rows.append((record.get('ts', 0), path.split('/')[-2][-8:], record))
for ts, run, record in sorted(rows, key=lambda row: row[0]):
    kind = record.get('trace_type')
    name = record.get('tool_name') or ''
    detail = record.get('tool_args') if kind == 'tool_call' else (record.get('tool_error') or record.get('content') or record.get('tool_result'))
    if not isinstance(detail, str):
        detail = json.dumps(detail, ensure_ascii=False)
    if kind == 'tool_result' and name in ('run_bash', 'load_skill', 'read_file', 'get_handoff_rules'):
        detail = ''
    print(f"[{datetime.datetime.fromtimestamp(ts, datetime.timezone.utc):%H:%M:%S}] run {run} {kind} {name}: {(detail or '')[:230].replace(chr(10), ' ')}")
