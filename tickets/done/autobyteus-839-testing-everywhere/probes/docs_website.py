"""The website's document edits (design Change Sequence step 4; Appendices A and B; the website rows of the inventory).
The moved file paths were replaced before by replace_old_paths.py. Each replacement must match once."""
import sys

from docs_common import EXPAND, choosing_the_path, edit

repo = sys.argv[1]

WHAT_RUNS = """- Every change: `yarn typecheck`, `env -u DATABASE_URL yarn test`, `yarn build` and `yarn test:built`, whole
  (about a minute together). Picking groups still decides which tests the ticket changes, adds or removes. The
  output validators and the Docker, Nginx, speed and memory checks keep their own rules ([Test Layers](#test-layers),
  [Fresh-Start Build](#fresh-start-build), [Choosing The Layer](#choosing-the-layer)).
- By picked group: the browser layer (about 26 minutes whole). Run the picked groups' folders under `tests/browser/`:
  `env -u DATABASE_URL yarn test:browser tests/browser/<group>/ …`. A change with no picked group that has a browser
  folder runs none.
- Whole: the whole browser layer once per release candidate, on the commit to tag, before the tag (`RELEASE.md`,
  "Checks Before Tagging"), and for a stated reason ("After A Merge And Whole Suites").

"""

AFTER_A_MERGE = """## After A Merge And Whole Suites

After a merge: the every-change layers above ([What Runs](#what-runs)). The picked groups bound what reruns of the
browser layer (the team's reuse rule). The whole browser layer runs once per release candidate.

""" + EXPAND + "\n"

common = choosing_the_path(
    "a route, a status code, a setting or environment key, a data attribute, an exported function or component, a CSS class a browser test reads",
    "tests/others/test-catalog.test.ts", "`env -u DATABASE_URL yarn test`")

edit(repo, "TESTING.md", [
    ("| Unit (`tests/server/`, `tests/app/`) |", "| Unit (`tests/server/`, `tests/app/`, `tests/others/`) |"),
    ("arrival and cap, size range, `aria-hidden`) | `env -u DATABASE_URL yarn test` |",
     "arrival and cap, size range, `aria-hidden`); the test catalog's check (`TEST-CATALOG.md`) | `env -u DATABASE_URL yarn test` |"),
    ("It does not include `tests/server/`, `tests/app/`, `tests/built/` or `tests/browser/`",
     "It does not include `tests/server/`, `tests/app/`, `tests/others/`, `tests/built/` or `tests/browser/`"),
    ("built-server tests (plus the browser tests where the change is visible). A\n",
     "built-server tests (plus the picked groups' browser folders where the change is\nvisible, [What Runs](#what-runs)). A\n"),
    ("  The server half of the rule is durable in `tests/server/auth/` and\n",
     "  The server half of the rule is durable in `tests/server/admin-auth/` and\n"),
    ("## Choosing The Layer\n", common + WHAT_RUNS + "## Choosing The Layer\n"),
    ("\n## Rules\n", "\n" + AFTER_A_MERGE + "## Rules\n"),
])
edit(repo, "DESIGN.md", [(
    "Server and admin-utility logic has unit tests in `tests/server/` and `tests/app/` (`yarn test`);",
    "Server and admin-utility logic has unit tests in `tests/server/` and `tests/app/`, and `tests/others/` holds the test catalog's check (`yarn test`);"),
    ("`yarn typecheck` covers both sides. A change to a checked page updates its check in the same change.",
     "`yarn typecheck` covers both sides. Every test sits in its feature group's folder inside its layer folder (`tests/<layer>/<group>/`, `TEST-CATALOG.md`). A change to a checked page updates its check in the same change."),
])
edit(repo, "README.md", [
    ("├── tests/                   # Unit tests (server/, app/) and built-server tests (built/)",
     "├── tests/                   # Tests by layer, then group (TEST-CATALOG.md): unit (server/, app/, others/), built-server (built/), browser (browser/)"),
    ("| `yarn test` | Unit tests (`tests/server/`, `tests/app/`; the article tests use a temporary SQLite file) |",
     "| `yarn test` | Unit tests and the test catalog's check (`tests/server/`, `tests/app/`, `tests/others/`; the article tests use a temporary SQLite file) |"),
])
edit(repo, "RELEASE.md", [(
    "- Everything else (unit, type, built-server, browser, validators, the\n  fresh-start image build) is run before delivery as `TESTING.md` describes.\n",
    "- Everything else (unit, type, built-server, browser, validators, the\n  fresh-start image build) is run before delivery as `TESTING.md` describes,\n  and the whole browser layer once on the commit to tag (`TESTING.md`, \"After\n  A Merge And Whole Suites\").\n")])
