# Delivery / Release / Deployment Report

## Release / Publication / Deployment Scope

autobyteus-344: agent runtimes installed and updated on every image node.
- Classification: `task_size` `Large`, `architectural_risk` `High`, reviewed route.
- Finalization target: `origin/personal`.
- Release: a **beta** on the founder's word (2026-12-14, relayed by the Solution Designer in SR-005: REQ-013, AC-014, DEC-012). Beta only, no stable tag.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal` `2bd95c6998`, read in the ticket worktree after integration.
- Deviations from the guide and why: `None`.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `76002e753d`
- Latest tracked remote base reference checked: `origin/personal` `2bd95c6998` (79 commits, among them autobyteus-100, 101, 792, 839, 840 and the `1.5.17-beta.4` bump)
- Base advanced since bootstrap or previous refresh: `Yes`
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed`
  - `1c5756feac`: the architecture reviewer's uncommitted ARCH-REV-002 report and record. They are the Pass the chain cites, written 13:17 and never committed. Committed as found.
  - `a3b2557680`: the code reviewer's CRR files, the test review and FU-005, committed as found.
- Integration method: `Merge`. `94f3d8bbbc`, no conflicts.
- Integration result: `Completed`
- Rerun plan (TESTING.md "Rerun by impact", base refresh; reusing-test-results.md):
  - Commits: merge `94f3d8bbbc`; validated before it: `9a92bb66ad` (product code `6405ebe65a`); merge-base `76002e753d`.
  - Sets:
    - own: 98 non-ticket files (`git diff --name-only 76002e753d a3b2557680`);
    - incoming: 46 (`git diff --name-only a3b2557680 94f3d8bbbc`);
    - both: **0**; no file resolved by hand.
  - Step 1, cheap gates (`evidence/delivery/DEL-01-cheap-gates.log`): all pass.
    - server typecheck PASS (production 0; tests 848 = baseline);
    - web typecheck PASS (production 0; tests 85 = baseline);
    - `codegen:check` current;
    - licensing consistent; hygiene passed; `check:test-catalog` OK (3605 files, 65 groups);
    - `check:module-cycles` against `origin/personal`: exit 0, "no new reciprocal folder pair". It lists the same three new edges inside the group as IMP-16/IMP-23, with the disposition unchanged (implementation handoff "Legacy check notes"; CRR-001 C-01; FU-003). `check:contract-dist` not applicable: no contract package changed on either side.
  - Step 2, both: none.
  - Step 3, this ticket's tests that exercise an incoming file. The base (autobyteus-840) changed the Windows Linux layer: `docker/wsl/Dockerfile.wsl`, `check-archive.sh`, `layer/*`.
    - The ticket's API-02, the desktop build-only run that builds and checks the WSL archive from this ticket's image, reaches those files, so it reran on the merged commit.
    - **Run 49335248806** (`pnpm release:test --ref codex/autobyteus-344-harnesses-on-every-node`, sha `94f3d8bbbc`): all six builds and "Build and verify Windows Linux archive" `success`; signing and publish skipped (`evidence/delivery/DEL-02-desktop-build-only-merged.json`).
    - Checked and standing: the start script changed only by a stale-X-socket cleanup (`diff` of old vs new), and this ticket's store is `<dataDir>/agent-runtimes`, which the layer does not move. So API-07 (server as uid 1000) stands.
  - Step 4, incoming tests that exercise this ticket's files: none. The updater specs' "update-notification" is the desktop app's own `app-update-notification.json`, not this ticket's server notifications.
  - Step 5, environment: none. `autobyteus-web/package.json` is a version bump only; no lockfile, setup, helper, config or schema change.
  - Step 6, lists both add to: none.
  - Everything else stands with the commit it passed on.
- Refresh 2, after verification: `origin/personal` moved to `9d476b17dd` (autobyteus-840 closing records). Merged as `fbee32c08b`, no conflicts.
  - Incoming: ticket records plus `autobyteus-web/docs/electron_packaging.md`; overlap with this ticket's files: none.
  - Rerun: the cheap gates only (`evidence/delivery/DEL-03-cheap-gates-refresh2.log`), all exit 0: both typechecks PASS, codegen current, licensing, hygiene, test catalog, module cycles ("no new reciprocal folder pair").
  - Nothing else can be reached by a documentation-only change, so everything else stands.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` (checked again before the merge into `personal`; see the Finalization Record)

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on: API-REV-003 (final 94% against the 95% target; the gap is WSL on a real Windows PC and the packaged desktop window, both covered by the design's evidence plan, design-spec "Tests"); the files below; the rerun plan above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-04 `API-04-cli-smoke.log`, `API-04-login-path.txt`; API-11 `API-11-dsh-turn.json`; API-05b | `VERSION dsh 0.3.0-rc.2`; `PASS: clean/reused-home …`; login PATH starts `/home/autobyteus/data/agent-runtimes/bin`; dsh turn `TURN_COMPLETED`, text `AB344-DSH-OK` (DEC-010 a); unreachable registry → `INSTALL FAILED` with `ECONNREFUSED` | Proven |
| AC-002 | API-07 `API-07-r2-vncuser-concurrent.txt`; API-02 rerun 49335248806 | `uid=1000(vncuser)`; codex/claude/agy/grok `UPDATE SUCCEEDED`, dsh `INSTALL SUCCEEDED`; store owned `1000 1000`; `staging: []`; WSL archive built and verified on the merged commit | Proven. The old image plus the new server package is what a Windows node runs (F-13) |
| AC-003 | API-12 `API-12-computer-live.log`, `CMP-01-agent-runtimes.json`, `CMP-09-agent-runtimes.json` | `Tests  9 passed (9)`; temporary: checks off, five installed; kept: automatic on, five installed (DEC-011 a) | Proven |
| AC-004 | IMP-09 `IMP-09-e2e-update-notifications.log` (API-22); API-10 r2; API-10b | "Codex waits while its agent runs, then updates by itself"; five concurrent operations `SUCCEEDED`, `staging: []`; restart after a kill leaves `.staging` empty | Proven |
| AC-005 | API-05 `API-05-run4-cases/NI-04.json` | newest `0.177.4` `FAILED_CHECK`, installed stays `0.174.0` | Proven |
| AC-006 | NI-03; API-04b screenshot | `USE_PREVIOUS SUCCEEDED` 2.1.346 → 2.1.337, `skippedVersion WENT_BACK`; page "Went back from 2.1.346 to 2.1.337." (the swap per design DS-004) | Proven |
| AC-007 | NI-01 | automatic off: nothing installs, five shims | Proven |
| AC-008 | API-06 `API-06-upgrade.txt` | newer image copies win, no downgrade, four home markers kept | Proven |
| AC-009…AC-012 | API-01, API-03 `API-03-windows-launcher-workflow.log`, API-03b, IMP-13 | system level 3 unchanged; launcher smoke `55 PASS`, `0 FAIL`; the revision notice printed once; `283 passed` | Proven |
| AC-013 | IMP-10 | user installs unchanged | Proven |
| AC-014 | this report, "Beta Release" | — | Delivery's: see below |

- Accepted unverified risks (`DEC-*`): none. DEC-010 and DEC-011 chose real runs.
- More evidence requested: `None`.
- User check needed: `No`.

## Release Decision

- Decision: `Beta` (`v1.5.17-beta.5`, the next per `python3 scripts/release_versions.py next-beta`)
- Decided by: the founder, 2026-12-14: "Let's add requirement to do beta release for this ticket …" (SR-005, REQ-013, AC-014, DEC-012).

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `No impact` from delivery; implementation's updates checked accurate.

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-344-harnesses-on-every-node/`

## Finalization Record

- Ticket branch `codex/autobyteus-344-harnesses-on-every-node`: Secret Gate PASS before each push; pushed `9a92bb66ad..94f3d8bbbc..44fb6c1716..ea1404ce15`. Hygiene passed before the final commit.
- After verification, `origin/personal` had moved to `9d476b17dd`: refresh 2, recorded above.
- `finalize/autobyteus-344-harnesses-on-every-node` from `origin/personal` `9d476b17dd`, `git merge --no-ff` → **`4367a3156c`**. Its tree is identical to the verified ticket head `ea1404ce15`. Secret Gate on the merged state PASS.
- `origin/personal` fetched again and still `9d476b17dd`; pushed `9d476b17dd..4367a3156c`.
- The public launcher scripts (`scripts/public/docker/`) are live from `personal` at once (RELEASE.md Deployment).
- Repository finalization status: `Completed`.

## Beta Release

- Version: `v1.5.17-beta.5` (`python3 scripts/release_versions.py next-beta`; previous `v1.5.17-beta.4`).
- Git access for the official-origin checks and pushes: `gh` login `ryan-zheng-teki` (admin, per RELEASE.md). For this session only, an `insteadOf` environment variable presents the SSH alias as `https://github.com/AutoByteus/autobyteus-workspace.git`, and `gh auth git-credential` supplies the credentials (`/tmp/ab344-rel/official`). No repository config was changed.
- Checks before tagging, on `4367a3156c`:

| Check | Result | Evidence |
| --- | --- | --- |
| Desktop signing readiness | Pass. Witness `v1.5.17-beta.4`, run 49289568497 attempt 2, signing code `2be8978256`. The first attempt without the official-origin environment stopped at "Verify the official origin fetch/push destinations" | `REL-02-signing-readiness.log`, `REL-01-pretag-quick.log` |
| Licensing / hygiene | Pass | `REL-01-pretag-quick.log` |
| Secret Gate `v1.5.17-beta.4..HEAD` | Pass (72 commits) | `REL-01-pretag-quick.log` |
| Extensions catalog | Pass: keys equal, release `catalog` has the json and `.sig`, lists `voice-input` | `REL-01-pretag-quick.log` |
| Applications listing | Pass: keys equal, release `listing` complete, the built node prints `status: verified`, 2 entries | `REL-04-applications-listing.log` |
| Release smoke | **Codex failed 3 of 3 on its usage limit** ("try again at Dec 19th, 2026 11:26 AM"). Claude 3/3, Grok 3/3, Antigravity 2/2 and AutoByteus 2/2 passed. Exit 1 | `REL-05-release-smoke.log` |

- Per RELEASE.md, a quota refusal is a runtime that cannot run. No tag until the reset, or until the user waives Codex for this release; the waiver is recorded and the release notes list it as a known gap.
- Base moved again before the tag: `origin/personal` `ff73938c3b` (autobyteus module-dependency-r9: `autobyteus-application-devkit` only). The delivery records were rebased onto it (they were unpushed).
  - Rechecked on `3285e42295` (`REL-06-pretag-recheck.log`): licensing, hygiene and the Secret Gate `v1.5.17-beta.4..HEAD` (90 commits) all pass.
  - Standing from `4367a3156c`: the release smoke (server agent runs do not use the devkit) and the Extensions and Applications checks (server keys and remote catalogs unchanged). Signing readiness is rerun by the release script.
- **Waiver (the founder, 2026-12-14, relayed by the Solution Designer): "Waive for codex and grok if they have no limit".**
  - Applied: **Codex is waived for `v1.5.17-beta.5`.** Reason: the test account's ChatGPT usage limit ("You've hit your usage limit … try again at Dec 19th, 2026 11:26 AM"), not a software fault.
  - The smoke still exits 1; only the three waived Codex rows failed, and every other row passed (REL-05).
  - Grok passed 3/3, so no Grok waiver was used. Claude, Antigravity and AutoByteus are not waived and passed.
  - The beta's release notes list the waiver as a known gap.
- Beta notes with a user action: none. No ticket since `v1.5.17-beta.4` (autobyteus-100, autobyteus-101, autobyteus-840 records, this ticket) has a "What you need to do" section, and this ticket needs none. Existing nodes get dsh with their normal server update, and installed launchers keep working.

### Release results

- Release script (`bash scripts/desktop-release.sh beta --branch finalize/autobyteus-344-harnesses-on-every-node --no-push`):
  - signing readiness rerun by the script, witness `v1.5.17-beta.4`;
  - `migrations:record-released` had nothing to add;
  - release commit **`f9183fc90b`** (`autobyteus-web/package.json` 1.5.17-beta.4 → 1.5.17-beta.5) and annotated tag **`v1.5.17-beta.5`** (`REL-07-release-script-excerpt.log`).
- Push: `origin/personal` fetched and still `ff73938c3b`; Secret Gate PASS; pushed `ff73938c3b..f9183fc90b`, then the tag (2026-12-14 17:32 UTC).
- Workflows (`REL-11-release-runs.json`). The guide's triage rule applied to every failed job:

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 49349052510 | Attempt 1: Build macOS ARM64 and Build macOS Intel x64 **cancelled**, "The job was not acquired by Runner of type hosted even after multiple attempts". **Platform** (RELEASE.md names this line); publish skipped, nothing desktop published. `gh run rerun --failed` → attempt 2 **success** (publish included) |
| iOS App Store Connect Release | 49349052920 | Attempt 1: "Archive And Upload To App Store Connect" **cancelled**, same runner message, no steps ran. **Platform**. `gh run rerun --failed` → attempt 2 **success** |
| Android APK Release | 49349052537 | success |
| Server Docker Release | 49349052807 | success |

- The founder asked for the macOS reruns ("Retrigger the Mac jobs it was cancelled by github").
- GitHub release: https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.17-beta.5. Pre-release, not a draft.
  - **30 assets**, as the guide's table says: APK and `.sha256`; six server package files; Linux x64 and ARM64 AppImages with signed release records; macOS ARM64 and x64 `.dmg`/`.zip` with blockmaps; the Windows `.exe`; the WSL archive's `.json` and two parts; four `latest*.yml` (`REL-10-release-assets.tsv`).
  - Every `latest*.yml` is newer than all six server package files.
- Release notes: GitHub's generated notes, with a **"Known gaps"** section put above them for the Codex waiver (`gh release edit`; only the notes changed).
- Docker Hub (`REL-08-docker-tags.log`):
  - `autobyteus/autobyteus-server:1.5.17-beta.5` = `sha256:36d96ed27ab6…` (amd64, arm64);
  - `:beta` equal to it at the time;
  - `:latest` unchanged (`sha256:f4b4ddb919ff…`, last updated 2026-12-13).
  - Later, `v1.5.17-beta.6` (another ticket, 2026-12-15 03:16 UTC) moved `:beta` forward, as the guide intends.
- **Five agent runtimes in the published image** (`REL-09-published-image-runtimes.log`). From the registry, without a pull: the manifests of `1.5.17-beta.5` (index `sha256:36d96ed…`, amd64 `sha256:d7d470b8b138…`, arm64 `sha256:0f391dd5788b…`) both hold:
  - the install layer of `@openai/codex`, `@anthropic-ai/claude-code`, Antigravity and `@xai-official/grok` (built by run 49349052807);
  - the `agent-runtimes` layer installing `@deepseek-ai/dsh` with the private Node 24.24.0;
  - `/opt/autobyteus/system-level`.
  - The image's own build steps ran `agy --version`, `grok --version` and `dsh --version` inside it.
  - Codex and Claude Code have no version call in those steps. Their execution is proven on the image built from the same Dockerfile (API-04: all five versions from login shells as root and vncuser; API-11 and API-12).
  - Not done: a local run of the published image. `docker pull` of it hung on this machine for hours and was stopped. Recorded as a limit of this check, not a release failure.
- **Release result: Completed.** All four workflows succeeded, after platform reruns of three cancelled macOS-runner jobs.
