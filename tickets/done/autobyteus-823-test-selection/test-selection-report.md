# autobyteus-823: Testing takes hours per ticket. Can the team find the complete set of tests, nothing more and nothing less?

For the founder. Investigation only: no test, TESTING.md or skill was changed. The
evidence and the commands are in [investigation-notes.md](investigation-notes.md).

## 1. Short answer

- **Yes, very nearly, for the tests to change and remove.** A test map generated from
  the code, plus four rules, found **98.3%** of the 1,078 test files that the last 25
  tickets actually had to change or delete. It also found **every** stale test in the
  four incidents that led to "run everything" (587, 628, 669 and 673). And it found
  **every** failure in the replayed tickets' whole runs that the ticket itself caused.
- **"Nothing less" is close; "nothing more" needs one more step.** The import map
  alone still selects most of the server tests, because every server E2E test boots
  the whole server. Measuring which code each test actually *runs* (coverage) narrows
  that a lot. For a changed function, about **1 in 5** server E2E tests runs it, against
  **97%** that merely load it.
- **Tests to add cannot come from any map.** They come from the ticket's acceptance
  criteria, which the team already writes. The map only says which existing tests
  are reached.
- **Nothing proves 100% by reasoning alone.** What the map can miss is listed in
  section 4. The safety net I recommend is the whole suites running **in GitHub's
  CI on the ticket branch**, instead of on your Mac, while code review and API/E2E
  work. Nobody waits for it, and it runs before the merge.

## 2. Where the time goes today (last 25 tickets)

| Measure | Result |
| --- | --- |
| API/E2E stage per ticket | mean **3.6 h**, median 3.2 h, longest 10.3 h (732). 808: 9.2 h, 789: 8.4 h |
| Inside test runs, within that stage | mean 2.5 h |
| Whole suites on the Mac, both roles, from the logs kept | mean **≥ 59 min** per ticket, typically 65–140 min on tickets that change server code; turn-failure: 383 min. This is a lower bound: some tickets kept no suite logs |
| Whole-suite wall times on this Mac | server unit ~20 min (13–44), server E2E ~33 min (24–56), web ~15 min (9–53), integration 3–8 min, whole phone probe 35–71 min |
| Red whole runs | **55** red whole runs in 17 of 30 tickets. Each one is investigated, and most were the machine, a test that was already failing, or another ticket's stale test, not the ticket |

What the journals of the last five teams show (808, 789/816, 778/820, 781, 774):

1. **They run everything because the rule says so, not because they lack a plan.**
   On 820 you asked the API/E2E engineer "do we really need to test all of the
   things?". His answer: targeted testing would take 30–50 minutes against
   2.5–3.5 hours, and "the reason I'm currently assigned full suites is that our
   repository's `TESTING.md` explicitly mandates them." On 774 the implementation
   engineer gave the same reason. On 816 the implementation engineer reran the whole
   unit suite when the rule did not require it, because "a test anywhere in the
   server could still expect the old behaviour". That is exactly the uncertainty you
   described: nobody can list the reached tests, so they run them all.
2. **Heavy surfaces run when the change does not reach them.** On 751 the engineer
   later estimated that 45 minutes would have given the same confidence as the
   ~4 hours spent. The whole phone probe (~60 min) and the desktop build and drive
   (~50 min) were not needed. On 820, five selected phone cases took about
   2 minutes against 71 minutes for the whole phone probe.
3. **Time goes into failures that are not the ticket's.** Examples: fixing other
   tickets' stale probes (751, 774), the file-watcher test failing under load (808,
   770), teardown errors (778), the phone case MSP-28 that was already failing, and
   gated suites missing a built package.
4. **Repeat rounds rerun whole suites.** Rounds 2 and 3 often run the same whole
   suites again (774 ran the whole server E2E twice: 27 and 29 minutes).
5. **The suites themselves are slow on this Mac.** In the web suite, about 90% of
   the time goes to setting up the Nuxt environment once per file (1,340 s of setup
   against 94 s of tests). The server unit suite runs one file at a time because all
   files share one test database. The server E2E suite loads 195 gated files only to
   skip them.

## 3. The experiment: can a map find the complete set?

I replayed the last 25 tickets against the code as it was before each one.

| Question | How measured | Result |
| --- | --- | --- |
| Tests to **change or remove** | Every test file each ticket actually modified or deleted (1,078 files) | **98.3%** found by the generated map with four rules. The rules: count type imports too; a test that starts the built server depends on the server; the architecture checks always run; and a map for the web's auto-imports |
| The four incidents behind "run everything" | 587 (10 stale unit tests), 628 (contract package suites), 669 (an integration test pinning a shape), 673 (an E2E case list) | **All found**, even from the code change alone (without the test edits) |
| Failures the whole runs caught | Every failure in the replayed whole runs of 770, 774, 778, 789 and 808 that the ticket itself caused | **All found.** Among them: 778's missing phone icon, a real product bug found only by the whole web run |
| How many tests the map selects ("nothing more") | Share of each suite selected, over the 25 tickets | Only **32% fewer** suite-minutes. Server E2E: 97% of files are still selected, because each test boots the whole server. Web: often 100%, because one shared setup file imports all the message catalogs |
| Narrowing by what each test actually runs | 9 server E2E files run one at a time with coverage | Per changed function, on average **20%** of the E2E tests run it (versus 97% by import). 853 files are run by every test (server start-up); for the other 1,192 files, **8%** on average and **0%** at the median |

What the 1.7% the map missed were: tests reached through test helpers, launchers
or `.js` imports the map did not model yet, a few tests extended to add coverage
(that is "add", decided by the design), and one ticket evidence file. All are
fixable by teaching the map more rules. None was a test that broke silently.

**Your idea of a document describing every test.** The map does what that document
would do, but it is generated from the code, so it cannot go stale or miss a link.
A written description of the ~3,300 test files would be long, would drift with
every ticket, and could not show indirect reach. An example: a change to one shared
file, autobyteus-ts `base-tool.ts`, reaches about 670 unit tests through other files,
and no description would list them. The map can still print a one-line purpose
beside each selected test, so the engineer reads 20 lines instead of 3,300.

## 4. What a map can never see (the honest limit)

- **Changes that are not code imports.** JSON manifests, configuration, prompts and
  copied built files. Rule: such a change selects the tests named for that file or
  folder, and the reviewer checks this.
- **The machine and timing.** Load-sensitive tests such as the file watcher, and
  teardown races.
- **Tests that were already failing, or that another ticket broke.**
- **Code run in a child process** (the built server, Electron, the phone). Coverage
  from inside the test does not see these, so the map falls back to imports, which
  selects them generously.
- **Live providers and real VMs.** These are chosen by the acceptance criteria, as
  today.

So the map is complete for "which existing tests does this change reach". It is
not proof that nothing else fails, which is why a safety net is still needed.

## 5. Options

| | **A. Test map on the Mac** | **B. Test map + whole suites in CI (recommended)** | **C. Make the suites faster** |
| --- | --- | --- | --- |
| What changes | A script lists the tests the change reaches (map + rules). Engineers run that list, plus the tests their acceptance criteria add. No whole suites per ticket | A, plus coverage for server tests. The whole suites run in GitHub Actions on every ticket-branch push, during code review and API/E2E. Delivery merges only on green | No selection change. Nuxt environment set up once per worker, not per file. Server unit split across workers with a database each. Gated E2E files not loaded |
| Expected time saved per ticket | About **⅓ of whole-suite time** on server tickets; most of it on web-only tickets (whole web suite 15 min → 1–7 min). Larger savings come only from the process fixes below | **Whole suites leave the Mac** (≥ 1 h, typically 1–2.5 h across both roles, plus most red-run investigation). Selected runs ~10–25 min. With the process fixes, API/E2E could fall from ~3.6 h toward 1.5–2 h | Whole-suite wall time perhaps halved (web the most). Nothing removed |
| Risk added | The ~1.7% the map misses, plus the section 4 list, reach review undetected. Nothing catches them before merge | Low: CI still runs everything before the merge, so the map's misses are caught. New risks: the suites have never run on Linux and some tests may be Mac-specific, so a pilot is needed. A red CI run means a round trip to the ticket, but the run happens while review continues, so nobody waits for it | None for correctness. Engineering work on test infrastructure; a test may behave differently when it shares its environment |
| Work to adopt | Turn the probe into a repository script; 1 ticket | Script + CI workflow + Linux pilot + coverage map refreshed by CI; 2–3 tickets | 2–3 tickets, each separate |

**Process fixes that apply to any option** (TESTING.md and skill changes, so only
with your agreement):

- Run the phone probe, desktop build and real-stack probes only for cases the
  change reaches. Pick phone cases by the files they drive, as the 820 engineer
  did.
- A failure that is not the ticket's goes to `follow-ups.md` at once, with no fix
  inside the ticket.
- Round 2 and later rerun only what the new commits reach.

## 6. Recommendation

**Option B**, built in this order:

1. The map script (a few days of work, already proven by the replay) and the
   process fixes.
2. The CI pilot: run the four whole suites on GitHub's runners. The repository is
   public, so standard runners cost nothing. Fix whatever is Linux-specific.
3. The coverage map for server E2E and unit tests, refreshed by CI so that it never
   goes stale.

Do C's first item (the web environment set up once per worker) whenever it is
convenient: it is cheap and makes every web run faster.

**Why not A alone:** it leaves no safety net before the merge, which is exactly
what led to "run everything" after 587–673. **Why not C alone:** it makes the
waiting shorter, but the engineers still wait for whole suites they do not need.

## 7. Your decision

1. **Which option?** I recommend B.
2. **May the CI pilot use GitHub Actions on this public repository?** It costs
   nothing, but it is a new outside service running the tests.
3. **May TESTING.md and the role skills change** to "run the map's list plus the
   acceptance tests; the whole suites run in CI", once the pilot is green?

Once you choose, I will write the requirements and design for the first ticket.

---

## 8. Update after your decision: the test catalog (built and tested)

You chose a test library kept like a librarian keeps one: tests organized in feature
groups, one catalog describing the groups, and the engineers picking groups by reasoning
from the ticket. CI is out; everything stays local. I built it as a list (no file moved yet)
and tested it blind on past tickets.

**What exists now** (`catalog/` in this ticket):
- Every one of the 3,456 test files is in one of **63 feature groups** plus `others`.
- The catalog text is **38 KB (about 9,500 tokens)**. Each group has what it proves, its code
  and when a ticket needs it. A list at the top covers the ten kinds of change that reach
  other features.
- A model reviewed every group as a librarian; 154 of its 175 corrections were accepted.

**The blind test.** A model saw only the catalog and each ticket's requirements and design,
with every line naming a test removed, and picked the groups.

| Tickets | Tests to change or remove, inside the picked groups | New tests, inside the picked groups | Tests run (median) |
| --- | --- | --- | --- |
| 24 recent tickets + the 4 incidents (used to tune the catalog) | 94.4%; with two engineers picking: **94.6%** | 100% | 26–29% |
| The 4 incidents (587, 628, 669, 673) | **4 of 4, every stale test** | — | — |
| 17 older tickets, never used for tuning | with two engineers picking: **94.4%** | 98% | 21–25% |

**The search step adds more.** Searching the tests for the names a change removes found 20
of the remaining misses (almost all of 774's removed Applications switch). Catalog, two
pickers and the search together: **about 96–97%** (an estimate, from the two measurements).

**What is left, and how it closes:**
- Tests that hand-build the whole server services object break for every ticket that adds a
  service (three tests, in 774, 732 and applications-catalog). Fix: one shared builder.
- Tests in the wrong folder or group. Fix: the moves below; every miss found later is a
  catalog correction, made in that ticket.
- A few genuine reaches the reasoning missed (startup migrations in 789, a stop button in
  turn-failure). The code reviewer's check against the diff catches these.

**The reorganization.** 569 of 637 test folders already hold one group. **653 files (19%)**
move, mostly from six catch-all folders (`stores/__tests__`, the browser probes,
`tests/e2e/runtime`, `utils/__tests__`, `composables/__tests__`, `unit/api/rest`). The list is
`catalog/move-list.tsv`.

**Cost of the experiment:** about 200 model calls through the test vault, roughly $15.

## 9. Proposed next Tasks (after your approval)

1. **Move the tests into their groups**, area by area (server catch-alls; web stores, composables
   and utils; browser probes and their scripts; the rest), with renames where a name misleads.
2. **The catalog in the repository** (`TEST-CATALOG.md`) with a check that fails when a test is in
   no group or a folder mixes groups; you read the group descriptions.
3. **Shared test builders** for the hand-built services objects.
4. **TESTING.md and the role skills**: the planning procedure and the librarian duty
   ([testing-md-proposal.md](testing-md-proposal.md)), with your approval of the wording.
