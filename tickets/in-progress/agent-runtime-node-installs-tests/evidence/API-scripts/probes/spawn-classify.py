import json, sys, collections, os
tmp = sys.argv[2].rstrip("/")
rows = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
inside = [r for r in rows if r["file"].startswith(tmp + "/")]
outside = [r for r in rows if not r["file"].startswith(tmp + "/")]
print(f"    child processes started by the test worker: {len(rows)}; programs inside the test's temp root: {len(inside)}; outside it: {len(outside)}")
c = collections.Counter((r["file"], " ".join(r["args"])) for r in outside)
for (f, a), n in sorted(c.items()): print(f"      outside: {n} x {f} {a}")
real = [r for r in outside if os.path.basename(r["file"]) in ("codex", "claude", "grok", "dsh", "agy")]
print(f"    of the outside ones, a real agent runtime of the machine (codex/claude/grok/dsh/agy): {len(real)}")
