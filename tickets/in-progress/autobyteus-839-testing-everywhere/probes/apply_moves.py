"""Move test files into their group folders and rewrite the relative paths they write (design Change Sequence step 2).

usage: python3 -I apply_moves.py <repo> <moves.tsv> [--manual <manual.tsv>] [--apply]

moves.tsv: `<old path>\t<new path>` per line (repository-relative; `#` comments allowed).
manual.tsv: `<new path>\t<line number in the old file>\t<old line text>\t<new line text>`: a path the tool cannot read
(a bare ".." segment after import.meta.dirname or __dirname), edited by exact line text.

For each moved file, every quoted literal that starts with `./` or `../` is resolved against the file's old folder.
When it names something that exists (as written, `.js` written for a `.ts` file, with `.ts`/`.js`/`/index.ts` added,
or a folder), it is rewritten relative to the new folder; a target that itself moves is followed to its new place.
A relative literal that names nothing is listed, not changed. Lines that compute a path from the file's own folder
(import.meta.dirname, import.meta.url, __dirname, process.cwd()) are listed for reading. Without --apply nothing is
written. With --apply: `git mv`, then the rewritten text; every rewrite is printed as file:line old -> new.
A file that stays but names a moved file by a relative literal (a helper importing a moved helper) gets that literal
rewritten (IMPORTER lines); its other literals are left as they are. A literal keeps its form: an extension it left out
stays out, a `.js` written for a `.ts` file stays `.js`.
"""
import os
import re
import subprocess
import sys

LITERAL = re.compile(r"""(['"`])(\.\.?/[^'"`\n$]*)\1""")
SELF = re.compile(r"import\.meta\.dirname|import\.meta\.url|__dirname|process\.cwd\(\)")


def exists_as(repo, target):
    variants = [target]
    if target.endswith(".js"):
        variants += [target[:-3] + ".ts", target[:-3] + ".tsx"]
    variants += [target + ".ts", target + ".js", target + "/index.ts", target + "/index.js"]
    return [v for v in variants if os.path.exists(os.path.join(repo, v))]


def as_written(target, found, moved):
    """The moved file's new path in the form the literal was written: without the extension it left out, or with the
    `.js` it wrote for a `.ts` file."""
    if found == target:
        return moved
    if target.endswith(".js") and found in (target[:-3] + ".ts", target[:-3] + ".tsx"):
        return os.path.splitext(moved)[0] + ".js"
    suffix = found[len(target):]
    assert moved.endswith(suffix), (target, found, moved)
    return moved[: len(moved) - len(suffix)]


def rewrite_line(repo, moves, line, fromdir, todir, where, report, only_moved=False):
    """Rewrite each relative literal of one line written in `fromdir` so that it names the same file from `todir`,
    following a target that moves."""
    def rewrite(m):
        quote, spec = m.group(1), m.group(2)
        target = os.path.normpath(os.path.join(fromdir, spec))
        found = exists_as(repo, target)
        if not found:
            report(f"UNRESOLVED {where} {spec}")
            return m.group(0)
        moved = next((moves[f] for f in found if f in moves), None)
        if only_moved and not moved:
            return m.group(0)
        written = as_written(target, found[0], moved) if moved else target
        rel = os.path.relpath(written, todir)
        if not rel.startswith("."):
            rel = "./" + rel
        if spec.endswith("/") and not rel.endswith("/"):
            rel += "/"
        if rel != spec:
            report(f"REWRITE {where} {spec} -> {rel}")
        return f"{quote}{rel}{quote}"
    return LITERAL.sub(rewrite, line)


def main():
    args = sys.argv[1:]
    apply = "--apply" in args
    manual_path = args[args.index("--manual") + 1] if "--manual" in args else None
    repo, moves_path = [a for a in args if not a.startswith("--") and a != manual_path][:2]
    moves = {}
    for row in open(moves_path, encoding="utf-8"):
        row = row.rstrip("\n")
        if not row or row.startswith("#"):
            continue
        old, new = row.split("\t")
        assert os.path.isfile(os.path.join(repo, old)), f"not a file: {old}"
        assert not os.path.exists(os.path.join(repo, new)), f"target exists: {new}"
        moves[old] = new
    manual = {}
    if manual_path:
        for row in open(manual_path, encoding="utf-8"):
            row = row.rstrip("\n")
            if not row or row.startswith("#"):
                continue
            new, n, old_text, new_text = row.split("\t")
            manual.setdefault(new, []).append((int(n), old_text, new_text))
    problems = 0
    edits = {}
    for old, new in sorted(moves.items()):
        lines = open(os.path.join(repo, old), encoding="utf-8").read().split("\n")
        olddir, newdir = os.path.dirname(old), os.path.dirname(new)
        out = []
        for i, line in enumerate(lines, 1):
            changed = rewrite_line(repo, moves, line, olddir, newdir, f"{new}:{i}", print)
            for n, old_text, new_text in manual.get(new, []):
                if n == i:
                    if changed != old_text:
                        print(f"PROBLEM manual edit {new}:{i}: the line is {changed!r}, expected {old_text!r}")
                        problems += 1
                    else:
                        print(f"MANUAL {new}:{i} {old_text.strip()} -> {new_text.strip()}")
                        changed = new_text
            if SELF.search(line):
                print(f"SELF-RELATIVE {new}:{i} {changed.strip()}")
            out.append(changed)
        for n, _, _ in manual.get(new, []):
            if n > len(lines):
                print(f"PROBLEM manual edit {new}:{n} is past the end")
                problems += 1
        edits[(old, new)] = "\n".join(out)
    # Files that stay but import a moved file: only the literals that name a moved file change.
    importers = {}
    tracked = subprocess.run(["git", "-C", repo, "ls-files", "-z"], capture_output=True, text=True, check=True).stdout.split("\0")
    for path in tracked:
        # tickets/ holds past tickets' records: they keep the paths they were written with
        if path in moves or path.split("/")[0] == "tickets" or not re.search(r"\.(ts|tsx|js|mjs|mts|vue)$", path):
            continue
        text = open(os.path.join(repo, path), encoding="utf-8").read()
        if not LITERAL.search(text):
            continue
        out, hits = [], []
        for i, line in enumerate(text.split("\n"), 1):
            notes = []
            changed = rewrite_line(repo, moves, line, os.path.dirname(path), os.path.dirname(path), f"{path}:{i}", notes.append, only_moved=True)
            hits += [n for n in notes if n.startswith("REWRITE")]
            out.append(changed)
        if hits:
            for n in hits:
                print(n.replace("REWRITE", "IMPORTER", 1))
            importers[path] = "\n".join(out)
    print(f"moves {len(moves)}; importers {len(importers)}; manual edits {sum(len(v) for v in manual.values())}; problems {problems}")
    if problems:
        sys.exit(1)
    if apply:
        for (old, new), text in edits.items():
            os.makedirs(os.path.join(repo, os.path.dirname(new)), exist_ok=True)
            subprocess.run(["git", "-C", repo, "mv", old, new], check=True)
            open(os.path.join(repo, new), "w", encoding="utf-8").write(text)
        for path, text in importers.items():
            open(os.path.join(repo, path), "w", encoding="utf-8").write(text)
        print(f"applied: {len(edits)} file(s) moved and written, {len(importers)} importer(s) written")


main()
