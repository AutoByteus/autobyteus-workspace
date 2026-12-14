"""CR-007: rewrite the relative paths in comments that the moves left stale (API-04 lists them).

usage: python3 -I fix_comment_paths.py <repo> <api-04 evidence file> <base commit> <moves commit> [--apply]

For each listed file, line and specifier: the file's path before the move (git's rename map base..moves), the target
the specifier named from there, that target's path now (followed through the same rename map), and the specifier from
the file's new folder. Prints one row per reference (file, line, old, new, target, status); with --apply, replaces the
old specifier by the new one on that line only. Refuses (exit 1) when a target does not exist or a line does not hold
the old specifier exactly once.
"""
import os, re, subprocess, sys

repo, evidence, base, moves = sys.argv[1:5]
apply = "--apply" in sys.argv
git = lambda *a: subprocess.run(["git", "-C", repo, *a], check=True, capture_output=True, text=True).stdout
old_of, new_of = {}, {}
for row in git("diff", "-M", "--name-status", "--diff-filter=R", base, moves).splitlines():
    _, a, b = row.split("\t")
    old_of[b] = a; new_of[a] = b

refs = []
in_section = False
for line in open(evidence).read().splitlines():
    if line.startswith("== comment text in moved files"):
        in_section = True; continue
    if in_section and line.startswith("== "):
        break
    m = re.match(r"^\s+(autobyteus-\S+)\s+(L\d+ .*)$", line) if in_section else None
    if m:
        for ln, spec in re.findall(r"L(\d+) (\S+)", m.group(2)):
            refs.append((m.group(1), int(ln), spec))

problems = 0
by_file = {}
for path, ln, spec in refs:
    before = old_of.get(path)
    target_then = os.path.normpath(os.path.join(os.path.dirname(before), spec)) if before else None
    target_now = new_of.get(target_then, target_then) if target_then else None
    ok = bool(target_now) and os.path.exists(os.path.join(repo, target_now))
    new_spec = os.path.relpath(target_now, os.path.dirname(path)) if ok else None
    if new_spec and not new_spec.startswith("."):
        new_spec = "./" + new_spec
    text = open(os.path.join(repo, path)).read().split("\n")
    count = text[ln - 1].count(spec)
    status = "ok" if ok and count == 1 else ("missing target" if not ok else f"line holds the specifier {count} times")
    problems += status != "ok"
    print("\t".join([path, str(ln), spec, new_spec or "-", target_now or "-", status]))
    if status == "ok":
        by_file.setdefault(path, []).append((ln, spec, new_spec))

print(f"references {len(refs)}; files {len({r[0] for r in refs})}; problems {problems}")
if problems:
    sys.exit(1)
if apply:
    for path, edits in by_file.items():
        full = os.path.join(repo, path)
        text = open(full).read().split("\n")
        for ln, spec, new_spec in edits:
            text[ln - 1] = text[ln - 1].replace(spec, new_spec)
        open(full, "w").write("\n".join(text))
    print(f"applied to {len(by_file)} file(s)")
