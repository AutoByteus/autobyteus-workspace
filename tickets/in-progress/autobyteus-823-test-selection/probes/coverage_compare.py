import json, sys, os, glob, statistics as st
# usage: coverage_compare.py <covroot> <runs.tsv> <repo-root>
# For each test run i (covroot/i/coverage-final.json): L_i = source files loaded
# (any statement counted), X_i = files with >=1 function executed.
# Reports, per changed source file, how many sampled tests would be selected
# by "loads it" (import-level) versus "executes a function in it" (coverage-level).
cov, runs, root = sys.argv[1], sys.argv[2], os.path.realpath(sys.argv[3]) + "/"
names = {}
for line in open(runs).read().splitlines()[1:]:
    i, f, rc = line.split("\t")[:3]
    if rc == "0": names[i] = f
L, X = {}, {}
for i in names:
    p = os.path.join(cov, i, "coverage-final.json")
    if not os.path.exists(p): continue
    d = json.load(open(p)); L[i] = set(); X[i] = set()
    for path, c in d.items():
        rel = os.path.realpath(path).replace(root, "")
        if any(v > 0 for v in c.get("s", {}).values()): L[i].add(rel)
        if any(v > 0 for v in c.get("f", {}).values()): X[i].add(rel)
n = len(L); allfiles = set().union(*L.values())
print(f"tests={n} source files seen={len(allfiles)}")
for i in sorted(L, key=int):
    print(f"  {names[i]}: loaded={len(L[i])} executed-fn={len(X[i])}")
core = set.intersection(*X.values())
print(f"files with a function executed by ALL {n} tests (startup core): {len(core)}")
print(f"files loaded by ALL {n} tests: {len(set.intersection(*L.values()))}")
lo = [sum(f in L[i] for i in L) / n for f in allfiles]
ex = [sum(f in X[i] for i in X) / n for f in allfiles]
print(f"mean share of tests selected per changed file: by load {st.mean(lo):.0%}, by executed function {st.mean(ex):.0%}")
print(f"median: by load {st.median(lo):.0%}, by executed function {st.median(ex):.0%}")
nc = [f for f in allfiles if f not in core]
ex2 = [sum(f in X[i] for i in X) / n for f in nc]
print(f"excluding startup core ({len(nc)} files): mean by executed function {st.mean(ex2):.0%}, median {st.median(ex2):.0%}")
buckets = {"0":0, "1":0, "2-3":0, "4-6":0, "7-10":0, "all":0}
for f in allfiles:
    k = sum(f in X[i] for i in X)
    b = "0" if k == 0 else "1" if k == 1 else "2-3" if k <= 3 else "4-6" if k <= 6 else "all" if k == n else "7-10"
    buckets[b] += 1
print("files by number of sampled tests executing a function in them:", buckets)
