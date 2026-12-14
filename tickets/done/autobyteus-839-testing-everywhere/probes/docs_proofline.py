"""Proofline's TESTING.md edits (design Change Sequence step 4; Appendices A and B). The moved paths were replaced
before by replace_old_paths.py. Each replacement must match once."""
import sys

from docs_common import EXPAND, choosing_the_path, edit

repo = sys.argv[1]

WHAT_RUNS = """- Every change: `npm test`, whole (about 20 s; every group's `test/<group>/` and `others`). Picking groups still
  decides which tests the ticket changes, adds or removes.
- By picked group:
  - the live suite: `PROOFLINE_LIVE=1 PROOFLINE_LIVE_URL=<page URL> node --test "test/live/<group>/**/*.test.js"` for a
    picked group with a `test/live/` folder, when the change needs a real model ([Choosing The Layer](#choosing-the-layer));
  - the node journey: when the picked groups include `page`, `package` or `model-and-settings` (what only a node
    proves: the setup page, the vault, install from a file, the isolation frame, a restart);
  - the link journey: when `page` is picked and the change reaches how a source or citation link opens.

  The two journeys are not catalog tests: they live with their tickets ([Node Validation](#node-validation)).
- Whole: the node journey and the live suite once per release candidate, and for a stated reason ("After A Merge And
  Whole Suites").

"""

common = choosing_the_path("an event type, an error code, a command or query id, a setting id, an exported function, a page element id",
                           "test/others/test-catalog.test.js", "`npm test` and CI")

edit(repo, "TESTING.md", [
    ("| `npm test` (node:test, `test/*.test.js`) |", "| `npm test` (node:test, `test/<group>/*.test.js`) |"),
    ("## Choosing The Layer\n", common + WHAT_RUNS + "## Choosing The Layer\n"),
    ("- After the base branch is merged: `npm test`, `npm run build` and `validate` (cheap, offline); the node journey reruns only when the package, `application.json`, `src/backend/`, `src/page/` or `src/shared/` changed, or when `@autobyteus/application-*` or the engine release changed.\n",
     "- After the base branch is merged: `npm test`, `npm run build` and `validate` (cheap, offline); the node journey reruns only when the incoming change reaches a picked group that selects it ([What Runs](#what-runs)), or when `@autobyteus/application-*` or the engine release changed.\n"),
    ("the gated live suite once per release candidate against an instance whose owner has set the key.\n\n## Rules\n",
     "the gated live suite once per release candidate against an instance whose owner has set the key.\n\n" + EXPAND + "\n## Rules\n"),
])
