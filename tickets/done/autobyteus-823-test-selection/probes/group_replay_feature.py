"""Would "the test group of the code I changed" contain the tests a ticket had to change?

usage: python3 -I group_replay.py <repo> <pairs-file: ticket archive base per line>
FEATURE GROUPING variant. Groups follow today's folder layout: server src/<area> <-> tests/{unit,integration,e2e}/<area>;
autobyteus-ts src/<area> <-> tests/*/<area>; web <top folder> (with its __tests__) ;
any other package = one group. For each ticket: the existing test files it modified or
deleted (M/D) and whether each lies in a group whose source the ticket changed.
"""
import sys, subprocess, re, collections
repo, pairs = sys.argv[1], sys.argv[2]
TEST = re.compile(r"(\.(test|spec)\.m?[jt]sx?$)")
CODE = re.compile(r"\.(m?[jt]sx?|vue)$")
def group0(p):
    a = p.split("/")
    if a[0] == "autobyteus-server-ts":
        if len(a) > 3 and a[1] == "src": return "server:" + a[2]
        if len(a) > 4 and a[1] == "tests" and a[2] in ("unit", "integration", "e2e"): return "server:" + a[3]
        if len(a) > 3 and a[1] == "tests" and a[2] in ("unit", "integration", "e2e"): return "server:" + re.sub(r"\..*$", "", a[3])
        return "server:other"
    if a[0] == "autobyteus-ts":
        if len(a) > 3 and a[1] == "src": return "ts:" + a[2]
        if len(a) > 4 and a[1] == "tests": return "ts:" + a[3]
        return "ts:other"
    if a[0] == "autobyteus-web":
        if a[1] == "tests" and len(a) > 3: return "web:tests/" + a[2]
        return "web:" + a[1] if len(a) > 2 else "web:root"
    return a[0]
FEATURE_ALIASES = {"app": "application", "applications": "application", "autobyteus-application": "application"}
def group(p):
    """Feature grouping: today's group, then the first word of its area name
    (application-engine, application-backend -> application; agent-team-execution -> agent);
    migrations folders count as one 'migrations' feature; packages by their first two words."""
    g = group0(p); a = p.split("/")
    if "migrations" in p: return "migrations"
    if a[0].startswith("autobyteus-application"): return "application"
    if a[0] == "applications": return "application"
    if ":" in g:
        side, area = g.split(":", 1)
        w = re.split(r"[-/_]", area)[0]
        w = FEATURE_ALIASES.get(w, w)
        return w
    return g
def git(*args): return subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True).stdout
tot = hit = 0; rows = []
for line in open(pairs):
    t, tip, base = line.split()
    src_groups, tests = set(), []
    for l in git("diff", "--name-status", "--no-renames", base, tip).splitlines():
        st, p = l.split("\t", 1)
        if p.startswith(("tickets/", "docs/")): continue
        istest = bool(TEST.search(p)) or "/__tests__/" in p or "/tests/" in p
        if istest:
            if st in ("M", "D") and TEST.search(p): tests.append(p)
        elif CODE.search(p): src_groups.add(group(p))
    inside = [p for p in tests if group(p) in src_groups]
    out = [p for p in tests if group(p) not in src_groups]
    tot += len(tests); hit += len(inside)
    rows.append((t, len(tests), len(inside), len(src_groups), out))
for t, n, k, g, out in rows:
    print(f"{t}\tchanged-or-removed tests {n}\tin a changed group {k}\tsource groups changed {g}")
    for p in out: print(f"    outside: {p}")
    pass
print(f"TOTAL {hit} of {tot} = {hit/tot:.1%} lie in the group of code the ticket changed")

# Cost: share of all test files (at the ticket's tip) that lie in the selected feature groups.
import statistics as st
shares = []
for line in open(pairs):
    t, tip, base = line.split()
    files = [p for p in git("ls-tree", "-r", "--name-only", tip).splitlines() if TEST.search(p) and not p.startswith("tickets/")]
    sg = set()
    for l in git("diff", "--name-status", "--no-renames", base, tip).splitlines():
        st_, p = l.split("\t", 1)
        if p.startswith(("tickets/", "docs/")) or TEST.search(p) or "/__tests__/" in p or "/tests/" in p: continue
        if CODE.search(p): sg.add(group(p))
    if not sg: continue
    sel = sum(1 for p in files if group(p) in sg)
    shares.append(sel / len(files)); print(f"COST {t}\t{sel} of {len(files)} test files ({sel/len(files):.0%})")
print(f"COST median {st.median(shares):.0%}, mean {st.mean(shares):.0%} of all test files")
