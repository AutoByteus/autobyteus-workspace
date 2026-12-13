"""Validate the catalog's folder-line contract against the real tree, after the move list.

usage: python3 -I catalog_folder_lines.py <repo> <assignment.tsv> <move-list.tsv>
Applies the moves (from, to, group) to the assignment, then computes the folder lines: the highest
folders whose whole subtree is one group. Lines never nest (SR-006). Checks that every test file is
under exactly one line, that no folder outside the lines holds a test file of its own, and reports
what a move would break inside moved files (every move goes exactly one level down).
Writes catalog/folder-lines.tsv with trailing "/" on each folder.
"""
import sys, os, re, collections
repo, assign_path, moves_path = sys.argv[1:4]
group = dict(l.rstrip("\n").split("\t") for l in open(assign_path))
moves = [l.rstrip("\n").split("\t") for l in open(moves_path)][1:]
after = dict(group)
for frm, to, g in moves:
    del after[frm]
    if to in after:
        print("COLLISION", to)
    after[to] = g
folder = lambda p: p.rsplit("/", 1)[0]
sub, children, own = collections.defaultdict(set), collections.defaultdict(set), collections.defaultdict(set)
for p, g in after.items():
    own[folder(p)].add(g)
    parts = folder(p).split("/")
    for i in range(1, len(parts) + 1):
        sub["/".join(parts[:i])].add(g)
        if i < len(parts):
            children["/".join(parts[:i])].add("/".join(parts[: i + 1]))
lines, stranded = [], []
def walk(d):
    if len(sub[d]) == 1:
        lines.append((d, next(iter(sub[d]))))
        return
    if d in own:
        stranded.append(d)
    for c in sorted(children[d]):
        walk(c)
for r in sorted({d.split("/")[0] for d in own}):
    walk(r)
line_of = dict(lines)
def resolve(p):
    d, hits = folder(p), []
    while True:
        if d in line_of:
            hits.append(line_of[d])
        if "/" not in d:
            return hits
        d = folder(d)
bad = [p for p, g in after.items() if resolve(p) != [g]]
per = collections.Counter(g for _, g in lines)
empty_containers = sum(1 for d, gs in sub.items() if len(gs) > 1 and d not in own)
print(f"test files {len(after)}; moves {len(moves)}; folder lines {len(lines)} (nested 0 by construction); "
      f"files not resolved to exactly their group {len(bad)}; folders outside lines holding own tests {len(stranded)}; "
      f"line-free containers {empty_containers}; lines per group max {max(per.values())}, median {sorted(per.values())[len(per)//2]}")
for p in bad[:10]:
    print("  BAD", p, after[p], resolve(p))
for d in stranded[:10]:
    print("  STRANDED", d)
# what moving one level down breaks inside moved files
rel = mock = pathlit = 0
for frm, to, g in moves:
    src = open(os.path.join(repo, frm), encoding="utf-8").read()
    if re.search(r"""(from|import\()\s*['"]\.\.?/""", src): rel += 1
    if re.search(r"""vi\.(mock|doMock|importActual|importMock)\(\s*['"]\.\.?/""", src): mock += 1
    if re.search(r"__dirname|import\.meta\.url|import\.meta\.dirname", src): pathlit += 1
print(f"moved files: relative imports {rel}; relative vi.mock {mock}; __dirname/import.meta.url {pathlit}")
out = os.path.join(os.path.dirname(assign_path), "folder-lines.tsv")
with open(out, "w") as f:
    f.write("folder\tgroup\n")
    for d, g in lines:
        f.write(f"{d}/\t{g}\n")
print("wrote", out)
