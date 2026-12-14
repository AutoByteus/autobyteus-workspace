"""Replace each moved test's old repository-relative path with its new one in the given files (comments, run lines,
documents). An old path matches only as a whole path: not preceded by a letter, digit, `_`, `-`, `.` or `/`, and not
followed by a letter, digit or `_`. Prints every replacement as file:line; without --apply nothing is written.

usage: python3 -I replace_old_paths.py <repo> <moves.tsv> [--apply] <file>...
"""
import re
import sys

args = sys.argv[1:]
apply = "--apply" in args
args = [a for a in args if a != "--apply"]
repo, moves_path, files = args[0], args[1], args[2:]
moves = []
for row in open(moves_path, encoding="utf-8"):
    row = row.rstrip("\n")
    if row and not row.startswith("#"):
        moves.append(tuple(row.split("\t")))
moves.sort(key=lambda m: -len(m[0]))
count = 0
for f in files:
    path = f"{repo}/{f}"
    lines = open(path, encoding="utf-8").read().split("\n")
    changed = False
    for i, line in enumerate(lines):
        new = line
        for old, to in moves:
            new = re.sub(r"(?<![\w.\-/])" + re.escape(old) + r"(?![\w])", to, new)
        if new != line:
            count += 1
            changed = True
            print(f"{f}:{i + 1}\n  - {line.strip()}\n  + {new.strip()}")
            lines[i] = new
    if changed and apply:
        open(path, "w", encoding="utf-8").write("\n".join(lines))
print(f"lines changed: {count}; applied: {apply}")
