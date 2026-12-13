"""A logged hand edit after the test moves (autobyteus-823 design step 5): replaces one text on one line and appends a
row to the run's log, so compare_runs.py replays it like the move tool's edits.

usage: python3 -I manual_edit.py <repo> <log.tsv> <run> <file> <line> <old> <new> [<occurrence>]
  <file> is repository-relative; <old> must occur on <line> (the first occurrence, or the 1-based <occurrence>).
The log row: run, file_before, file_after, line, col, kind `manual`, old, new, target `-`.
"""
import os, sys

repo, log, run, file, line, old, new = sys.argv[1:8]
occurrence = int(sys.argv[8]) if len(sys.argv) > 8 else 1
path = os.path.join(repo, file)
text = open(path, encoding="utf-8").read()
lines = text.split("\n")
n = int(line)
l = lines[n - 1]
col = -1
for _ in range(occurrence):
    col = l.find(old, col + 1)
    if col < 0:
        sys.exit(f"{file}:{n}: {old!r} not found (occurrence {occurrence}) in {l!r}")
lines[n - 1] = l[:col] + new + l[col + len(old):]
open(path, "w", encoding="utf-8").write("\n".join(lines))
if not os.path.exists(log):
    open(log, "w").write("run\tfile_before\tfile_after\tline\tcol\tkind\told\tnew\ttarget\n")
open(log, "a").write("\t".join([run, file, file, str(n), str(col), "manual", old, new, "-"]) + "\n")
print(f"{file}:{n}:{col}: {old} -> {new}")
