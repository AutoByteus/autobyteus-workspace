"""Find whole-suite vitest runs recorded in ticket evidence and their durations.

Usage: python3 -I suite_durations.py <tickets/done dir> [min_files]
Prints one TSV row per run with >= min_files test files: ticket, file, files, tests, failed, duration_s.
"""
import os, re, sys
ANSI = re.compile(r"\x1b\[[0-9;]*m")
TF = re.compile(r"Test Files\s+(?:(\d+) failed\s*\|?\s*)?(?:(\d+) passed)?.*?\((\d+)\)")
TS = re.compile(r"Tests\s+(?:(\d+) failed\s*\|?\s*)?.*?\((\d+)\)")
DUR = re.compile(r"Duration\s+([0-9.]+)(ms|s|m)")
root = sys.argv[1]; minf = int(sys.argv[2]) if len(sys.argv) > 2 else 100
seen = set()
for dp, dn, fn in os.walk(root):
    for f in fn:
        if not f.endswith((".log", ".txt", ".out")):
            continue
        p = os.path.join(dp, f)
        try:
            if os.path.getsize(p) > 200_000_000: continue
            text = ANSI.sub("", open(p, errors="replace").read())
        except Exception:
            continue
        for m in TF.finditer(text):
            files = int(m.group(3))
            if files < minf: continue
            tail = text[m.end(): m.end() + 600]
            d = DUR.search(tail); t = TS.search(tail)
            if not d: continue
            v = float(d.group(1)); u = d.group(2)
            secs = v / 1000 if u == "ms" else v * 60 if u == "m" else v
            rel = os.path.relpath(p, root)
            key = (rel.split(os.sep)[0], files, round(secs))
            if key in seen: continue
            seen.add(key)
            print("\t".join([rel.split(os.sep)[0], rel, str(files), t.group(2) if t else "?", m.group(1) or "0", f"{secs:.0f}"]))
