"""Assign every test file to a group and write the catalog.

usage: python3 -I build_catalog.py <repo> <outdir>
Writes <outdir>/assignment.tsv (path, group) and <outdir>/test-catalog.md.
"""
import sys, os, subprocess, collections, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from test_catalog import GROUPS, assign, code_areas, CROSS_CUTTING
repo, out = sys.argv[1], sys.argv[2]
TEST = re.compile(r"\.(test|spec)\.m?[jt]sx?$|^autobyteus-web/tests/e2e/(?!(.*/)?(fixtures|helpers)/).*\.mjs$|(^|/)test_[^/]*\.py$|_test\.go$")
# Library modules the move tool moves into tests/e2e/helpers/ (SR-007, AR-010): not tests, by the definition after the move.
HELPERS = {l.split("\t")[0] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "helper-moves.tsv")).read().splitlines()[1:] if l}
files = [p for p in subprocess.run(["git", "-C", repo, "ls-files"], capture_output=True, text=True).stdout.splitlines()
         if TEST.search(p) and not p.startswith("tickets/") and "/tickets/" not in p and p not in HELPERS]
by = collections.defaultdict(list)
with open(os.path.join(out, "assignment.tsv"), "w") as f:
    for p in sorted(files):
        g = assign(p); by[g].append(p); f.write(f"{p}\t{g}\n")
def folders(ps):
    c = collections.Counter(re.sub(r"/[^/]+$", "", p) for p in ps)
    return ", ".join(f"`{d}` ({n})" for d, n in c.most_common(4)) + (" …" if len(c) > 4 else "")
with open(os.path.join(out, "test-catalog.md"), "w") as f:
    f.write("# Test Catalog (draft)\n\nEach group is one product feature. Pick every group the ticket's change can affect. "
            "`others` runs on every ticket.\n\n" + CROSS_CUTTING + "\n## Groups\n\n")
    for g, (title, proves, when) in GROUPS.items():
        f.write(f"## `{g}`: {title}\n\n- Proves: {proves}\n- Needed when: {when}\n- Code: {'; '.join(code_areas(g)) or 'see test folders'}\n- Tests: {len(by[g])} files, in {folders(by[g])}\n\n")
print(f"{len(files)} test files; {len(GROUPS)} groups; unassigned {len(by['UNASSIGNED'])}")
for g in GROUPS: print(f"  {g:22s} {len(by[g]):5d}")
for p in by["UNASSIGNED"]: print("UNASSIGNED", p)
