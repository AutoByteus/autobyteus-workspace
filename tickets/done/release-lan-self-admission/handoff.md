# Handoff — release of the merged phone-setup-lan-self-admission fix

- Classification: `Release Requested` (release already-merged work; no software change)
- Route: `/delivery_engineer` (handoff rule: Release Requested)
- Requested by: the user, in the Solution Designer's conversation, 2026-12-06: "please ask project task manager to release a new version". `/project_task_manager` (run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`) confirmed it and asked the Solution Designer to cut the release with the normal process.
- Worktree: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/release-lan-self-admission-20261206`
- Branch: `task/release-lan-self-admission-20261206`
- Base: `origin/personal` @ `b441ecbb5c`, refreshed 2026-12-06. It contains merge `77c1ff0bc6` (phone-setup-lan-self-admission).
- Finalization target: `origin/personal`

## Request

- Release exactly what is merged on `origin/personal` (head `b441ecbb5c`), with no other software change.
- Follow `RELEASE.md`: Release Decision, the checks before tagging, desktop signing readiness, the desktop app and the Docker image.
- Use the release notes already prepared for `phone-setup-lan-self-admission`. They are in its done ticket folder: `/Users/normy/autobyteus-org/autobyteus-workspace/tickets/done/phone-setup-lan-self-admission/`.
- The version is decided by `RELEASE.md`'s Release Decision. The latest tag is `v1.5.15-beta.10`, which is pre-release. The PTM did not name a channel. The previous releases were betas, so the natural next one is `v1.5.15-beta.11`, unless the guide or the user says otherwise.
- **Exclude:** the in-progress ticket `phone-setup-followups` (branch `task/phone-setup-followups-20261205`, unmerged). Nothing from it is part of this release.

## Why

- The user's installed desktop app is `1.5.15-beta.10`, installed 2026-12-04.
- `git tag --contains 77c1ff0bc6` returns nothing: no release has the fix.
- On the user's Mac (NormyMac), the embedded node answers `403 NODE_NETWORK_REFUSED` at its own LAN address `http://192.168.2.92:29695/rest/remote-access/status`. It answers 200 at `127.0.0.1` and at its Tailscale address.
- As a result, Phone Setup → Same Wi-Fi shows "This computer isn't on a Wi-Fi or LAN network" with "Allow and show QR code" greyed out. This is what the merged fix addresses.

## Report back

Report to the Solution Designer, which relays to `/project_task_manager`:
- the new version tag;
- the release run(s) and their results;
- confirmation that the desktop app's update path offers the new version to the installed beta.10 app;
- confirmation that the Docker image is published under the new version.

## Documents

- This file. There are no requirements, investigation or design for a release-only request.

## Status 2026-12-06: moved out of the software-engineering team

- The delivery engineer (run `delivery_engineer_8db3ff84dc2e4e949ca6270aa4ab351e`) started the release as `v1.5.15-beta.11`. Nothing was tagged. It found two open points for the user:
  1. **Grok CLI missing on NormyMac.** `which grok` finds nothing, and neither `~/.grok` nor any grok binary exists. It passed 3/3 for beta.10 on 2026-12-04. RELEASE.md's release smoke needs `claude`, `codex` and `grok` on PATH and signed in; without one, there is no tag unless the user waives it in his own words. The options: (a) install and sign in the Grok CLI and run the full 13-case smoke; (b) the user waives Grok for this beta only, in his own words.
  2. **Scope.** `origin/personal` @ `b441ecbb5c` is beta.10 plus three first-parent merges: `77c1ff0bc6` (phone-setup-lan-self-admission), `609abf3317` (small-reds-725 C1: delegated runs and delegated Team runs share one idle shutdown policy, a behavior change in `autobyteus-server-ts`) and `e2683314b6` (autobyteus-730, docs only). Releasing only the LAN fix would need a revert. The user has not answered yet.
- The user then asked, in the Solution Designer's conversation: "ask project task maanger to delegate the release to antoehr team". The delivery engineer was told to stop without tagging and to add its check results below.

---

# Delivery findings, 2026-12-06 — release STOPPED by the user's decision

The user asked (through the Solution Designer) that the release be delegated to another team via `/project_task_manager`. The delivery engineer stopped before tagging.

**State left behind**

- Nothing was tagged, pushed or published.
- `v1.5.15-beta.11` exists neither locally nor on `origin`.
- `origin/personal` is still `b441ecbb5c`.
- This worktree is on `task/release-lan-self-admission-20261206` at `b441ecbb5c`, equal to `origin/personal`. Its only change is this untracked ticket folder.
- A local `finalize/release-lan-self-admission` branch was created at the same commit and then deleted. It held no commits.
- The active `gh` account is unchanged (`NormyWang`).
- No `pnpm install`, build, smoke run or release script was started.

**Checks run, on `b441ecbb5c` (evidence in `evidence/delivery/`)**

| Check | Result |
| --- | --- |
| `python3 scripts/check_licensing.py` | pass (exit 0), 9286 tracked files |
| `python3 scripts/check_repository_artifact_hygiene.py` | pass (exit 0), 112842 tracked files |
| `scripts/check_secrets.sh v1.5.15-beta.10..HEAD` (Secret Gate over everything the release adds) | PASS, 17 commits, no secrets |
| `scripts/check_secrets.sh origin/personal..HEAD` | nothing to scan (0 commits) |
| `python3 scripts/release_versions.py next-beta` | `1.5.15-beta.11`; `v1.5.15-beta.10` is the highest tag |
| `node scripts/desktop-package/check-release-trust.mjs` (desktop signing readiness) | **FAIL, exit 1**: "Official repo admin inspection required" (see blocker 1) |

**Not run (the next team must run them)**

- `pnpm install --frozen-lockfile` and `pnpm -C autobyteus-server-ts prebuild`
- `python3 scripts/release_smoke.py`
- Extensions catalog check
- Applications listing check (needs `pnpm -C autobyteus-server-ts build`)
- `scripts/desktop-release.sh beta --branch finalize/<name> --no-push`
- The tag and branch pushes
- The four-workflow rollout watch and the post-publication checks

**Open decisions and blockers**

1. **Desktop signing readiness fails with the active GitHub account.** The check needs a login that has admin on `AutoByteus/autobyteus-workspace`.
   - `NormyWang` (the active account) has `admin: false`, `push: true`.
   - `ryan-zheng-teki` (also logged in, not active) has `admin: true`.
   - The check passed in earlier releases (beta.8 report: exit 0, witness `v1.5.14-beta.6`). Those reports do not record which account was active.
   - RELEASE.md says a missing permission is not evidence of a safe configuration.
   - Whoever releases must run the check, and the release script's own call to it, as an account with admin, for example after `gh auth switch --user ryan-zheng-teki`.
   - Switching accounts is the user's or the releasing team's decision. Delivery did not switch.
   - If the check then reports no current witness, RELEASE.md says stop and ask the release owner.

2. **The Grok CLI is not installed on NormyMac.**
   - `which grok` finds nothing, in bash or in a zsh login shell.
   - There is no `~/.grok`, and no `grok` binary anywhere searched: `/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`, npm global, and a home-directory search.
   - `GROK_BUILD_COMMAND` is not set.
   - `claude` (`~/.local/bin/claude`, logged in via claude.ai) and `codex` (logged in with ChatGPT) are present and signed in.
   - Grok passed 3/3 on 2026-12-04 (beta.10 report), so it was removed or moved since.
   - RELEASE.md's release smoke needs all three CLIs. A runtime that cannot run means no tag, unless the user explicitly waives that named runtime at the release decision.
   - The options:
     (a) the user installs and signs in the Grok CLI, and the full 13-case smoke runs; or
     (b) the user waives Grok in his own words, which are recorded verbatim in the delivery report. Apply it narrowly: only Grok's 3 scenarios, this beta only.
   - Nothing was waived.

3. **Scope: the release is more than the LAN fix.** This is a confirmation for the user.
   - "Exactly what is on `origin/personal`" is `v1.5.15-beta.10..b441ecbb5c`: 3 first-parent merges, 17 commits.

     | Merge | Content |
     | --- | --- |
     | `77c1ff0bc6` | `phone-setup-lan-self-admission` (the requested fix): `autobyteus-server-ts/src/node-access/services/network-admission.ts` and its unit test, plus two docs. Its release notes are `tickets/done/phone-setup-lan-self-admission/release-notes.md` (one "Fixes" entry). |
     | `609abf3317` | `small-reds-725-c1`, an unrequested behavior change. One idle shutdown policy now covers delegated runs and delegated Team runs. Changed: `task/task-execution-idle-shutdown-schedule.ts`, `agent-team-execution/domain/root-team-run.ts`, `services/delegated-team-idle-shutdown.ts`, `services/delegated-run-idle-shutdown.ts`, their unit and e2e tests, and docs. Release notes: `tickets/done/small-reds-725-c1/release-notes.md`. |
     | `e2683314b6` | the autobyteus-730 record merge. Docs and ticket files only. |

   - Total in `autobyteus-server-ts` and docs, outside `tickets/`: 14 files changed, +387/-142.
   - None of the three touches `app-data-migrations`, `prisma`, `docker/`, `.github/`, Android, iOS, `package.json` or `pnpm-lock.yaml`.
   - So there is no migration, no Docker system-level change, no build-input change and no workflow change. The release needs no build-only run.
   - Excluding the `609abf3317` change is not possible without reverting a merged ticket.
   - The user or the PM should confirm that releasing it together with the LAN fix is acceptable.
   - Delivery assumed it was, and tagged nothing.

4. **Beta notes with a user action.** No `## What you need to do` section was found in the release notes of `phone-setup-lan-self-admission` or `small-reds-725-c1`; the grep returned nothing. The next team should re-check the three merges' tickets before tagging.

**For the next team**

- The ticket folder here holds this handoff and `evidence/delivery/pretag-gates.txt` and `pretag-signing-readiness.txt`. Move them to `tickets/done/` with the release record after the release, as earlier release tickets did.
- Before running `scripts/desktop-release.sh`, keep the ticket folder out of the worktree, because the script refuses a worktree with untracked files.
- Prior release records, as templates: `tickets/done/release-v1.5.15-beta.8/` and `tickets/done/release-v1.5.15-beta.9/`.
- RELEASE.md's `Finalization Target` branch names mention `codex/<ticket-name>`; this worktree's branch is `task/...`. That has no effect on a release request.

---

# Resumed 2026-12-06 by a separate software-engineering team instance — `Release Requested`

- Classification: `Release Requested` (already-merged work, no software change). Route: `/delivery_engineer` of this team instance (handoff rule: Release Requested).
- Requested by: `/project_task_manager` (run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`), relaying the user. Report back to this Solution Designer, which verifies the receipt and reports to the PTM.
- Worktree reused as-is: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/release-lan-self-admission-20261206`, branch `task/release-lan-self-admission-20261206`.
- Base re-verified 2026-12-06: `git fetch origin personal` → `origin/personal` still `b441ecbb5c`; worktree HEAD `b441ecbb5c`; only change is the untracked ticket folder; no `v1.5.15-beta.11` tag exists. Finalization target `origin/personal`.
- **Do not touch** the `phone-setup-followups` ticket or branch `task/phone-setup-followups-20261205`; another team instance owns it.

## Request (PTM's words)

> Cut and ship a release for the user [...] please: cut the release (versioning/tag per RELEASE.md conventions, e.g. v1.5.15-beta.11), run whatever release smoke/validation steps apply (minus Grok, per above), publish it through the normal channel so it reaches both the installed desktop app's update path and the Docker image, and report back the final version tag plus confirmation it's live and how the user should update (desktop app auto-update vs. manual `autobyteus-docker upgrade`).

Release kind: beta. Expected version: `v1.5.15-beta.11` (matches `scripts/release_versions.py next-beta`).

## Decisions resolved by the user (relayed verbatim by the PTM; do not re-ask)

1. **Grok smoke waived for this beta** — PTM: "**Grok CLI smoke check:** not installed on this Mac. User has approved waiving the Grok smoke-check for this beta release — note this explicitly in the release notes/record as a known gap, don't block the release on it."
   - Apply narrowly: only Grok's scenarios in `release_smoke.py`, this beta only. `claude` and `codex` scenarios still must pass. Record the waiver verbatim (as above) in the release report and as a known gap in the release notes.
2. **Scope includes all three merges** — PTM: "**Release scope:** `b441ecbb5c` also includes two other already-merged commits beyond the LAN fix — `609abf3317` [...] and `e2683314b6` (docs-only). User has approved including these as-is since they're already merged and this is the current state of `origin/personal` — no need to cherry-pick around them."
   - Release notes should therefore combine `phone-setup-lan-self-admission` and `small-reds-725-c1` release notes (autobyteus-730 is docs-only).

## Still open — not resolved by the PTM's message

- **Desktop signing readiness (blocker 1 above):** `check-release-trust.mjs` failed under the active account `NormyWang` (`admin: false`). `ryan-zheng-teki` (admin) is also logged in. Switching the active `gh` account is a credentials decision the request did not cover. Per RELEASE.md, get the user's explicit go-ahead (via this Solution Designer → PTM, or the user directly) before switching, then re-run the check; if no current witness is reported, stop and ask the release owner. Do not tag before this check passes.
- Re-check the three merges' tickets for any `## What you need to do` beta-note section before tagging (finding 4 above).

## Expected report back (to this Solution Designer)

- Final version tag; release workflow run(s) and results; release smoke results with the Grok waiver noted.
- Confirmation the desktop update feed offers the new version to an installed `1.5.15-beta.10` app.
- Confirmation the Docker image is published under the new version (and which tags).
- User update instructions: desktop auto-update vs. `autobyteus-docker upgrade`.
- Release record moved to `tickets/done/` per earlier release tickets (`release-v1.5.15-beta.8/`, `release-v1.5.15-beta.9/`).

## Route recorded

- 2026-12-06: sent `Release Requested` to `/delivery_engineer` (run `delivery_engineer_61e492696f3f4092bc2e155c25611d40`) with this file attached.

- 2026-12-06: delivery engineer proposed using a token scoped to the commands (`GH_TOKEN` from `gh auth token --user ryan-zheng-teki`) only for the read-only signing-readiness check, with no `gh auth switch`; NormyWang still pushes. The Solution Designer sent `/project_task_manager` this narrower question and asked for the user's explicit answer in his own words. Waiting.

## Credentials decision — user's answer, 2026-12-06 (in the Solution Designer's conversation)

User, verbatim: "of course if you can use ryan zheng teki, of course use ryan zheng teki if, i dont know whatelse you need" (just before that: "ahhhh. no wonder, you always used normyWang to push. but not ryan teki, what do you need to do in order to use ryan account").

Interpretation (Solution Designer): the user approves using the `ryan-zheng-teki` account for this release, including the signing-readiness check, the release script's own call to it, and the branch/tag pushes. Method: `gh auth switch --user ryan-zheng-teki` (already logged in; no new login needed). He prefers that account, so leave it active after the release and tell him in the report how to switch back (`gh auth switch --user NormyWang`). Record the verbatim answer in the release report.
