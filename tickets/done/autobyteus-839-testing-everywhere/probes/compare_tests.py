"""Compare a layer's tests before and after the moves (design Change Sequence step 5, AC-005).

usage: python3 -I compare_tests.py <kind> <repo> <moves.tsv> <before> <after> [--added <file>...]

kind: vitest-json (a `vitest run --reporter=json` file), vitest-list (a `vitest list --json` file), node-junit (a
`node --test --test-reporter=junit` file) or node-lines (probes/node_test_names.mjs: file, full name, status per line). Each test is (file, full name, status); a before file is mapped through the
moves to its new path. Prints per-file counts and every test that is missing, extra or changed status. Extra tests are
expected only in the files given after --added (the catalog's check). Exit 0 when the sets agree, 1 otherwise.
"""
import json
import os
import sys
import xml.etree.ElementTree as ET

kind, repo, moves_path, before_path, after_path = sys.argv[1:6]
added = sys.argv[sys.argv.index("--added") + 1:] if "--added" in sys.argv else []
moves = {}
for row in open(moves_path, encoding="utf-8"):
    row = row.rstrip("\n")
    if row and not row.startswith("#"):
        old, new = row.split("\t")
        moves[old] = new


def rel(path, root):
    path = os.path.normpath(path)
    return os.path.relpath(os.path.realpath(path), os.path.realpath(root)) if os.path.isabs(path) else path


def load(path):
    tests = []
    if kind == "vitest-json":
        data = json.load(open(path, encoding="utf-8"))
        for f in data["testResults"]:
            for a in f["assertionResults"]:
                tests.append((rel(f["name"], repo), a["fullName"], a["status"]))
    elif kind == "vitest-list":
        for t in json.load(open(path, encoding="utf-8")):
            tests.append((rel(t["file"], repo), t["name"], "listed"))
    elif kind == "node-junit":
        root = ET.parse(path).getroot()

        def walk(node, names):
            for child in node:
                if child.tag == "testsuite":
                    walk(child, names + [child.get("name")])
                elif child.tag == "testcase":
                    status = "skipped" if child.find("skipped") is not None else "failed" if child.find("failure") is not None else "passed"
                    tests.append((rel(child.get("file") or "?", repo), " > ".join(names + [child.get("name")]), status))
        walk(root, [])
    elif kind == "node-lines":
        for row in open(path, encoding="utf-8"):
            if row.strip():
                f, n, st = row.rstrip("\n").split("\t")
                tests.append((rel(f, repo), n, st))
    else:
        sys.exit(f"unknown kind {kind}")
    return tests


before = [(moves.get(f, f), n, s) for f, n, s in load(before_path)]
after = load(after_path)
from collections import Counter

cb, ca = Counter(before), Counter(after)
missing = cb - ca
extra = ca - cb
extra_expected = Counter({k: v for k, v in extra.items() if k[0] in added})
extra_unexpected = extra - extra_expected
files_b, files_a = Counter(f for f, _, _ in before), Counter(f for f, _, _ in after)
print(f"kind {kind}; before {sum(cb.values())} tests in {len(files_b)} files; after {sum(ca.values())} tests in {len(files_a)} files")
print(f"statuses before {dict(Counter(s for _, _, s in before))}; after {dict(Counter(s for _, _, s in after))}")
for f in sorted(set(files_b) | set(files_a)):
    mark = "" if files_b[f] == files_a[f] else ("  (added: the catalog's check)" if f in added else "  DIFFERENT")
    print(f"  {f}: {files_b[f]} -> {files_a[f]}{mark}")
for (f, n, s), c in sorted(missing.items()):
    print(f"MISSING {f} :: {n} [{s}] x{c}")
for (f, n, s), c in sorted(extra_unexpected.items()):
    print(f"EXTRA {f} :: {n} [{s}] x{c}")
print(f"missing {sum(missing.values())}; unexpected extra {sum(extra_unexpected.values())}; expected extra (added files) {sum(extra_expected.values())}")
sys.exit(1 if missing or extra_unexpected else 0)
