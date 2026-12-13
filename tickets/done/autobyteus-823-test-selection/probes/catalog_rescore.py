"""Rescore an earlier replay's picks against the current catalog assignment (no model calls).
usage: python3 -I catalog_rescore.py <replay outdir>"""
import sys, os, json, glob
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "catalog"))
from test_catalog import assign
E = H = 0
for f in sorted(glob.glob(os.path.join(sys.argv[1], "*.json"))):
    r = json.load(open(f)); picked = set(r["picked"])
    missed_now = [(p, assign(p)) for p, _ in r["missed"] if assign(p) not in picked]
    E += r["expected"]; H += r["expected"] - len(missed_now)
    # tests that were hits before could now be misses if reassigned: not tracked here (hits are not stored)
print(f"rescored (old misses only): {H}/{E} = {H/E:.1%}")
