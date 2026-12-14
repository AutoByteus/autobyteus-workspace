"""After merging the website's main (SR-003, CR-001): re-apply the branch's wording edits to the lines main changed
(they were resolved to main's side), and name the Apps-page folder. Each replacement must match once."""
import sys

from docs_common import edit

repo = sys.argv[1]
edit(repo, "TESTING.md", [
    ("| Unit (`tests/server/`, `tests/app/`) |", "| Unit (`tests/server/`, `tests/app/`, `tests/others/`) |"),
    ("arrival and cap, size range, `aria-hidden`) | `env -u DATABASE_URL yarn test` |",
     "arrival and cap, size range, `aria-hidden`); the test catalog's check (`TEST-CATALOG.md`) | `env -u DATABASE_URL yarn test` |"),
    ("It does not include `tests/server/`, `tests/app/`, `tests/built/` or `tests/browser/`",
     "It does not include `tests/server/`, `tests/app/`, `tests/others/`, `tests/built/` or `tests/browser/`"),
    ("the application listing (`tests/server/applications/`:", "the application listing (`tests/server/apps-page/`:"),
])
edit(repo, "DESIGN.md", [
    ("  - `tests/server/applications/`, `tests/built/apps-page/applications.test.ts`",
     "  - `tests/server/apps-page/`, `tests/built/apps-page/applications.test.ts`"),
])
edit(repo, "README.md", [
    ("├── tests/                   # Unit tests (server/, app/), built-server tests (built/) and browser tests (browser/)",
     "├── tests/                   # Tests by layer, then group (TEST-CATALOG.md): unit (server/, app/, others/), built-server (built/), browser (browser/)"),
])
