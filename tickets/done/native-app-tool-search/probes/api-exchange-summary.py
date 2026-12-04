"""Readable view of a logging-proxy exchange (probes/lm-proxy-full.mjs jsonl): one block per model request and reply.
Usage: python3 -I probes/api-exchange-summary.py <proxy.jsonl>   (prints to stdout; nothing is truncated)
A request block shows the tools of the request and ONLY the messages new since the previous request (the tool results the model just
received); a reply block shows the model's text and each tool call with its full arguments."""
import json, sys
rows = [r for r in (json.loads(l) for l in open(sys.argv[1], encoding='utf-8')) if '_header' not in r]  # a first line {"_header": ...} is the evidence header
seen = 0
req = 0
for r in rows:
    if 'tools' in r:
        req += 1
        msgs = r['messages']
        print(f"=== REQUEST {req} at {r['at']}  messages={len(msgs)}  tools={r['tools']}")
        for m in msgs[seen:]:
            if m['role'] == 'system':
                print(f"  [system] {len(m['content'] or '')} characters (first request only)")
                continue
            body = m['content'] or ''
            calls = ' '.join(m.get('tool_calls') or [])
            print(f"  [{m['role']}] {body}{calls}")
        seen = len(msgs)
    else:
        a = r.get('assembled') or {}
        print(f"--- REPLY at {r['at']}  finish={a.get('finish')}")
        if a.get('reasoning'):
            print(f"  [reasoning {len(a['reasoning'])} characters]")
        if a.get('content'):
            print(f"  [text] {a['content']}")
        for c in a.get('toolCalls', []):
            print(f"  [tool call] {c['name']} {c['arguments']}")
        seen += 1  # the assistant message the next request replays
