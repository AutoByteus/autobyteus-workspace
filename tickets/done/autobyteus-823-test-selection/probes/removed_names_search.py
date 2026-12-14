"""The search step: would searching the tests for names the change removed find the missed tests?

usage: python3 -I removed_names_search.py <repo> <cases.tsv> <replay outdir>

For each case: names removed by the change = identifiers (>= 6 characters: camelCase, snake_case,
kebab-case, UPPER_CASE, quoted test IDs) on deleted lines of non-test source files that no longer
occur anywhere in the changed source files at the tip. Then every test file at the base that
contains one of those names is "found by search". Reports, per case, how many of the catalog's
misses the search finds, and how many test files the search lists in total (its cost).
"""
import sys, os, re, json, subprocess, collections
repo, cases_file, outdir = sys.argv[1:4]
TEST = re.compile(r"\.(test|spec)\.m?[jt]sx?$|/tests/e2e/[^/]*\.mjs$")
CODE = re.compile(r"\.(m?[jt]sx?|vue|graphql|json|prisma)$")
NAME = re.compile(r"[A-Za-z_][A-Za-z0-9_\-]{5,}")
COMMON = set("""function return export import const string number boolean undefined default object promise
value values result params options config status message request response handler payload""".split())

def git(*a):
    return subprocess.run(["git", "-C", repo, *a], capture_output=True, text=True).stdout

def removed_names(base, tip):
    files = [l.split("\t")[1] for l in git("diff", "--name-status", "--no-renames", base, tip).splitlines()
             if l.split("\t")[1].endswith(tuple([".ts", ".tsx", ".js", ".mjs", ".vue", ".graphql", ".json", ".prisma"]))
             and not TEST.search(l.split("\t")[1]) and "/tests/" not in l and "__tests__" not in l and not l.split("\t")[1].startswith(("tickets/", "docs/"))
             and "/dist/" not in l and "generated" not in l]
    deleted, added = collections.Counter(), collections.Counter()
    for chunk in git("diff", "-U0", base, tip, "--", *files).splitlines() if files else []:
        if chunk.startswith("-") and not chunk.startswith("---"):
            deleted.update(NAME.findall(chunk))
        elif chunk.startswith("+") and not chunk.startswith("+++"):
            added.update(NAME.findall(chunk))
    tip_text = "\n".join(git("show", f"{tip}:{f}") for f in files)
    gone = {n for n in deleted if n not in added and n.lower() not in COMMON and n not in tip_text
            and (re.search(r"[a-z][A-Z]|_|-", n) or n.isupper())}
    return gone

rows = [l.rstrip("\n").split("\t") for l in open(cases_file) if l.strip() and not l.startswith("#")]
T_FOUND = T_MISS = 0
for name, docs_commit, docs_dir, base, tip, expected in rows:
    res_path = os.path.join(outdir, f"{name}.json")
    if not os.path.exists(res_path) or expected != "diff":
        continue
    res = json.load(open(res_path))
    gone = removed_names(base, tip)
    if not gone:
        print(f"{name}\tremoved names 0\tmisses {len(res['missed'])}\tfound 0"); T_MISS += len(res["missed"]); continue
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as nf:
        nf.write("\n".join(sorted(gone))); names_file = nf.name
    out = git("grep", "-l", "-F", "-f", names_file, base, "--")
    os.unlink(names_file)
    hits = {l.split(":", 1)[1] for l in out.splitlines() if ":" in l}
    hits = {p for p in hits if TEST.search(p) and not p.startswith("tickets/")}
    found = [p for p, g in res["missed"] if p in hits]
    T_FOUND += len(found); T_MISS += len(res["missed"])
    print(f"{name}\tremoved names {len(gone)}\tmisses {len(res['missed'])}\tfound by search {len(found)}\tsearch lists {len(hits)} test files")
print(f"TOTAL the search finds {T_FOUND} of the catalog's {T_MISS} misses")
