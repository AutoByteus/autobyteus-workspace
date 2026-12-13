"""Sum whole-suite run time per ticket from suite-durations-all.tsv.

Usage: python3 -I suite_totals.py <tsv> <ticket>...
Classifies a run by its size: server unit (>=1100 files), web nuxt (860-900 files, >6500 tests),
server e2e (340-360 files, 1550-1750 tests), server integration (115-125 files, 640-700 tests),
autobyteus-ts (path names autobyteus-ts). Everything else is 'focused (>=100 files)'.
"""
import sys, collections
rows = [l.rstrip("\n").split("\t") for l in open(sys.argv[1])]
def kind(path, files, tests):
    if "autobyteus-ts" in path or "ts-suite" in path or "ts-whole" in path: return "ts"
    if files >= 1100: return "unit"
    if 860 <= files <= 900 and tests > 6500: return "nuxt"
    if 340 <= files <= 360 and 1550 < tests < 1750: return "e2e"
    if 115 <= files <= 125 and 640 < tests < 700: return "integ"
    return "focused"
order = ["unit", "integ", "e2e", "nuxt", "ts", "focused"]
print("ticket\t" + "\t".join(f"{k}(n/min)" for k in order) + "\twhole-suite min\tred whole runs")
for t in sys.argv[2:]:
    agg = collections.defaultdict(lambda: [0, 0.0]); red = 0; tot = 0
    for r in rows:
        if r[0] != t: continue
        files, tests, failed, secs = int(r[2]), int(r[3]) if r[3].isdigit() else 0, int(r[4]), float(r[5])
        k = kind(r[1], files, tests); agg[k][0] += 1; agg[k][1] += secs / 60
        if k != "focused":
            tot += secs / 60; red += failed > 0
    print(t + "\t" + "\t".join(f"{agg[k][0]}/{agg[k][1]:.0f}" for k in order) + f"\t{tot:.0f}\t{red}")
