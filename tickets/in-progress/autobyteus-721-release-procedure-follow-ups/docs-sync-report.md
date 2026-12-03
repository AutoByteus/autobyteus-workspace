# Docs Sync Report — autobyteus-721, delivery round 1 (DR-001)

## Scope

- Ticket: autobyteus-721 (the beta.8 release-procedure follow-ups FU-719-01…04). Round 1 of 2: everything except the two held rule-file changes (below).
- Trigger: the code reviewer's `Pass` after API/E2E round 1 (CRR-002), `task_size` Medium, `architectural_risk` High, route: architecture review → source review → API/E2E → test-code review → delivery.
- Bootstrap base reference: `origin/personal` @ `251999bb7f`.
- Integrated base reference used for docs sync: `origin/personal` @ `c7810e742c` (the PM named `8e1609ec00`: 47 commits, 71 files, all in `autobyteus-server-ts`; autobyteus-45 then merged: `RELEASE.md` loses one sentence near L570, `TESTING.md` gains a rule-12 paragraph about the devkit watcher; neither is in a hunk this ticket edits).
- Post-integration verification reference: the delivery tree (`origin/personal` + the five round-one commits), checks in `release-deployment-report.md`, "Initial Delivery Integration Refresh".

## Why Docs Were Updated

- Summary: no long-lived document needed a new edit from delivery. The implementation, API/E2E and the Solution Designer had already written the ones this round delivers: TESTING.md's "Docker launcher on Windows" row (the trigger text) and `docs/design-cases.md` Case 38.
- Why this should live in long-lived project docs: the trigger text names how a Windows check starts, and would name removed `codex/autobyteus-661-**` pushes otherwise. Case 38 records the design mistake (a release gate checking its pins on the witness only).

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Required reading; the gate anti-pattern and rule 12 | No change | Names none of the changed files (`git grep` of `check-release-trust`, `codePins`, the two workflows: no hit) |
| `TESTING.md` | The Docker-launcher-on-Windows row; the signing-file row; Rule 11 | Updated (row L44, delivered) | Rule 11 says only that a launcher change is proven by the Windows run: no trigger text, no change. The new "Choosing the path" signing-file row (`8fdbab7fcc`) is **held** (below) |
| `RELEASE.md` (as of `c7810e742c`) | The release guide: the asset count, the signing paragraph, Finalization | Needs follow-up | Three changes are written (`2280db8890`) and **held for the founder's yes** (SR-002; the PM's ruling, 2026-12-03). Until they merge, the guide says "23" assets (wrong already today: 27) and describes "hash pins in the checker" (still true: the checker holds reviewed versions), and has no hand-start line (TESTING.md's row names the command) |
| `docs/design-cases.md` | Case 38, written by the Solution Designer | No change by delivery | Delivered as written. **Number conflict:** the held autobyteus-708 Round 2 also uses "Case 38" (its delivery branch `79395ea203`, line 523). 721 merges first, so 708 takes 39 when it merges |
| `autobyteus-server-ts/docs/modules/private_network.md` L101 | Names `private-network-windows.yml` | No change | It says the workflow runs the listener test on Windows; still true, no trigger named |
| `autobyteus-web/docs/electron_packaging.md`, `github-actions-tag-build.md` | Desktop release docs | No change | Do not mention the signing gate or the two workflows |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` (row "Docker launcher on Windows", by implementation, `394f4eaf76`) | Trigger text | "pushes to `personal` and `codex/autobyteus-661-**` touching the launcher" → "pushes to `personal` touching the launcher, pull requests, or by hand for any branch: `gh workflow run docker-launcher-windows.yml --ref <branch>`" | The `661` pushes are removed from the workflow, and a manual start is added. The PM ruled this row may merge now (it corrects a reference the change makes false) |
| `docs/design-cases.md` (Case 38, by the Solution Designer, `9a68c5a725`) | New case | A release gate that checks its pins on the witness only | The design lesson |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The signing gate's two checks | The commit to tag must equal the latest reviewed version of the signing code; a witness must equal any listed version; a repository test fails until a changed signing file's review is appended | `design-spec.md`, DEC-721-01 | The comment above `reviewedSigningCode` in `scripts/desktop-package/check-release-trust.mjs`; Case 38. The RELEASE.md sentence and the TESTING.md row are **held** |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `codePins` (one pin set) | `reviewedSigningCode` (a list of reviewed versions) | The script's comment; Case 38. No alias; `git grep codePins` outside `tickets/` finds nothing |
| `codex/autobyteus-661-**` push patterns in both Windows workflows | `workflow_dispatch` | TESTING.md row; the workflows' own comment line |

## Held For The Founder's Yes (not delivered in this round)

- `2280db8890` RELEASE.md: "23" → "27"; the reviewed-versions sentence; the hand-start-and-close-PRs bullet.
- `8fdbab7fcc` TESTING.md: the new "Choosing the path" row for a change to a desktop signing file.
- Code-review nits for whoever words them in round 2: RELEASE.md L42 leaves a short line before the paragraph continues; the TESTING.md trigger text could say "pull requests touching the launcher" (the PR trigger is path-filtered). I changed neither: both are rule-file wording.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize round 1 (merge to `personal`), then prove AC-008 on `personal`.
- Notes: round 2 (the two held commits) follows the founder's yes, relayed by the PM through the Solution Designer.
