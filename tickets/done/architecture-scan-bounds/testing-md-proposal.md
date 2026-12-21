# Proposed TESTING.md wording · autobyteus-144 (not applied)

The Task asked for this: "When the fix is done, send me the exact proposed wording and I take it to the user." TESTING.md changes only with the user's yes on the exact wording.

**Where:** TESTING.md, `## Rules`, Rule 12. Insert it right after the sentence "A `beforeAll` that loads something heavy (a Monaco import) gets its own hook timeout, not the default 10 s." That sentence is the same kind of rule: heavy work gets its own named limit, and Rule 12 ends with "a failure that only a slow machine causes is the test's to fix".

**Sentence to insert (exact):**

> A case that reads a whole source tree synchronously (an architecture test over a package's `src` or `tests`, the web app or the repository) takes `WHOLE_TREE_SCAN_TIMEOUT_MS` from `autobyteus-server-ts/tests/helpers/whole-tree-scan-timeout.ts` as its timeout, not the default 5 s: its work grows with the repository and slows with the machine's load.

**Why:** the same timeout was found in four rounds (autobyteus-108, 111, 137 and 142). Each time one case was fixed on its own, in a different local form. The constant now exists, and the rule tells the next author of such a case to use it.
