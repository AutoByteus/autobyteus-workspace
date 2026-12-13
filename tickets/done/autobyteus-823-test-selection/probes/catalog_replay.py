"""Blind historical test of the test catalog.

usage: python3 -I catalog_replay.py <repo> <cases.tsv> <outdir> <model> [--docs req|req+design] [--only name,...] [--catalog <file>]

For each case a model sees only the test catalog and the ticket's own documents (lines that
name a test file are removed, so the answers do not leak) and picks the catalog groups.
`others` is always added. Then the pick is scored:
  - recall: of the existing test files the ticket modified or deleted (or the listed stale tests
    of an incident), how many lie in a picked group;
  - added: of the test files the ticket added, how many lie in a picked group;
  - cost: the share of all test files (at the ticket's base) in the picked groups.

cases.tsv columns: name, docs_commit, docs_dir, base, tip, expected ('diff' or space-separated paths)
"""
import sys, os, re, json, subprocess, tempfile, concurrent.futures as cf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "catalog"))
from test_catalog import assign, GROUPS  # noqa: E402

repo, cases_file, outdir, model = sys.argv[1:5]
docs_mode = sys.argv[sys.argv.index("--docs") + 1] if "--docs" in sys.argv else "req+design"
only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
os.makedirs(outdir, exist_ok=True)
TS_DIR = os.path.join(repo, "autobyteus-ts")
TEST = re.compile(r"\.(test|spec)\.m?[jt]sx?$|/tests/e2e/[^/]*\.mjs$")
LEAK = re.compile(r"\.test\.|\.spec\.|/tests/|tests/(unit|integration|e2e)|__tests__|test-support|-probe\b|-probe\.mjs|-cases\b|-cases\.mjs", re.I)
# --catalog <path>: the catalog text the model reads (AC-011 reads the finished TEST-CATALOG.md)
CATALOG = open(sys.argv[sys.argv.index("--catalog") + 1] if "--catalog" in sys.argv
               else os.path.join(HERE, "..", "catalog", "test-catalog.md")).read()

def git(*a):
    return subprocess.run(["git", "-C", repo, *a], capture_output=True, text=True).stdout

def doc(commit, d, name):
    text = git("show", f"{commit}:{d}/{name}")
    return "\n".join(l for l in text.splitlines() if not LEAK.search(l))

PROMPT = """You are the engineer who plans the tests for a software ticket in the AutoByteus repository.
Every test in the repository belongs to exactly one group of the test catalog below.
Read the ticket's documents and pick EVERY group whose tests this ticket may need to change,
remove, add or run, to prove the ticket works AND that it does not break any other feature.
Think about what the change touches directly, and also about every other feature that
uses the changed behavior, data, routes, events or code. Missing a group lets a broken test
through; picking a group that is not affected only costs time. `others` always runs; do not list it.

Reply with JSON only: {{"groups": ["<group id>", ...], "why": {{"<group id>": "<one short reason>"}}}}

=== TEST CATALOG ===
{catalog}

=== TICKET DOCUMENTS ===
{docs}
"""

def run_case(row):
    name, docs_commit, docs_dir, base, tip, expected = row
    docs = "## requirements-doc.md\n" + doc(docs_commit, docs_dir, "requirements-doc.md")
    if docs_mode == "req+design":
        docs += "\n\n## design-spec.md\n" + doc(docs_commit, docs_dir, "design-spec.md")
    prompt = PROMPT.format(catalog=CATALOG, docs=docs)
    picked, why, meta = set(), {}, ""
    for attempt in range(3):  # an unparsable answer is retried, never scored as an empty pick
        with tempfile.TemporaryDirectory() as t:
            pf, af = os.path.join(t, "p.txt"), os.path.join(t, "a.txt")
            open(pf, "w").write(prompt)
            env = {"PATH": os.environ["PATH"], "HOME": os.environ["HOME"],
                   "AUTOBYTEUS_TEST_VAULT": os.path.expanduser("~/.autobyteus-test/vault")}
            r = subprocess.run(["node", os.path.join(HERE, "pick_groups.mjs"), TS_DIR, model, pf, af],
                               capture_output=True, text=True, env=env)
            meta = r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.stderr[-500:]
            answer = open(af).read() if os.path.exists(af) else ""
        m = re.search(r"\{.*\}", answer, re.S)
        try:
            parsed = json.loads(m.group(0)) if m else None
            picked, why = set(parsed["groups"]), parsed.get("why", {})
            meta += f" attempt={attempt + 1}"
            break
        except Exception:
            meta += f" unparsable attempt={attempt + 1}"
    picked = {g for g in picked if g in GROUPS} | {"others"}
    if expected == "diff":
        changed = [l.split("\t") for l in git("diff", "--name-status", "--no-renames", base, tip).splitlines()]
        exp = [p for s, p in changed if s in ("M", "D") and TEST.search(p) and not p.startswith("tickets/")]
        added = [p for s, p in changed if s == "A" and TEST.search(p) and not p.startswith("tickets/")]
    else:
        exp, added = expected.split(), []
    all_tests = [p for p in git("ls-tree", "-r", "--name-only", base).splitlines() if TEST.search(p) and not p.startswith("tickets/")]
    hit = [p for p in exp if assign(p) in picked]
    miss = [(p, assign(p)) for p in exp if assign(p) not in picked]
    ahit = [p for p in added if assign(p) in picked]
    cost = sum(1 for p in all_tests if assign(p) in picked)
    res = {"name": name, "picked": sorted(picked), "why": why, "expected": len(exp), "hit": len(hit),
           "missed": miss, "added": len(added), "added_hit": len(ahit),
           "added_missed": [(p, assign(p)) for p in added if assign(p) not in picked],
           "cost_files": cost, "all_files": len(all_tests), "meta": meta}
    json.dump(res, open(os.path.join(outdir, f"{name}.json"), "w"), indent=1)
    return res

rows = [l.rstrip("\n").split("\t") for l in open(cases_file) if l.strip() and not l.startswith("#")]
rows = [r for r in rows if not only or r[0] in only]
with cf.ThreadPoolExecutor(4) as ex:
    results = list(ex.map(run_case, rows))
E = H = A = AH = 0; costs = []
for r in results:
    E += r["expected"]; H += r["hit"]; A += r["added"]; AH += r["added_hit"]
    costs.append(r["cost_files"] / max(r["all_files"], 1))
    print(f"{r['name']}\tchanged/removed {r['hit']}/{r['expected']}\tadded {r['added_hit']}/{r['added']}\tcost {r['cost_files']}/{r['all_files']} ({r['cost_files']/max(r['all_files'],1):.0%})\tgroups {len(r['picked'])}")
    for p, g in r["missed"]: print(f"    MISSED {p}  [{g}]")
costs.sort()
print(f"TOTAL changed/removed {H}/{E} = {H/max(E,1):.1%}; added {AH}/{A} = {AH/max(A,1):.1%}; cost median {costs[len(costs)//2]:.0%}, mean {sum(costs)/len(costs):.0%}")
