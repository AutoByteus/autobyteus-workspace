# Docs Sync Report — small-reds-725 (autobyteus-725, Round A)

## Scope

- Ticket: `small-reds-725` (Project Task `autobyteus-725`, Round A of a carrier for 714, 715, 711 and the PM's A4). `task_size` `Medium`, `architectural_risk` `Low`, direct route; the review gates are `Not Applicable` (the code reviewer ran once as the failure-origin exception, CRR-001).
- Trigger: API/E2E `Pass` (API-REV-002, 92.9%), sent to delivery on 2026-12-03.
- Bootstrap base reference: `origin/personal` @ `4a8c53c0f4`; the implementation rebased onto `cea3d26c5b` before handing off.
- Integrated base reference used for docs sync: `origin/personal` @ `cea3d26c5b`: it had not moved since the implementation's rebase, so the branch was already current and no merge was made.
- Post-integration verification reference: not needed (already current). Delivery added one cheap run on the committed tree (`evidence/delivery/dr001-unit-files-committed-tree.log`).

## Why Docs Were Updated

- Summary: no long-lived document was changed. The ticket changes test code only (21 files): test fixtures that build `TURN_STARTED` without `origin`, a Team-stream wait, a file-event probe helper, an Org probe, one remote-delegation case. It changes no product source and no behavior, command, component or convention a document describes.
- Why this should live in long-lived project docs: nothing new does. One durable lesson found while checking does not belong in this ticket; it is proposed as FU-003.

## Long-Lived Docs Reviewed

Include the project's `DESIGN.md`, testing guideline and release guide.

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document; the ticket changes no component, owner or convention | No change | The implementation's proposal for `TURN_STARTED` (a typed constructor, never throwing inside the dispatch) is a Round C design note (FU-002), not a rule |
| `TESTING.md` | Project document; the ticket applies its Rule 12 (wait for what an assertion reads; a watcher never reports what was written before it started) and its file-watching rule | Needs follow-up (FU-003) | Rule 12 and the file-watching paragraph already say what the ticket applied, and the helper's comment cites them accurately. The guideline has no rule that a test sending on an agent or Team stream waits for `CONNECTED`; that mistake caused A2's red here and was fixed in 706 and 701 too. Proposed in FU-003; not written, because a rule file changes only with its owner (API/E2E) and, in this round, the founder's yes |
| `RELEASE.md` | Project document; no release in this ticket | No change | |
| `autobyteus-server-ts/docs/modules/credential_proxy.md` (line 522) | It lists `github-credential-proxy-runtime-shells.e2e.test.ts` ("gated real runs per runtime, with the skill added and removed") | No change | Still true; the fix is a wait inside the Team cells |
| `autobyteus-server-ts/docs/modules/agent_definition.md`, `model_routing.md` | They name cases of `remote-delegation-two-server.e2e.test.ts` (RC-38, RC-39…41) | No change | The ticket changed only RC-13 |
| `autobyteus-server-ts/docs/modules/agent_execution.md` (about line 1030), `grok_build_runtime.md` (line 225) | They describe `origin` on `TURN_STARTED` | No change | They already say every `TURN_STARTED` carries `origin` (autobyteus-695); the ticket brought the test fixtures in line with them |
| Documents for `runtime-switch-members-probe.mjs`, `os-file-event-probe` and DCF-E2E-007 | Searched with `git grep` outside `tickets/` | No change | Only `TESTING.md:306-307` names the probe helper, and its description (a label from `labelFileEventTimeout` and `osDeliversFileEvents`) still holds |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| None | — | — | — |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A command sent on a stream before `CONNECTED` is refused (`SESSION_NOT_READY`) | A test that sends on an agent or Team stream waits for `CONNECTED` first | `implementation-handoff.md` (A2), `IMP-A2-01` and `IMP-A2-02` | `TESTING.md`, proposed as FU-003 |
| What one `TURN_STARTED` without `origin` does to a run | The event is delivered, but the input is never tied to its turn and the next input stays queued, with no error shown. No producer omits `origin` today | `implementation-handoff.md` (A4, "What the throw does"), `IMP-A4-03`, FU-002 | Stays in the ticket as a Round C design note; nothing in the product changed |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Test fixtures building `TURN_STARTED` without `origin` (51 sites in 15 files) | The same fixtures with `origin: "input"` or `"provider"` | The tests; `agent_execution.md` already describes `origin` |
| The probe helper's single sentinel write | One write every 500 ms until the fresh watch reports it, with any write in flight awaited | The helper's header comment; `TESTING.md` Rule 12 |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: `No impact`
- Rationale: test code only. No behavior, command, component or convention that `DESIGN.md`, `TESTING.md`, `RELEASE.md` or a module document describes changed, and every document that mentions a touched suite stays true. The one gap found, a missing `CONNECTED` rule in `TESTING.md`, is not caused by this change and is recorded as FU-003.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize on `origin/personal`, bring the user's checkout up to date, save the record copy, clean up.
- Notes: no release (see `release-deployment-report.md`).
