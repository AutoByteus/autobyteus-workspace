# Docs Sync Report — org-view-live-684 (autobyteus-684)

## Scope

- Ticket: `org-view-live-684` (autobyteus-684, urgent), `task_size: Small`, `architectural_risk: Low`, route `Direct API/E2E` (no architecture review, source review or test-code review: `Not Applicable`).
- Trigger: API/E2E's API-REV-001 Pass (96%), which delivers the package on the direct route.
- Bootstrap base reference: `origin/personal` @ `b835c56f5c`.
- Integrated base reference used for docs sync: `origin/personal` @ `88cdace762` (9 commits of autobyteus-685 Round A: two server E2E tests, a web spec and a `TESTING.md` rule), merged as a clean merge commit with no file changed by both sides and no build input. Delivery docs edits started only after that merge.
- Post-integration verification reference: the merged state; see `release-deployment-report.md` § Initial Delivery Integration Refresh and `evidence/DEL-post-integration/`.

## Why Docs Were Updated

- Summary: the fix makes `agentOrgContextsStore`'s pending-send registry (`submissions`) a `shallowReactive` Map. `accessFor` derives a member's composer access from it, so a send's start and end now re-evaluate the composer, also when the Org's view takes a new snapshot meanwhile.
- Why this should live in long-lived project docs: `accessFor`'s reading of tracked pending-send state is the rule that keeps the composer correct; the next change to the Org store or to what a snapshot republishes must not read it from untracked state.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules | No change | The fix restores the intended reactivity of an existing derived value; no rule is added. |
| `TESTING.md` | A new durable desktop case in the phone probe; the base's new rule 11 | No change | The new case follows the per-ticket form `MSP-684-1` and passes the probe's duplicate-ID guard. The base's rule 11 (assert what the product defines, wait for what the assertion reads) governs test writing; the direct route has no test-code review, so delivery did not judge the case against it. No command in the guide stopped working. |
| `RELEASE.md` | Finalization and release rules | No change | Followed as written. |
| `GLOSSARY.md` | Terms | No change | No term added. |
| `autobyteus-web/docs/agent_execution_architecture.md` | § Org Observational Inspection And Deliberate Continuation names `accessFor` and its three results | Updated | It did not say what `accessFor` reads for a pending send. Added: a member whose own send is pending is `read_only` until it is acknowledged, refused or failed; `accessFor` reads the pending-send registry as tracked state (a `shallowReactive` Map), so the composer follows the end of the send even when the Org's view takes a new snapshot meanwhile; with an untracked registry such a snapshot left the composer read-only until the view was reopened. Verified in `agentOrgContextsStore.ts` (`accessFor`, `submit`). |
| `autobyteus-web/docs/agent_orgs.md` | The Org contexts store and its retained submissions | No change | "tracked submissions are retained" across a republish remains true. |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` and other server docs | A pending send whose admission was lost | No change | The fix is client-only; no server doc describes the client registry. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | Update (delivery) | The pending-send rule of `accessFor` | The fix |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A derived access reads tracked state | A value derived in a computed (the composer's access) must read tracked sources; an untracked pending-send map hid both a send's start and its end behind any other tracked change, such as an in-band snapshot republish | `investigation-notes.md` §3, `requirements-doc.md` DEC-001 | `agent_execution_architecture.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| A plain `Map` for the pending-send registry | A `shallowReactive` Map | `agent_execution_architecture.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verify from the evidence (done: `release-deployment-report.md` § Verification), commit, archive, finalize.
- Notes: no out-of-scope doc problem found; `follow-ups.md` keeps FU-684-01 and FU-684-02 (the Solution Designer's).
