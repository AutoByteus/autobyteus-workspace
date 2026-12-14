import sys, re, glob, os
# usage: journal_digest.py <work_journal dir> [maxchars]
# Prints Agent:/User:/Message lines (trimmed) and test-run commands, in file order.
d = sys.argv[1]; mx = int(sys.argv[2]) if len(sys.argv) > 2 else 400
files = sorted(f for f in glob.glob(os.path.join(d, "work_journal_0*.md"))) + [os.path.join(d, "work_journal_active.md")]
entry = re.compile(r"^\[(\d\d:\d\d:\d\d)\] ([A-Za-z ]+?):\s?(.*)")
testcmd = re.compile(r"vitest|test:e2e|test:unit|test:nuxt|test:integration|pnpm (-C \S+ )?test|mobile-shell|playwright|build:electron|electron", re.I)
for f in files:
    if not os.path.exists(f): continue
    head = open(f, encoding="utf-8", errors="replace").readline()
    print(f"=== {os.path.basename(f)}")
    day = ""
    for line in open(f, encoding="utf-8", errors="replace"):
        m = entry.match(line)
        if not m: 
            if line.startswith("Runtime ") or line.startswith("## "): print(line.strip()[:200])
            continue
        t, kind, text = m.groups()
        text = re.sub(r"\s*\[↗\]\([^)]*\)\s*$", "", text)
        if kind in ("Agent", "User") or kind.startswith("Message"):
            print(f"[{t}] {kind}: {text[:mx]}")
        elif kind == "Command" and testcmd.search(text):
            print(f"[{t}] CMD: {text[:220]}")
