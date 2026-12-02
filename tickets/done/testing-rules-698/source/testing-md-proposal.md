# TESTING.md and RELEASE.md proposal, and the decisions (autobyteus-691)

A project rule changes only with your agreement. Below: what changes and why, my recommendation on each open decision, and what I left out. The exact text is in `testing-md/`:

- `TESTING.proposed.md` (full file) and `TESTING.proposed.diff`, against `origin/personal` `9c8ed2856e`;
- `RELEASE.proposed.md` and `RELEASE.proposed.diff` (one bullet).

On your approval, the Software Engineering Team applies each as one `docs(testing): …` / `docs(release): …` commit. TESTING.md grows from 600 to 685 lines.

The team's own part (how every role reuses results, and the merge practice) is in the agents PR, `shared/reusing-test-results.md`. TESTING.md keeps what is specific to this repository: the commands, the cheap gates, which changes alter how a layer runs, and where whole suites run.

## The idea in one paragraph

A test result belongs to the commit it ran on and the code it exercised, and stays true until a change reaches that code. Every stage already writes its results down (implementation's Checks Run, the validation report's cases, the delivery report), and on an unchanged tree the next stage reuses them (93 of 112 tickets since 11-10). The waste is after a merge:
- TESTING.md's step 4 says "rerun everything when a shared foundation changed", and a refresh brings in a foundation file three times in four;
- delivery's skill says "rerun at least one check";
- API/E2E compares its old commit with the merged one, which lists every incoming file.

So every stage that receives a merged tree reruns broadly, and those reruns found only failures already on the base. The rule now: both sides were already tested, so rerun only where they meet. That means the cheap gates, the files both sides changed, the ticket's tests the base changed, the incoming tests of the ticket's code, and lists both sides add to. Whatever stage merges records that plan once, and the others reuse it.

## Changes

| # | Where | Change | Why |
| --- | --- | --- | --- |
| T1 | TESTING.md, Rerun by impact | Two cases. **Own changes** as today. **After a base refresh**: list own, incoming and both; rerun the cheap gates, the tests of *both*, the ticket's tests that exercise an incoming file, the incoming tests of the ticket's files, and lists both sides add to. When the incoming change alters how a layer runs (lockfile, setup and shared helpers, tsconfig/vitest/Nuxt config, schema or migrations), rerun all of the ticket's own tests in that layer, not every suite. Everything else stands, whole-suite results included. The merging stage records the plan; later stages reuse it. | 74 refresh merges with changes on both sides: median 1 file in both; the old step 4 fired on 74%. Defects found after merges came from the cheap gates (typecheck, duplicate case IDs), the ticket's own tests the base changed, and incoming tests of own code. Broad reruns found base reds only. `vitest --changed` selects nearly every test here after a refresh. |
| T2 | TESTING.md, new section "Cheap gates and whole suites" | The cheap gates by name. **Whole suites run once per ticket**, on the ticket's own change before delivery, by what it changed (a table), plus the whole suites a row of "Choosing the path" requires; reused after merges; rerun only when a later change alters how the layer runs. | Whole server unit ran 150, 34 and 22 times at implementation, API/E2E and delivery; most later runs repeated an earlier one. The own-change misses that whole suites caught late (four tickets) are caught by the same suites run once, on the ticket's change. |
| T3 | TESTING.md, Fresh-start build | Not a build input on its own: a `package.json` change limited to `test:*` lines. A shrinking `typecheck-baseline.json` needs only the typecheck gate on a fresh clone. | 544; delivery's 685 proposal 2. |
| T4 | TESTING.md, "One heavy run at a time" → **Machine load** | One heavy run of yours at a time; web suites `--maxWorkers=2`; when load > 20 or two heavy runs are going, run a narrower check or other work and come back. **Never a wait loop.** Never generate load. | 2026-12-01: about 15 wait loops, the longest 189 min. The load came from many workers per run. Makes the PM's corrected global rule a project rule. |
| T5 | TESTING.md, Clean environment elsewhere | `env -i` with an allowlist for every E2E, live suite or probe that starts a server; no single-variable unsets. | 623 (a test server reached the live database). The guard code stays 623's. |
| T6 | TESTING.md, Build outputs | A contract source change also runs that package's own suite. | Those suites broke in one ticket and nobody ran them until delivery. |
| T7 | TESTING.md, Rule 9 | A whole-suite or whole-probe failure no ticket caused is reported the same day as an urgent item, and later reports name it. The team's route now sends urgent follow-ups at once (agents PR). | Two phone cases stayed red six days and hid the regression 684 fixed. |
| T8 | TESTING.md, Rules 11 and 12 | The two rules numbered 11 become 11 (PowerShell launcher, older) and 12 (assert what the product defines), with the receiver sentence added to 12. | Duplicate number; delivery's 685 proposal 1. |
| R1 | RELEASE.md, "delivery audits; it does not redo" | After new base commits, delivery runs the merge's rerun plan, not "one relevant check and both typechecks". The audit rule itself is unchanged. | Keeps your 11-06 rule; points it to T1. |

## Decisions (my recommendation first)

1. **466: who runs the whole server E2E suite, and when?** **Once per ticket that changed server, `autobyteus-ts` or contract source, by API/E2E on the ticket's own change, in the background (T2).** After that, merges reuse it by the plan, and delivery does not rerun it (RELEASE.md's audit rule).
   - Not at every stage, as now.
   - Not once per ticket at delivery on the merged head, which I proposed before. It contradicts the audit rule you agreed. It also lengthens delivery, and the base moves again meanwhile (one ticket refreshed five times).
   - Not before tagging only. RELEASE.md says the pre-tag checks run no suite, and a red found there is far from its cause: in one case a ticket broke a test, and only the next ticket's run caught it.
2. **544: should a test-script-only `package.json` change skip the fresh-start build?** **Yes** (T3): no release job runs `test:*` scripts, and the typechecks still run.
3. **Rule 11 (merged without your recorded approval): keep it?** **Keep it**, renumbered 12, with the receiver sentence (T8). Asserting the order the product defines, and waiting for what an assertion reads, are sound. "A failure only a slow machine causes is the test's to fix" is what T4 relies on.
4. **Delivery's three 685 proposals:**
   - (1) the receiver check: **yes**, in Rule 12;
   - (2) a shrinking baseline needs only the typecheck gate: **yes**, T3;
   - (3) a vault without a key makes live suites fail: **no rule change**. TESTING.md already says a missing key is a skip; the suites break it, so it is a test fix.
5. **`env -i` for every server a test starts:** **yes**, T5.
6. **The red-case rule (a red no ticket caused is handled at once):** **yes**:
   - T7 in Rule 9;
   - the team's urgent follow-ups: a test that also fails on the base is urgent, and the Solution Designer sends it at once.

## Tooling

Not needed for the rule. One small optional script would help: it prints a merge's own, incoming and both sets, and flags incoming paths from T1's list of layer-changing paths. It saves minutes per refresh and makes the plan identical across stages; worth adding if refreshes stay frequent. Not `vitest --changed/related` as the selector: after a refresh here it selects nearly every test.

## Not changed

- The routes stay, apart from one rule added to the four existing role → Solution Designer routes for urgent follow-ups. A conflict resolution still returns through review and API/E2E. With the plan, each stage there reruns only its own checks the resolution reached, so the round is short.
- The roles' private notes (for example, the reviewer's "run the full test script of every package the diff touches"). Their owners align them after the PR is merged.

## Addendum (2026-12-02, the PM's question): a red no ticket caused

The proposal relies on "the base was tested by the tickets that delivered it". A commit that lands on personal outside a ticket breaks that assumption. Example: the release bump d5f28a19c2 wrote `released-migration-order.json` and left the registry-order test red until a later run found it by chance.

Suggested fixes, for the founder:
- the release step that writes that file runs the registry-order tests (seconds; one targeted test, not a suite);
- in "Rerun by impact" for a base refresh, incoming commits that no ticket validated (release bumps, direct fixes) get the tests of the files they change.

Founder, 2026-12-02: commits that reach personal without a ticket are fine as they are. Neither fix above is needed, and PR #219 stays unchanged. But when such a commit makes something fail, the failure gets its own ticket. That is the red-case path already in the proposal: T7 in Rule 9, and the team's urgent follow-up, which the Solution Designer sends at once so it becomes a Task.

## Before applying (PM, 2026-12-02)

autobyteus-623 adds a new TESTING.md bullet under the Docker-launcher test rows. It starts "The public Docker launcher reaches every node on the machine" and reaches personal through the 623 branch. When the founder decides, rebase `testing-md/TESTING.proposed.diff` on the then-current personal and keep that bullet intact. First check `git diff -- TESTING.md` in the superrepo checkout for uncommitted changes.
