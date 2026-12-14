"""Lead Radar's document edits (design Change Sequence step 4; Appendices A and B). Each replacement must match once."""
import sys

repo = sys.argv[1]


def edit(name, pairs):
    path = f"{repo}/{name}"
    s = open(path, encoding="utf-8").read()
    for old, new in pairs:
        n = s.count(old)
        if n != 1:
            sys.exit(f"{name}: expected 1 match, found {n}: {old[:80]!r}")
        s = s.replace(old, new)
    open(path, "w", encoding="utf-8").write(s)
    print(f"{name}: {len(pairs)} edit(s)")


CHOOSING_THE_PATH = """## Choosing The Path

**Investigate the full impact. Run the tests that prove it.** This applies from the
first round, not just to reruns. A folder name or a count of changed files is not a
test plan.

1. Compare the ticket with its base. Include added, modified, renamed and deleted
   files, configuration, schemas, fixtures and build inputs. Identify the behavior
   that changed, what disappeared and what must still work.
2. Trace each affected path from its entry point through shared code to callers,
   consumers and stored or displayed results. Search tests across layers, including
   gated tests, for the old and new behavior, not just filenames or imports. Inspect
   what each candidate drives and asserts. A changed-file filter is a starting point
   only.
3. Record the decisions in the ticket's coverage investigation before running tests.
   For each affected behavior and acceptance criterion, name the test file or case,
   the boundary it proves and the reason to **keep**, **update**, **add**, **replace**
   or **remove** coverage. Remove a test only when its guarantee is obsolete or
   covered elsewhere. For a bug fix, show the test catches the original failure
   where feasible. Where no test exists, add a regression test or explain how
   the gap will be checked. Group unaffected areas by why they are out of scope.
4. Check the map for gaps: include relevant refusals, recovery, persisted state and
   unchanged callers. Run the smallest set that directly proves those guarantees.
   Add a higher layer where the lower layer stops short of the real boundary.
   Record the selected commands, results, reused evidence and remaining gaps. A test
   not run is not a pass. Revisit the map if a failure reveals a dependency you missed.

For example, a changed request field calls for checking its producers, validation,
consumers and affected clients, including a caller that omits an optional field.
It does not by itself require every unrelated server or browser journey.

### Using The Test Catalog

Every test belongs to one group of the [test catalog](TEST-CATALOG.md). A group is one
feature; its folders hold only its tests. `others` holds the checks that read the whole
repository; it runs on every ticket. The catalog is the map for steps 2 and 3 above:

- **Step 2, find the tests.** Read the ticket's requirements and design, then the catalog. Pick
  every group whose feature the change touches, and every group that the catalog's "Changes that
  reach other features" names for this kind of change. Then search all tests, gated files
  included, for every name the change removes or renames ({names}) and every changed owner.
  Every test the search finds is a candidate, whatever its group.
- **Step 3, record the decisions.** The groups not picked are the unaffected areas, each with its
  one-line reason. For the picked groups' tests and the search's hits, decide keep, update, add,
  replace or remove as step 3 says; a new test goes into its group's folder. A group's folder
  lines are its test files; the layer folder at the start of each path gives its command
  ([Test Layers](#test-layers)).
- **Where the record goes.** The implementation engineer writes it in the implementation handoff's
  "Test Impact Plan" before changing code. The API/E2E engineer picks the groups again on its own
  and records them in its coverage investigation's "Independent Group Pick" before it reads the
  handoff's plan, then works from the union. The code reviewer compares the picked groups with the
  diff: a test the ticket changed outside them means the plan or the catalog was wrong; fix the
  plan, and correct the catalog in the same ticket.

**What this can miss.** The catalog and the search find the tests a change reaches through a
feature or a name. They do not find a failure caused by the environment, a failure already on the
base, or a link no name or feature shows (shared data, timing, configuration): step 4's gap check
and "Expand only for a stated reason" stay for those.

### Keeping The Catalog True

The implementation engineer and the API/E2E engineer are the librarians of every test they add,
change or move; the code reviewer checks their work.

- A new test goes into its group's folder, with a name that says what it proves. A test that
  proves another group's feature moves to that group's folder.
- A new feature gets a new group in the same ticket: a folder and a catalog entry (title, what it
  proves, when it is needed, where its code lives, its folders).
- A folder line covers a folder whose tests are all one group; lines never nest. A test file in a
  folder no line covers is refused by the catalog's check (`{check}`, which {command} runs), so a
  librarian adds the test to a group's folder or adds a line.
- When a group's description no longer matches what its tests prove, correct it in the ticket
  that noticed.

### What Runs

"""

EXPAND = """**Expand only for a stated reason.** Run a whole suite when the impact spans that
suite, when investigation cannot reliably bound it (for example a shared test
bootstrap), or when a required gate explicitly calls for it. Record why a narrower
selection is insufficient and which layer needs the wider run. A change to one
layer does not automatically require every suite in another.
"""

WHAT_RUNS = """- Every change: typecheck and `npm test`, whole (seconds; every unit group and `others`). Picking groups still
  decides which tests the ticket changes, adds or removes.
- By picked group: the real-node suites. For each picked group with a folder under `tests/e2e/`, run that folder whole:
  `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<built autobyteus-server-ts> npx vitest run tests/e2e/<group>/ --no-watch`
  (with `AUTOBYTEUS_WEB_DIR` for `page`). A suite runs whole, never filtered with `-t` (Rules).
- Whole: every real-node suite once per release candidate, against a server built from the AutoByteus branch the
  release targets, and for a stated reason ("After A Merge And Whole Suites").

"""

common = CHOOSING_THE_PATH.replace("{names}", "a tool name, a setting key, a failure kind, a status, a column, an exported function").replace(
    "{check}", "tests/others/test-catalog.test.ts").replace("{command}", "`npm test` and CI")

edit("TESTING.md", [
    ("| Unit tests (`tests/*.test.ts`) |", "| Unit tests (`tests/<group>/*.test.ts`) |"),
    ("(CI runs it; `tests/secret-gate.test.ts` tests the gate itself)", "(CI runs it; `tests/others/secret-gate.test.ts` tests the gate itself)"),
    ("| Real-node suite (`tests/e2e/lead-radar.e2e.test.ts`) |", "| Real-node suite (`tests/e2e/real-node/lead-radar.e2e.test.ts`) |"),
    ("npx vitest run tests/e2e/lead-radar.e2e.test.ts --no-watch` |", "npx vitest run tests/e2e/real-node/lead-radar.e2e.test.ts --no-watch` |"),
    ("| Browser suite (`tests/e2e/lead-radar.ui.e2e.test.ts`) |", "| Browser suite (`tests/e2e/page/lead-radar.ui.e2e.test.ts`) |"),
    ("and `tests/e2e/lead-radar.ui.e2e.test.ts` (skipped without `AUTOBYTEUS_WEB_DIR`) |", "and `tests/e2e/page/lead-radar.ui.e2e.test.ts` (skipped without `AUTOBYTEUS_WEB_DIR`) |"),
    ("## Choosing The Layer\n", common + WHAT_RUNS + "## Choosing The Layer\n"),
    ("""After every merge: typecheck, `npm test`, `npm run build`, `npm run package:release`. The real-node suite runs once
per release candidate and for any change under `src/backend/` or `application.json`, against a server built from the
AutoByteus branch the release targets.
""", """After every merge: typecheck, `npm test`, `npm run build`, `npm run package:release`. The real-node suites run once
per release candidate, against a server built from the AutoByteus branch the release targets, and for a change by its
picked groups ([What Runs](#what-runs)).

""" + EXPAND),
    ("Two halves prove it: `tests/busy-database.test.ts` runs in CI", "Two halves prove it: `tests/database/busy-database.test.ts` runs in CI"),
])
edit("DESIGN.md", [("so a new tool goes in both (`tests/manifest.test.ts`", "so a new tool goes in both (`tests/agent/manifest.test.ts`")])
edit("RELEASE.md", [(
    "reports three `generic-api-key` hits on synthetic test-fixture constants (`tests/secret-gate.test.ts`, `tests/support/fake-app-context.ts`, `tests/tavily.test.ts`); read each finding's line before treating a new hit as the same.",
    "reports three `generic-api-key` hits on synthetic test-fixture constants, at the paths they were committed at (`tests/secret-gate.test.ts`, `tests/support/fake-app-context.ts`, `tests/tavily.test.ts`; the two test files are now `tests/others/secret-gate.test.ts` and `tests/tavily/tavily.test.ts`); read each finding's line before treating a new hit as the same.")])
