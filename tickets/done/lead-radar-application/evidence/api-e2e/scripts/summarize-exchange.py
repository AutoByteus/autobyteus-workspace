#!/usr/bin/env python3
"""Summarize an lm-proxy.mjs record (jsonl): per request the time, the tool names, the last user or tool message and what the model answered. Long texts cut to 160 characters."""
import json, sys
path = sys.argv[1]
cut = lambda s, n=160: (s or "").replace("\n", " ")[:n]
reqs, replies = [], []
for line in open(path):
    d = json.loads(line)
    if "reply" in d:
        replies.append(d)
    elif "messages" in d:
        reqs.append(d)
print(f"requests: {len(reqs)}, replies recorded: {len(replies)}\n")
for i, r in enumerate(reqs):
    msgs = r["messages"]
    last = msgs[-1] if msgs else {}
    lastu = next((m for m in reversed(msgs) if m["role"] == "user"), {})
    lastt = last if last.get("role") == "tool" else None
    print(f"[{i}] {r['at'][11:19]} tools={','.join(r.get('tools') or [])} messages={len(msgs)}")
    if lastt:
        print(f"  last tool: {cut(lastt['content'])}")
    else:
        print(f"  last {last.get('role')}: {cut(last.get('content'))}")
    rep = replies[i] if i < len(replies) else None
    if rep is not None:
        txt = rep["reply"]
        print(f"  model answered: {cut(txt, 260) if txt else '(nothing)'}")
    print()
