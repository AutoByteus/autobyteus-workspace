"""Resolve each conflict hunk of the given files to the incoming side (between ======= and >>>>>>>), printing how many
hunks each file had. The branch's own edits to those lines are re-applied afterwards by the same scripts that made them
(replace_old_paths.py, the docs_* scripts). usage: take_theirs_hunks.py <file>..."""
import sys

for path in sys.argv[1:]:
    out, state, hunks = [], None, 0
    for line in open(path, encoding="utf-8").read().split("\n"):
        if line.startswith("<<<<<<< "):
            state, hunks = "ours", hunks + 1
        elif line == "=======" and state == "ours":
            state = "theirs"
        elif line.startswith(">>>>>>> ") and state == "theirs":
            state = None
        elif state != "ours":
            out.append(line)
    assert state is None, path
    open(path, "w", encoding="utf-8").write("\n".join(out))
    print(f"{path}: {hunks} hunk(s) resolved to the incoming side")
