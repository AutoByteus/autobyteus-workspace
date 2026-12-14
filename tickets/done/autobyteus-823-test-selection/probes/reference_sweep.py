"""Reference sweep after the test moves (autobyteus-823 design step 5): every tracked text file that still names a moved
file by its old path.

usage: python3 -I reference_sweep.py <repo>

For each move (move-list.tsv and helper-moves.tsv) the old path is searched in two forms: from the repository root
(`autobyteus-web/tests/e2e/x.mjs`) and from its package (`tests/e2e/x.mjs`); the package form also finds paths written
from another folder of the package (`../components/a/__tests__/b.spec.ts`). A hit followed by a name character is a
longer name, not this file, and is listed apart. Historical folders (tickets/, test-results/, frontend-execution-evidence/)
are not searched. Prints `file:line: old -> new` per hit; exit 1 when any hit remains.
"""
import os, re, subprocess, sys

repo = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
def tsv(p): return [l.split("\t") for l in open(p).read().splitlines()[1:] if l]
moves = {f: t for f, t, *_ in tsv(os.path.join(here, "../catalog/move-list.tsv"))}
moves.update({f: t for f, t in tsv(os.path.join(here, "../catalog/helper-moves.tsv"))})

forms = {}  # searched text -> (old path, new path, form)
for f, t in moves.items():
    pkg = f.split("/", 1)[0]
    forms[f] = (f, t, "root")
    forms.setdefault(f[len(pkg) + 1:], (f, t, "package"))

pathspec = [".", ":!tickets/**", ":!**/tickets/**", ":!test-results/**", ":!**/test-results/**",
            ":!frontend-execution-evidence/**", ":!**/frontend-execution-evidence/**"]
out = subprocess.run(["git", "-C", repo, "grep", "-n", "-I", "-F", *sum((["-e", s] for s in forms), []), "--", *pathspec],
                     capture_output=True, text=True).stdout
pattern = re.compile("|".join(re.escape(s) for s in sorted(forms, key=len, reverse=True)))
hits, longer = [], []
for line in out.splitlines():
    file, num, text = line.split(":", 2)
    for m in pattern.finditer(text):
        old, new, form = forms[m.group(0)]
        after = text[m.end():m.end() + 1]
        before = text[max(0, m.start() - 1):m.start()]
        pkg = old.split("/", 1)[0]
        # the package form inside a longer root path of another package is not this file
        if form == "package" and text[:m.start()].endswith("/") and not text[:m.start()].endswith(pkg + "/") \
                and not re.search(r"(^|[^\w.-])(\.\.?/)+$", text[:m.start()]):
            continue
        row = f"{file}:{num}: {m.group(0)} -> {new if form == 'root' else new[len(pkg) + 1:]}"
        (longer if re.match(r"[\w-]", after) or re.match(r"[\w]", before) else hits).append(row)

# A moved file named by its file name with a folder before it (`x/name.spec.ts`, a template `${dir}/name.mjs`): the
# folder must be its new folder, or `.` (a sibling in the same new folder). Named by its file name alone in code
# (`path.join(root, 'a', '__tests__', 'name.spec.ts')`, the segmented form): listed to read; comment lines are prose.
newparent = {}
for f, t in moves.items():
    newparent.setdefault(t.rsplit("/", 1)[-1], set()).add(t.split("/")[-2])
names = sorted(newparent, key=len, reverse=True)
out = subprocess.run(["git", "-C", repo, "grep", "-n", "-I", "-F", *sum((["-e", n] for n in names), []), "--", *pathspec],
                     capture_output=True, text=True).stdout
folder_pat = re.compile(r"([\w.-]+)/(" + "|".join(re.escape(n) for n in names) + r")(?![\w.-])")
bare_pat = re.compile(r"['\"`](" + "|".join(re.escape(n) for n in names) + r")['\"`]")
wrong_folder, bare = [], []
for line in out.splitlines():
    file, num, text = line.split(":", 2)
    for m in folder_pat.finditer(text):
        if m.group(1) != "." and m.group(1) not in newparent[m.group(2)]:
            wrong_folder.append(f"{file}:{num}: {m.group(0)} (new folder: {', '.join(sorted(newparent[m.group(2)]))})")
    if bare_pat.search(text) and not re.match(r"\s*(//|\*|/\*|#)", text):
        bare.append(f"{file}:{num}: {text.strip()[:160]}")

print(f"# reference_sweep.py; {len(moves)} moves; {len(hits)} hit(s); {len(longer)} longer-name match(es) (not this file); "
      f"{len(wrong_folder)} file name(s) under a wrong folder; {len(bare)} bare file name(s) in code to read")
for h in hits: print(h)
for h in wrong_folder: print(h)
if longer:
    print("## longer names (not references)")
    for h in longer: print(h)
if bare:
    print("## bare file names in code (read each: a path built from segments must name the new folder)")
    for h in bare: print(h)
sys.exit(1 if hits or wrong_folder else 0)
