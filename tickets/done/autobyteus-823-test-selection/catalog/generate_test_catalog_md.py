"""Write the first TEST-CATALOG.md (autobyteus-823, design sequence step 2). Kept as evidence only: from then on the
catalog is edited by hand.

usage: python3 -I generate_test_catalog_md.py <folder-lines.tsv> <out TEST-CATALOG.md>
Reads the groups (GROUPS, CROSS_CUTTING, code_areas) from test_catalog.py and the folder lines from folder-lines.tsv,
adds the line of the catalog's own tool (`scripts/test-catalog/`, group `others`) and writes the Contract 1 format.
"""
import sys, os, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from test_catalog import GROUPS, CROSS_CUTTING, code_areas

lines_path, out = sys.argv[1], sys.argv[2]
folders = collections.defaultdict(list)
for row in open(lines_path).read().splitlines()[1:]:
    path, group = row.split("\t")
    folders[group].append(path)
folders["others"].append("scripts/test-catalog/")
unknown = set(folders) - set(GROUPS)
assert not unknown, f"lines of undefined groups: {sorted(unknown)}"

HOW_TO = """# Test Catalog

Every test of this repository belongs to one group below. A group is one product feature; its folders hold only its
tests. `others` holds the checks that read the whole code base and runs on every ticket. TESTING.md ("Choosing the
path", "Using the test catalog") says how a ticket uses this catalog and where each role records its plan.

## How to use

- **Pick groups.** Read the ticket's requirements and design, then this catalog. Pick every group whose feature the
  change touches, and every group that "Changes that reach other features" names for this kind of change. Then search
  all tests for every name the change removes or renames and every changed owner; a test the search finds is a
  candidate whatever its group.
- **List and run their tests.** `pnpm test-catalog:files <group>...` prints each picked group's test files under their
  layer key; TESTING.md "Test layers" gives the command of each key.
- **Keep it true.** `pnpm check:test-catalog` (seconds) refuses a test file that no folder line covers, and every
  malformed line or group. A new test goes into its group's folder, with a name that says what it proves; a new feature
  gets a new group in the same ticket.

**A test file** is any of these, outside `tickets/` and any `/tickets/` folder: a `*.test.*` or `*.spec.*` file
(`js`, `jsx`, `ts`, `tsx`, `mjs`, `mts`); a `.mjs` under `autobyteus-web/tests/e2e/` outside `fixtures/` and
`helpers/` (a browser probe or a phone case module); a `test_*.py`; a `*_test.go`.

**The format** of each group, under `## Groups`:

```markdown
### `<id>`: <title>
- Proves: <what its tests prove>
- Needed when: <which changes need it>
- Code: <where the feature's code lives>
- Folders:
  - `<repository-relative folder>/`
```

- A group id holds only `a-z`, `0-9` and `-`, and is unique. Every group has at least one folder line.
- A folder line names an existing folder, ending in `/`, and covers every test file under it, sub-folders included. All
  of those tests belong to its group, and it covers at least one.
- **Lines never nest.** A folder whose sub-folders hold tests of different groups gets no line and keeps no test file of
  its own: its tests sit in one sub-folder per group (`<folder>/<group>/`). A test added straight into such a folder
  is refused by the check; move it into its group's sub-folder, or into a folder with a line.

"""


def code(group):
    items = code_areas(group)
    return "; ".join(f"`{i}`" if " " not in i else i for i in items) or "see its folders"


with open(out, "w") as f:
    f.write(HOW_TO)
    f.write(CROSS_CUTTING.rstrip("\n") + "\n\n## Groups\n")
    for g, (title, proves, when) in GROUPS.items():
        f.write(f"\n### `{g}`: {title}\n- Proves: {proves}\n- Needed when: {when}\n- Code: {code(g)}\n- Folders:\n")
        for p in sorted(folders[g]):
            f.write(f"  - `{p}`\n")
print(f"{len(GROUPS)} groups; {sum(len(v) for v in folders.values())} folder lines; wrote {out}")
