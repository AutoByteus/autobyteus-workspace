"""Librarian review: a model checks each group's member list and flags tests that belong elsewhere.

usage: python3 -I review_groups.py <repo> <catalog dir> <outdir> <model>
Writes <outdir>/<group>.json (the model's flags) and <outdir>/flags.tsv (path, current, proposed, reason).
"""
import sys, os, re, json, subprocess, tempfile, collections, concurrent.futures as cf
repo, cat_dir, outdir, model = sys.argv[1:5]
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(outdir, exist_ok=True)
catalog = open(os.path.join(cat_dir, "test-catalog.md")).read()
members = collections.defaultdict(list)
for line in open(os.path.join(cat_dir, "assignment.tsv")):
    p, g = line.rstrip("\n").split("\t")
    members[g].append(p)

PROMPT = """You are organizing the tests of the AutoByteus repository into feature groups, like a librarian.
The catalog below describes every group. Below it is the list of test files currently placed in
group `{group}`. Judge each file by its path and name. Flag every file that clearly belongs to a
DIFFERENT group (the feature it proves is another group's), and name that group. Do not flag a
file only because its name mentions another feature in passing; flag it when its main subject is
another group's feature. Tests that check the whole code base (architecture rules, boundary
guards) and test helpers belong to `others`.

Reply with JSON only: {{"flags": [{{"path": "...", "group": "<better group id>", "why": "<short reason>"}}]}}
Reply {{"flags": []}} when every file fits.

=== CATALOG ===
{catalog}

=== FILES IN `{group}` ===
{files}
"""

def review(group):
    prompt = PROMPT.format(group=group, catalog=catalog, files="\n".join(members[group]))
    with tempfile.TemporaryDirectory() as t:
        pf, af = os.path.join(t, "p.txt"), os.path.join(t, "a.txt")
        open(pf, "w").write(prompt)
        env = {"PATH": os.environ["PATH"], "HOME": os.environ["HOME"],
               "AUTOBYTEUS_TEST_VAULT": os.path.expanduser("~/.autobyteus-test/vault")}
        subprocess.run(["node", os.path.join(HERE, "pick_groups.mjs"), os.path.join(repo, "autobyteus-ts"), model, pf, af],
                       capture_output=True, text=True, env=env)
        answer = open(af).read() if os.path.exists(af) else ""
    m = re.search(r"\{.*\}", answer, re.S)
    try:
        flags = json.loads(m.group(0))["flags"] if m else None
    except Exception:
        flags = None
    json.dump({"group": group, "flags": flags, "raw": answer if flags is None else ""}, open(os.path.join(outdir, f"{group}.json"), "w"), indent=1)
    return group, flags

with cf.ThreadPoolExecutor(4) as ex:
    results = list(ex.map(review, sorted(members)))
with open(os.path.join(outdir, "flags.tsv"), "w") as f:
    f.write("path\tcurrent\tproposed\twhy\n")
    n = 0
    for g, flags in results:
        if flags is None:
            print(f"{g}: no parsable answer"); continue
        for fl in flags:
            if fl.get("group") and fl.get("group") != g:
                f.write(f"{fl.get('path')}\t{g}\t{fl.get('group')}\t{fl.get('why','')}\n"); n += 1
print(f"{n} files flagged across {len(results)} groups")
