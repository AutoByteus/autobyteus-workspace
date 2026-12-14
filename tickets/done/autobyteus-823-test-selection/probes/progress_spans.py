"""Stage spans from API/E2E progress logs (api-e2e-test-progress.md).

Usage: python3 -I progress_spans.py <tickets/done dir> <ticket>...
For each ticket: first and last timestamp in the log, and each Started->Completed pair (same case id)
whose note or case mentions a whole suite / whole probe, with its minutes.
"""
import re, sys, os, datetime
ROW = re.compile(r"^\|\s*(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2})(?::\d{2})?[^|]*\|\s*([^|]*)\|\s*([^|]*)\|\s*([^|]*)\|\s*(.*)$")
WHOLE = re.compile(r"whole|test:e2e\b|pnpm test:e2e|mobile-shell|test:nuxt|test:unit|test:integration", re.I)
def ts(s): return datetime.datetime.strptime(s.replace("T", " "), "%Y-%m-%d %H:%M")
root = sys.argv[1]
for t in sys.argv[2:]:
    p = os.path.join(root, t, "api-e2e-test-progress.md")
    if not os.path.exists(p): print(f"== {t}: no progress log"); continue
    rows = []
    for line in open(p, errors="replace"):
        m = ROW.match(line)
        if m: rows.append((ts(m.group(1)), m.group(2).strip(), m.group(3).strip(), m.group(4).strip(), m.group(5)))
    if not rows: print(f"== {t}: no rows"); continue
    first, last = min(r[0] for r in rows), max(r[0] for r in rows)
    print(f"== {t}: {first:%m-%d %H:%M} .. {last:%m-%d %H:%M} ({(last-first).total_seconds()/3600:.1f} h span, {len(rows)} rows)")
    open_ = {}
    for r in rows:
        when, case, ev, res, note = r
        if ev.lower().startswith("start"): open_[case] = (when, note)
        elif ev.lower().startswith("complet") and case in open_:
            s, snote = open_.pop(case)
            if WHOLE.search(snote + " " + case + " " + note[:200]):
                print(f"   {case[:28]:28} {(when-s).total_seconds()/60:5.0f} min  {res[:30]:30} {snote[:90]}")
