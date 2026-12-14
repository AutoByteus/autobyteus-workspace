"""The move list: every test file that sits in a folder whose tests are not all one group.

usage: python3 -I move_list.py <assignment.tsv> <out.tsv>
Rule (SR-006, after ARCH-REV-001 AR-001): a folder whose tests (its own and its sub-folders') are
not all one group keeps no test file of its own. Each of its own test files moves one level down,
into `<folder>/<group>/`. A folder whose whole subtree is one group stays as it is and gets one
catalog line; lines never nest, so a test added outside every line's folder is refused by the check.
A move whose target name is taken is reported, not renamed silently.
"""
import sys, collections
rows = [l.rstrip("\n").split("\t") for l in open(sys.argv[1])]
folder = lambda p: p.rsplit("/", 1)[0]
sub = collections.defaultdict(set)
for p, g in rows:
    parts = folder(p).split("/")
    for i in range(1, len(parts) + 1):
        sub["/".join(parts[:i])].add(g)
taken = {p for p, _ in rows}
moves, clashes = [], []
for p, g in sorted(rows):
    d = folder(p)
    if len(sub[d]) == 1:
        continue
    to = f"{d}/{g}/{p.rsplit('/', 1)[1]}"
    target_dir = f"{d}/{g}"
    if to in taken:
        clashes.append(to)
    if target_dir in sub and sub[target_dir] != {g}:
        clashes.append(f"{target_dir}/ already holds {sorted(sub[target_dir])}")
    taken.add(to)
    moves.append((p, to, g))
with open(sys.argv[2], "w") as f:
    f.write("from\tto\tgroup\n")
    for r in moves:
        f.write("\t".join(r) + "\n")
folders_out = len({folder(p) for p, _, _ in moves})
print(f"{len(moves)} moves out of {len(rows)} test files, from {folders_out} folders")
for c in sorted(set(clashes)):
    print("CLASH", c)
