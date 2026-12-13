import json, sys, os, glob, statistics as st
# usage: coverage_functions.py <covroot> <runs.tsv>
# Function-level view: for every function executed by >=1 sampled test,
# how many of the sampled tests execute it.
cov, runs = sys.argv[1], sys.argv[2]
ok = [l.split("\t")[0] for l in open(runs).read().splitlines()[1:] if l.split("\t")[2] == "0"]
hits = {}
for i in ok:
    d = json.load(open(os.path.join(cov, i, "coverage-final.json")))
    for path, c in d.items():
        for fid, cnt in c.get("f", {}).items():
            k = (path, fid)
            hits.setdefault(k, 0)
            if cnt > 0: hits[k] += 1
n = len(ok); tot = len(hits); ex = [v for v in hits.values() if v > 0]
print(f"tests={n} functions in loaded files={tot} executed by >=1 test={len(ex)} never executed={tot-len(ex)}")
b = {"1": 0, "2-3": 0, "4-6": 0, "7-8": 0, "all": 0}
for v in ex:
    b["1" if v == 1 else "2-3" if v <= 3 else "4-6" if v <= 6 else "all" if v == n else "7-8"] += 1
print("executed functions by number of sampled tests executing them:", b)
print(f"mean share of tests selected per changed function (over all functions in loaded files): {st.mean(v/n for v in hits.values()):.0%}")
