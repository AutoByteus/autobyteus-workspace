# Proposal: TMPDIR wording for TESTING.md (for the one founder question at the end of autobyteus-725)

Author: implementation engineer, Round B, 2026-12-03. A proposal only. No rule file is changed in this round (DEC-B1).
`TESTING.md` is owned and changed by its owner after the founder decides.

## Why

On macOS the default `TMPDIR` (`/var/folders/...`) is a symlink to `/private/var/folders/...`. A test whose temp folder
reaches a product check that compares real paths fails there and passes with a resolved `TMPDIR`. That happened with 27
cases of `scripts/desktop-package/desktop-trust-provision.test.mjs` and 2 subtests of
`scripts/tests/test_desktop_release_clean_image_step.py` (FU-721-01/02). Round B fixed both in the tests: each resolves its
own temp folder at creation (B2a). TESTING.md already gives this rule for a temp `HOME` (L335-337), but not for a test's
own temp folders, and it doesn't name the release-script test commands.

## Proposed wording (exact text)

1. In "Environments, credentials and data", right after the sentence that ends "...the terminal e2e compares the shell's
   `$PWD` with `HOME`." (L337), add:

   > The same holds for a test's own temp folders: a test whose temp folder reaches a check that compares real paths
   > resolves it once when it creates it (`realpathSync(mkdtempSync(…))` in Node, `os.path.realpath(tempfile.mkdtemp(…))`
   > in Python), so it passes with the default `TMPDIR`. Don't rely on the caller resolving `TMPDIR`.

2. In "Test layers", add a row after "Server Docker Release workflow steps" (L45):

   > | Release scripts (desktop) | The desktop trust/signing scripts and the desktop release workflow's clean-image and server-package steps, against fakes (`gh`, `docker`, `sleep`); no network, no keys | `node --test scripts/desktop-package/*.test.mjs` and `python3 -m unittest discover -s scripts/tests -p 'test_desktop_release*.py'`, with the default `TMPDIR` |

## Option not recommended

Naming a resolved `TMPDIR` in the commands (`TMPDIR="$(cd "$TMPDIR" && pwd -P)/" …`) would also turn them green. But it
puts the fix on every caller and hides the next test that forgets it. Since B2a, the default `TMPDIR` works.
