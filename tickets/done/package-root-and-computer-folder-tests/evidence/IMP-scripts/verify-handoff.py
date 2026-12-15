#!/usr/bin/env python3
"""Checks the handoff's Checks Run table: 9 cells per row, every cited evidence file exists, and every backticked Look For string
occurs in at least one of the row's cited files. Usage: verify-handoff.py HANDOFF.md [--selftest]"""
import re, sys, os
path = sys.argv[1]
base = os.path.dirname(path)
text = open(path).read()
rows = [l for l in text.splitlines() if re.match(r"^\| IMP-", l)]
def cells(line):
    parts = re.split(r"(?<!\\)\|", line.strip())
    return [c.strip().replace("\\|", "|") for c in parts[1:-1]]
bad = 0
for l in rows:
    c = cells(l)
    if len(c) != 9: print("!! cells", len(c), c[0]); bad += 1; continue
    files = re.findall(r"`([^`]+\.log)`", c[7])
    contents = []
    for f in files:
        p = os.path.join(base, f)
        if not os.path.exists(p): print("!! missing file", c[0], f); bad += 1; continue
        contents.append(re.sub(r"\x1b\[[0-9;]*m", "", open(p, errors="replace").read()))
    # Look For: split at '; ' between backticked strings; strings may themselves contain backticks (written as `…`) so use the literal "`; `" separators
    lf = c[8]
    assert lf.startswith("`") and lf.endswith("`"), (c[0], lf[:40])
    needles = lf[1:-1].split("`; `")
    for n in needles:
        if not any(n in t for t in contents): print("!! not found", c[0], repr(n[:110])); bad += 1
print(f"{len(rows)} rows checked; {bad} problem(s)")
sys.exit(1 if bad else 0)
