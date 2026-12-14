"""The before/after comparison of autobyteus-823 (design sequence step 7, AC-006).

usage: python3 -I compare_runs.py <repo> <base-commit> <after-commit> <before-dir> <after-dir> <logs-dir> [--expected <file>]... [--added-junit <suite>=<junit>]...
  <before-dir>, <after-dir>: suite_runs.sh output (runs.tsv, <suite>.json, .junit.xml, .py.log via <suite>.log, .go.json)
  <logs-dir>: the move tool's <run>-log.tsv files, applied in run order (sorted by name)
  --expected <path>: a test file (path after the move) whose content may differ beyond the logged rewrites (REQ-007, the
    case-ID guard); it is compared by test names and results only

Per suite: the same test files (a before path is mapped through the move list), the same test full names with the same
status per file, and, for Vitest, the after-run's snapshot summary shows `added` 0 and `unchecked` 0.
Per test file of the after tree: its content equals the base content at its old path after applying the logged edits
(byte equality), unless it is an expected difference. Snapshot files: each moved with its test, byte-equal.
Prints a report; exit 1 on any difference that is not expected.
"""
import sys, os, json, re, subprocess, collections, glob, gzip
import xml.etree.ElementTree as ET

args = sys.argv[1:]
expected = set()
while "--expected" in args:
    i = args.index("--expected"); expected.add(args[i + 1]); del args[i:i + 2]
# node --test junit names no file (every case has classname "test"): the cases of new test files are given as their own
# junit run, `--added-junit <suite>=<path>`, and taken out of that suite's after-run before the comparison
added_junit = {}
while "--added-junit" in args:
    i = args.index("--added-junit"); s, p = args[i + 1].split("=", 1); added_junit[s] = p; del args[i:i + 2]
repo, base, after, bdir, adir, logs_dir = args
here = os.path.dirname(os.path.abspath(__file__))
TEST = re.compile(r"\.(test|spec)\.(js|jsx|ts|tsx|mjs|mts)$|^autobyteus-web/tests/e2e/(?!(.*/)?(fixtures|helpers)/).*\.mjs$|(^|/)test_[^/]*\.py$|_test\.go$")
def text_of(p):
    """A result file, or its gzip copy (`<file>.gz`, how large results are committed)."""
    if os.path.exists(p): return open(p, encoding="utf-8").read()
    return gzip.open(p + ".gz", "rt", encoding="utf-8").read()
def has(p): return os.path.exists(p) or os.path.exists(p + ".gz")
def tsv(p): return [l.split("\t") for l in open(p).read().splitlines()[1:] if l]
moves = {f: t for f, t, *_ in tsv(os.path.join(here, "../catalog/move-list.tsv"))}
moves.update({f: t for f, t in tsv(os.path.join(here, "../catalog/helper-moves.tsv"))})
back = {t: f for f, t in moves.items()}
problems, notes = [], []

def git(*a): return subprocess.run(["git", "-C", repo, *a], capture_output=True, check=True).stdout

# ---------- content ----------
logs = collections.defaultdict(list)  # file after -> [(run, kind, line, col, old, new)] in apply order
renames = {}                           # file after the run -> file before the run
for lp in sorted(glob.glob(os.path.join(logs_dir, "*-log.tsv"))):
    for r in tsv(lp):
        run, fb, fa, line, col, kind, old, new, _ = r
        renames[fa] = fb
        logs[(run, fa)].append((kind, int(line), int(col), old, new))
runs = sorted({run for run, _ in logs})

def apply(text, edits):
    lines = text.split("\n")
    # within one run: rewrites (old coordinates) first, then text references (coordinates after the rewrites)
    for phase in (lambda k: k != "reference", lambda k: k == "reference"):
        es = sorted([e for e in edits if phase(e[0])], key=lambda e: (e[1], e[2]), reverse=True)
        for kind, line, col, old, new in es:
            l = lines[line - 1]
            if l[col:col + len(old)] != old:
                raise ValueError(f"log edit does not match: line {line} col {col} {old!r} in {l!r}")
            lines[line - 1] = l[:col] + new + l[col + len(old):]
    return "\n".join(lines)

after_files = [p for p in git("ls-tree", "-r", "--name-only", "-z", after).decode().split("\0") if p and TEST.search(p) and not p.startswith("tickets/") and "/tickets/" not in p]
base_files = set(p for p in git("ls-tree", "-r", "--name-only", "-z", base).decode().split("\0") if p)
content_equal = content_logged = content_new = 0
for p in after_files:
    old_path = back.get(p, p)
    if old_path not in base_files:
        content_new += 1; notes.append(f"NEW TEST FILE {p}"); continue
    old = git("show", f"{base}:{old_path}").decode("utf-8")
    new = git("show", f"{after}:{p}").decode("utf-8")
    text = old
    edited = False
    for run in runs:
        # the file's name before this run is its name after the previous run
        for key in [(run, p), (run, old_path)]:
            if key in logs:
                text = apply(text, logs[key]); edited = True; break
    if text == new:
        content_logged += edited; content_equal += not edited
    elif p in expected:
        notes.append(f"EXPECTED CONTENT DIFFERENCE {p}")
    else:
        problems.append(f"CONTENT {p}: differs from the base after the logged edits")

# ---------- snapshots ----------
for snap in [p for p in base_files if "/__snapshots__/" in p and not p.startswith("tickets/")]:
    test = re.sub(r"/__snapshots__/([^/]+)\.snap$", r"/\1", snap)
    moved = moves.get(test, test)
    want = re.sub(r"/([^/]+)$", r"/__snapshots__/\1.snap", moved)
    try:
        same = git("show", f"{base}:{snap}") == git("show", f"{after}:{want}")
        notes.append(f"SNAPSHOT {snap} -> {want}: {'byte-equal' if same else 'DIFFERS'}")
        if not same: problems.append(f"SNAPSHOT {want} differs")
    except subprocess.CalledProcessError:
        problems.append(f"SNAPSHOT {snap}: not at {want} after the move")

# ---------- results ----------
def rel(p): return os.path.relpath(p, repo) if os.path.isabs(p) else p
def vitest(path, cwd):
    d = json.loads(text_of(path)); out = collections.defaultdict(list)
    for f in d["testResults"]:
        name = rel(f["name"])
        for a in f["assertionResults"]:
            out[name].append((a["fullName"], a["status"]))
        if not f["assertionResults"]:
            out[name].append(("<file>", f["status"]))
    return out, d.get("snapshot")
def junit(path, cwd):
    out = collections.defaultdict(list)
    for tc in ET.fromstring(text_of(path)).iter("testcase"):
        status = "failed" if tc.find("failure") is not None else "skipped" if tc.find("skipped") is not None else "passed"
        out[tc.get("file") and rel(tc.get("file")) or tc.get("classname") or "?"].append((tc.get("name"), status))
    return out, None
def pylog(path, cwd):
    out = collections.defaultdict(list)
    for m in re.finditer(r"^(test\w*) \(([\w.]+)\)(?:\n.*?)? \.\.\. (ok|FAIL|ERROR|skipped.*|expected failure|unexpected success)$", text_of(path), re.M):
        out[m.group(2).split(".")[0]].append((m.group(1) + " " + m.group(2), m.group(3).split(" ")[0]))
    return out, None
def gojson(path, cwd):
    out = collections.defaultdict(list)
    for l in text_of(path).splitlines():
        e = json.loads(l)
        if e.get("Test") and e.get("Action") in ("pass", "fail", "skip"):
            out[e["Package"]].append((e["Test"], e["Action"]))
    return out, None

def mapped(results, cwd):
    m = collections.defaultdict(list)
    for f, tests in results.items():
        p = f if f.startswith(("autobyteus", "scripts", "test-support", "applications")) or "/" not in f else os.path.normpath(os.path.join(cwd, f))
        m[moves.get(p, p)] += tests
    return m

runs_b = {r[0]: r for r in tsv(os.path.join(bdir, "runs.tsv"))}
runs_a = {r[0]: r for r in tsv(os.path.join(adir, "runs.tsv"))}
summary = []
for suite in runs_b:
    if suite not in runs_a:
        problems.append(f"SUITE {suite}: no after-run"); continue
    cwd = runs_b[suite][4].split(" ")[0] if False else ""
    kinds = [(f"{suite}.json", vitest), (f"{suite}.junit.xml", junit), (f"{suite}.go.json", gojson)]
    reader = next(((f, fn) for f, fn in kinds if has(os.path.join(bdir, f))), None)
    if reader is None and suite == "scripts-python": reader = (f"{suite}.log", pylog)
    if reader is None:
        same = runs_b[suite][1] == runs_a[suite][1]
        summary.append(f"{suite}: exit before {runs_b[suite][1]}, after {runs_a[suite][1]} (no per-test result)")
        continue
    fname, fn = reader
    rb, snap_b = fn(os.path.join(bdir, fname), "")
    ra, snap_a = fn(os.path.join(adir, fname), "")
    rb, ra = mapped(rb, ""), mapped(ra, "")
    if suite in added_junit:
        added, _ = junit(added_junit[suite], "")
        for f, tests in added.items():
            left = collections.Counter(ra.get(f, [])); left.subtract(collections.Counter(tests))
            if any(n < 0 for n in left.values()):
                problems.append(f"RESULT {suite}: an added case is not in the after-run: {sorted(-left)[:5]}")
            ra[f] = list((+left).elements())
            notes.append(f"RESULT {suite}: {sum(len(t) for t in added.values())} cases of new test files taken out ({added_junit[suite]})")
    tb = sum(len(v) for v in rb.values()); ta = sum(len(v) for v in ra.values())
    st = lambda r: collections.Counter(s for v in r.values() for _, s in v)
    line = f"{suite}: files {len(rb)} -> {len(ra)}; tests {tb} -> {ta}; status before {dict(st(rb))} after {dict(st(ra))}; exit {runs_b[suite][1]} -> {runs_a[suite][1]}"
    if snap_a is not None:
        line += f"; after snapshot added {snap_a.get('added')} unchecked {snap_a.get('unchecked')} filesAdded {snap_a.get('filesAdded')} matched {snap_a.get('matched')}"
        if snap_a.get("added") or snap_a.get("unchecked") or snap_a.get("filesAdded"):
            problems.append(f"SNAPSHOT SUMMARY {suite}: {snap_a}")
    summary.append(line)
    for f in sorted(set(rb) | set(ra)):
        if f not in ra: problems.append(f"RESULT {suite}: {f} ran before, not after"); continue
        if f not in rb:
            (notes if f in expected or f.startswith("scripts/test-catalog/") else problems).append(f"RESULT {suite}: {f} ran after, not before")
            continue
        if sorted(rb[f]) != sorted(ra[f]):
            diff_b = collections.Counter(rb[f]) - collections.Counter(ra[f]); diff_a = collections.Counter(ra[f]) - collections.Counter(rb[f])
            msg = f"RESULT {suite}: {f}: before only {sorted(diff_b)[:5]}; after only {sorted(diff_a)[:5]}"
            (notes if f in expected else problems).append(("EXPECTED " if f in expected else "") + msg)

print(f"# compare_runs.py; base {base}; after {after}")
print(f"test files after: {len(after_files)}; content byte-equal {content_equal}; equal after the logged edits {content_logged}; new {content_new}")
for l in summary: print(l)
print(f"\n{len(problems)} unexpected difference(s)")
for p in problems: print("PROBLEM", p)
print(f"\n{len(notes)} note(s)")
for n in notes: print("NOTE", n)
sys.exit(1 if problems else 0)
