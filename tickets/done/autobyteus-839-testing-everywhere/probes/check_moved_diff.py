"""Prove that each moved test file changed only in paths (AC-005: "the only file changes are moves and moved paths").

usage: python3 -I check_moved_diff.py <repo> <moves.tsv> <base commit> <head commit>

For every move, compares the file at the base (old path) with the file at the head (new path), line by line. A changed
line passes when it equals the old line after both are normalized: a quoted relative literal that names a moved file
(with or without its extension) resolved from its own file's folder to that file's old repository path, every move's
new path replaced by its old path, then every run of `./` and `../` and every bare `".."` path segment removed. Prints
each changed line with its verdict, then the totals. Exit 1 when a file was not found, the line counts differ, or a line changed in more than paths.
"""
import os
import re
import subprocess
import sys

repo, moves_path, base, head = sys.argv[1:5]
moves = []
for row in open(moves_path, encoding="utf-8"):
    row = row.rstrip("\n")
    if row and not row.startswith("#"):
        moves.append(tuple(row.split("\t")))


def show(rev, path):
    r = subprocess.run(["git", "-C", repo, "show", f"{rev}:{path}"], capture_output=True, text=True)
    return r.stdout.split("\n") if r.returncode == 0 else None


LITERAL = re.compile(r"""(['"`])(\.\.?/[^'"`\n$]*)\1""")


def moved_from(path):
    """The old path of a moved file named by its new path (written with or without its extension), else None."""
    for old, new in moves:
        if path == new:
            return old
        if path == os.path.splitext(new)[0]:
            return os.path.splitext(old)[0]
    return None


def literal(m, folder, at_head):
    """A relative literal that names a moved file becomes `@<repository path>` (its old path at the head); any other
    literal is left to the rules below."""
    target = os.path.normpath(os.path.join(folder, m.group(2)))
    if at_head:
        old = moved_from(target)
        return m.group(1) + "@" + old + m.group(1) if old else m.group(0)
    moved = any(target in (old, os.path.splitext(old)[0]) for old, _ in moves)
    return m.group(1) + "@" + target + m.group(1) if moved else m.group(0)


def norm(line, folder, at_head):
    line = LITERAL.sub(lambda m: literal(m, folder, at_head), line)
    for old, new in sorted(moves, key=lambda m: -len(m[1])):
        line = line.replace(new, old)
    line = re.sub(r"(\.\.?/)+", "", line)
    line = re.sub(r"""(['"])\.\.\1(,\s*)?""", "", line)
    return line


bad = 0
changed = 0
for old, new in moves:
    a, b = show(base, old), show(head, new)
    if a is None or b is None:
        print(f"PROBLEM {old} -> {new}: missing at {'base' if a is None else 'head'}")
        bad += 1
        continue
    if len(a) != len(b):
        print(f"PROBLEM {new}: {len(a)} lines before, {len(b)} after")
        bad += 1
        continue
    for i, (x, y) in enumerate(zip(a, b), 1):
        if x == y:
            continue
        changed += 1
        ok = norm(x, os.path.dirname(old), False) == norm(y, os.path.dirname(new), True)
        bad += 0 if ok else 1
        print(f"{'path-only' if ok else 'PROBLEM other change'} {new}:{i}\n  - {x.strip()}\n  + {y.strip()}")
print(f"files {len(moves)}; changed lines {changed}; problems {bad}")
sys.exit(1 if bad else 0)
