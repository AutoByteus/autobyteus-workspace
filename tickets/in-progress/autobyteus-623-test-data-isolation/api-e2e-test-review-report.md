# API/E2E Test Review Report — autobyteus-623

## Review Meta

- Review round: 1. Trigger: API/E2E round 1 (API-REV-001) **Pass**, 95%, on code a28445e787; API/E2E commit f1f229d24d.
- Context:
  - `requirements-doc.md` (SR-004 for the reviewed code; SR-005/SR-006 add REQ-013/014, not yet implemented);
  - `design-spec.md`;
  - `implementation-revision-record.md` (IR-003, IR-004);
  - original code review `code-review-report.md` (CRR-003, CRR-004);
  - `code-review-revision-record.md`;
  - Current Code Review Revision ID: `CRR-005`;
  - coverage investigation and execution report as delivered;
  - TESTING.md (the worktree holds an uncommitted REQ-013 rule; not reviewed here).
- Large / High, unchanged.

## Changed durable test code

| File | Result | Notes |
| --- | --- | --- |
| `autobyteus-web/tests/e2e/electron-launch-profile-probe.mjs` (f1f229d24d) | **Pass** | E2E-PKG-001 asserted the pre-623 rule ("Electron main still receives the caller environment"), which REQ-004 made untrue. That is stale test code, correctly rewritten: `expectedMarkers` keeps only a baseline name (`CODEX_HOME`), and `mainDroppedKeys` (every caller sentinel outside the baseline: provider keys, `AUTOBYTEUS_*` data and settings, `DB_NAME`, `APP_ENV`) is asserted absent from the prepared environment, the running main (`mainProcessSnapshot.droppedPresent`) and each parallel main. I checked that no sentinel is a baseline name (`isolatedBaselineEnv.json`), so the assertion cannot reject a value that is supposed to pass. Red with fb5ee68322's `launchEnvironment.mjs` (10 leaked keys named, `electron-isolation-mutation.log`), green on the change (E2E-PKG-001…005). Together with CR-002's backend assertions, the probe now covers REQ-004 and REQ-010 at the packaged-app level. |

- Ticket-folder probes and scripts (`evidence/api-e2e/…`, the Linux variants, the image check) are execution artifacts, not durable test code. Their results were read: Linux `basic_text` with an empty keyring; red without `XAUTHORITY`; the released-data image check.
- **Suggestion, not a finding:** adding `DATABASE_URL` to `droppedSentinels` would put the INC-2 variable itself into this packaged-level check. AC-005's unit test already covers it.

## Scoping judged

- Reuse of IMP-11…23 is per `reusing-test-results.md`: code unchanged since they ran.
- The `*-live` probes need a real logged-in CLI and HOME, so representatives were taken from the 18 non-live probes whose pre-migration was removed. Accepted.
- Failures that also fail on fb5ee68322 (BTR-01, ARP-11, MRP-01/02/04/05/06) are recorded as **FU-623-04 (urgent)** and sent to the Solution Designer, which is correct under ticket-scope.md. The case-order dependency in `delegated-launch-defaults` is FU-623-05.

## Findings

None.

## Follow-ups

- None added by this review. FU-623-04/05 were added by API/E2E.

## Latest Authoritative Result

- Result: **Pass**.
- Changed durable test paths reviewed: `autobyteus-web/tests/e2e/electron-launch-profile-probe.mjs`.
- Unresolved finding IDs: none.
- Recommended recipient: **not yet delivery.** The package is not complete:
  - SR-005/SR-006 added REQ-013 (launcher tests only against a fake docker that cannot reach the daemon) and REQ-014 (the launcher manages only its own state folder's containers); neither is implemented yet. No IR covers them, and the TESTING.md rule sits uncommitted;
  - REQ-012's Windows half (DEC-010) is pending.
  - Those go through implementation, then code review, then API/E2E. This Pass covers the reviewed code up to a28445e787.

---

# Round 2 — after API/E2E round 2 (API-REV-002, 6a5935ecfb) (CRR-007)

- Trigger: API/E2E round 2 **Pass**, 95%, on 294ded8254 (IR-005; CRR-006). Durable change: **TESTING.md** only (`git diff 2cffeaccb0 6a5935ecfb -- TESTING.md`).

| File | Result | Notes |
| --- | --- | --- |
| `TESTING.md` (the launcher rule) | **Pass** | The committed IR-005 text still allowed "single-node launcher commands on the node your run created" on the real daemon. That contradicts REQ-013 ("every test or check that runs the public Docker launcher runs it against a fake docker") and DEC-012 ("never the launcher against the real daemon"). The aligned rule:<br>• no launcher command against the real daemon, of any kind;<br>• launcher changes only through `fake_docker_environment` and on the Windows runner;<br>• an image on the real daemon only by plain `docker run`, with DEC-012's rules (test-owned and named objects, before/after `docker ps -a` and `docker volume ls`, no `--all`, label filters or prune).<br>The rest stands: pre/post-623 ownership, the INC-4 account, stop at the first failure, restore only with the user's OK. I checked the rest of TESTING.md for conflicting text: the launcher rows (lines 43–44) say "no daemon" and the Windows runner, and rule 11 (line 598) requires the Windows run. Consistent. The only remaining `upgrade --all` is the user's own restore, in their own shell. |

- API-623-10, the `subprocess` trace of every launcher test: accepted. It agrees with my CRR-006 reading: every launcher run gets the helper's env; the `stop` and `access-code` module tests stub `docker` as a shell function; `node` socket clients; a `pwsh` parse only.
- Reuse of IMP-24/26/27 and AC-011 inside IMP-24 is accepted (same content).
- Declining CRR-005's optional `DATABASE_URL` sentinel is accepted.
- **Wording suggestions** (not findings; for TESTING.md's owner at the next edit):
  - "Name every container, volume and image the run creates after the run" can read as naming them *after the run ends*. Perhaps: "Give every container, volume and image the run creates a name that carries the run's ID, and remove them afterwards".
  - One line of the rule (369–372) is not wrapped like its neighbours.

## Latest Authoritative Result

- Result: **Pass**. Changed durable test paths reviewed: `TESTING.md`. Unresolved finding IDs: none.
- Recommended recipient: **`/delivery_engineer`**. The package (SR-001…SR-007; IR-001…IR-005; CRR-001…CRR-007; API-REV-001/002) is validated. Remaining:
  - REQ-012/AC-012's Windows run, through delivery's pull request before the merge (DEC-010);
  - the docs sync: `docs/ARCHITECTURE.md:100`, `docs/modules/secret_management.md:20,30,62,344` (CRR-003).

---

# Round 3 — IR-006: a stale expectation after delivery's base refresh (CRR-008)

- Trigger: delivery's base refresh found one red. Merges 08b4e5c6c4 (personal to 45d6be03be, autobyteus-685 Rounds E/E2/E3) and b09ef071e7 (to b624aea78f, autobyteus-698, docs). `git show --remerge-diff` is empty for both: no hand resolution. Fix 2874c86f79 (docs b3f40a1447), after delivery's head 0628e046ee. Large / High.

| File | Result | Notes |
| --- | --- | --- |
| `autobyteus-server-ts/tests/unit/setup/test-environment-isolation.test.ts` ("a unit file keeps only its allowlist, as before") | **Pass** | The base's autobyteus-685 E2-6 added `AUTOBYTEUS_LIVE_STRICT` to `TEST_ENVIRONMENT_ALLOWLIST` on purpose (`tests/setup/test-environment-isolation.ts:105-106`, with its comment). 623's own `TEST_KNOBS` already keeps it (`:126`). The exact-shape expectation of this ticket's test was therefore stale; the product is correct. The fix adds the name in sorted position with a comment naming E2-6, and changes nothing else. Red on 0628e046ee (`1 failed \| 7 passed`; the diff shows `+ "AUTOBYTEUS_LIVE_STRICT"`), green after (`2 files, 8/8`); the server typecheck is at baseline (IMP-28, IMP-29). |

- I agree that **no API/E2E rerun** is needed: the change is one test's expected list, and no API/E2E case reads it.
- **Merge rerun plan** (`reusing-test-results.md`): the handoff points to "delivery's report" for the plan (cheap gates, this ticket's tests the base reached, the incoming tests on this ticket's code), but no delivery report is in the ticket folder yet. The base's E2-6 reached a shared foundation this ticket changed (the vitest setup); the plan's group 3 caught exactly this case (IMP-28). Delivery should record the plan where its results go, as the reference asks, so a later stage reads it.
- Result: **Pass**. Unresolved: none. Recommended recipient: `/delivery_engineer` (resume; the Windows run DEC-010 is still owed).
