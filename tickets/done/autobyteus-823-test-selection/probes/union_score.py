"""Score the union of several replay runs' picks (two engineers planning independently).
usage: python3 -I union_score.py <repo> <cases.tsv> <run dir> <run dir> ..."""
import sys, os, re, json, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "catalog"))
from test_catalog import assign
repo, cases, dirs = sys.argv[1], sys.argv[2], sys.argv[3:]
TEST = re.compile(r"\.(test|spec)\.m?[jt]sx?$|/tests/e2e/[^/]*\.mjs$")
git = lambda *a: subprocess.run(["git", "-C", repo, *a], capture_output=True, text=True).stdout
E = H = 0; costs = []
for l in open(cases):
    if l.startswith("#") or not l.strip(): continue
    name, _, _, base, tip, expected = l.rstrip("\n").split("\t")
    picks = []
    for d in dirs:
        f = os.path.join(d, name + ".json")
        if os.path.exists(f):
            r = json.load(open(f))
            if len(r["picked"]) > 1: picks.append(set(r["picked"]))  # skip unparsable runs
    if not picks: continue
    u = set().union(*picks)
    if expected == "diff":
        exp = [p for s, p in (x.split("\t") for x in git("diff", "--name-status", "--no-renames", base, tip).splitlines())
               if s in ("M", "D") and TEST.search(p) and not p.startswith("tickets/")]
    else:
        exp = expected.split()
    tests = [p for p in git("ls-tree", "-r", "--name-only", base).splitlines() if TEST.search(p) and not p.startswith("tickets/")]
    h = sum(1 for p in exp if assign(p) in u); E += len(exp); H += h
    c = sum(1 for p in tests if assign(p) in u) / len(tests); costs.append(c)
    print(f"{name}\t{h}/{len(exp)}\tcost {c:.0%}\truns {len(picks)}")
costs.sort()
print(f"UNION changed/removed {H}/{E} = {H/E:.1%}; cost median {costs[len(costs)//2]:.0%}, mean {sum(costs)/len(costs):.0%}")
