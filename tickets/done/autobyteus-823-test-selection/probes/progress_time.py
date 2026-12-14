"""API/E2E stage time per ticket from api-e2e-test-progress.md (autobyteus-823).

Usage: python3 -I progress_time.py <tickets/done dir> <ticket>...
  rows      timestamped rows in the log
  stage_h   working time: the sum of gaps between consecutive rows, counting a gap only when it is at most 80 minutes
            (a longer gap is the stage waiting for another role, a review or the user)
  runs_h    the union of Started -> Completed intervals of the same case ID (time inside test runs and probes)
  whole_h   the part of runs_h whose case or note names a whole suite, the whole phone probe or a full run
  rounds    distinct round markers seen (r1, r2 ... or 'round N'), at least 1
"""
import re, sys, os, datetime
ROW = re.compile(r"^\|\s*(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::\d{2})?[^|]*\|\s*([^|]*)\|\s*([^|]*)\|\s*([^|]*)\|\s*(.*)$")
TIME_ONLY = re.compile(r"^\|\s*(\d{2}:\d{2})(?::\d{2})?\s*\|\s*([^|]*)\|\s*([^|]*)\|\s*([^|]*)\|\s*(.*)$")
WHOLE = re.compile(r"whole|full suite|entire|test:e2e\b|test:nuxt(?![^|]*spec)|test:unit\b|test:integration\b|mobile-shell(?![^|]*--cases)", re.I)
def union(iv):
    out = []
    for s, e in sorted(iv):
        if out and s <= out[-1][1]: out[-1][1] = max(out[-1][1], e)
        else: out.append([s, e])
    return sum(e - s for s, e in out)
root = sys.argv[1]
print("\t".join(["ticket", "rows", "stage_h", "runs_h", "whole_h", "rounds"]))
for t in sys.argv[2:]:
    p = os.path.join(root, t, "api-e2e-test-progress.md")
    if not os.path.exists(p): print(f"{t}\t-"); continue
    rows, day = [], None
    for line in open(p, errors="replace"):
        m = ROW.match(line)
        if m:
            day = m.group(1)
            rows.append((datetime.datetime.strptime(f"{m.group(1)} {m.group(2)}", "%Y-%m-%d %H:%M"), m.group(3).strip(), m.group(4).strip(), m.group(5).strip(), m.group(6)))
            continue
        m = TIME_ONLY.match(line)
        if m and day:
            rows.append((datetime.datetime.strptime(f"{day} {m.group(1)}", "%Y-%m-%d %H:%M"), m.group(2).strip(), m.group(3).strip(), m.group(4).strip(), m.group(5)))
    if len(rows) < 2: print(f"{t}\t{len(rows)}"); continue
    rows.sort(key=lambda r: r[0])
    stage = sum(min(g, 0) if g < 0 else g for g in [(b[0] - a[0]).total_seconds() for a, b in zip(rows, rows[1:])] if g <= 80 * 60)
    runs, whole, open_ = [], [], {}
    for when, case, ev, res, note in rows:
        evl = ev.lower()
        if evl.startswith("start"): open_[case] = (when, note)
        elif (evl.startswith("complet") or evl.startswith("fail") or evl.startswith("pass")) and case in open_:
            s, snote = open_.pop(case)
            iv = [s.timestamp(), when.timestamp()]
            runs.append(iv)
            if WHOLE.search(case + " " + snote): whole.append(iv)
    text = open(p, errors="replace").read()
    rounds = max([1] + [int(x) for x in re.findall(r"\b(?:round|r)\s?(\d)\b", text, re.I)])
    print("\t".join([t, str(len(rows)), f"{stage/3600:.1f}", f"{union(runs)/3600:.1f}", f"{union(whole)/3600:.1f}", str(rounds)]))
