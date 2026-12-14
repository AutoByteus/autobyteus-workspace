"""Copy evidence files into a public repository's own ticket folder with nothing private in them (REQ-007): local paths,
the user's home and PATH, temporary folder names and the internal ticket id are replaced. Fails if anything private is
left. usage: public_evidence.py <dest-dir> <src-file>... (each file keeps its name; a directory's files are copied
with '<dir name>-' in front)."""
import os
import re
import sys

dest, srcs = sys.argv[1], sys.argv[2:]
HOME = os.path.expanduser("~")
RULES = [
    (re.compile(r"PATH=\S+(?= TMPDIR=)"), "PATH=<the user's PATH>"),
    (re.compile(re.escape(HOME) + r"/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/[^/\s]+/"), "<ticket folder>/"),
    (re.compile(re.escape(HOME) + r"/autobyteus_org/(autobyteus-worktrees|autobyteus-com-workspace-worktrees)/[\w.-]+"), "<repo>"),
    (re.compile(r"(/private)?/tmp/ab839[\w.-]*"), "<temp>"),
    (re.compile(re.escape(HOME)), "<home>"),
]
PRIVATE = re.compile(r"/Users/|normy|ab839|autobyteus-8\d\d|autobyteus_org|@gmail|sk-[A-Za-z0-9]{8}|nebius[A-Za-z]*Key\s*[:=]\s*['\"][^'\"]{8}")

os.makedirs(dest, exist_ok=True)
files = []
for src in srcs:
    if os.path.isdir(src):
        for name in sorted(os.listdir(src)):
            files.append((os.path.join(src, name), f"{os.path.basename(src.rstrip('/'))}-{name}"))
    else:
        files.append((src, os.path.basename(src)))
bad = 0
for src, name in files:
    text = open(src, encoding="utf-8").read()
    for pattern, repl in RULES:
        text = pattern.sub(repl, text)
    for n, line in enumerate(text.split("\n"), 1):
        if PRIVATE.search(line):
            bad += 1
            print(f"PRIVATE {name}:{n}: {line[:160]}")
    open(os.path.join(dest, name), "w", encoding="utf-8").write(text)
    print(f"copied {name}")
print(f"files {len(files)}; private lines left {bad}")
sys.exit(1 if bad else 0)
