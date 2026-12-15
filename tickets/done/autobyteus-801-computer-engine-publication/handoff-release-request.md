# Release Request: autobyteus-801 — publish the Computer Engine package and signed catalog entry, then test the published extension on the Mac

- Package identifier: `autobyteus-801-computer-engine-publication`
- Project Task: `autobyteus-801` in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (read it again with `get_project_task` before acting and before reporting: comments added later change the direction)
- Classification: `Release Requested` (no software change; nothing to design)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), relaying the founder's direction
- Written by: Solution Designer (run `solution_designer_12e15987b30649f2ab78f2b05d005a3e`), 2026-12-15
- Results go back to: Solution Designer (`/solution_designer`), which reports to the PM

## 1. The request in the user's words

From the Task description (2026-12-15), verbatim:

> User clarification 2026-12-15: RELEASE FIRST. Publish the extension and catalog without waiting for post-release Mac tests. Report publication immediately. Test afterward as below. Any bugs found in testing go back to the PM for separate bug tickets with evidence, not fixes in this release task. Escalate critical risks immediately.
>
> User direction 2026-12-15 supersedes prior order and comments: “merge the 805 and 801” and “first release the extension ... then you can see it”. Authorizes Computer Engine package and signed public catalog publication, then live Mac verification by the original engineering team. No separate founder pre-test or new desktop release. Users can access the package before the real Mac check.

Latest Task comments (2026-12-15):

> User 2026-12-15: merged autobyteus-805 here, replacing the pre-publication Mac check with post-publication testing. Approved publication and dispatch to original 770/808 team when available.
>
> User 2026-12-15: “Release first.” Keep post-publication testing; any bugs found go into separate tickets, not the release scope. Supersedes earlier fix-in-801 requirement.
>
> User 2026-12-15: “Now delegate the task for releasing the computer engine”. Dispatched immediately to fresh software engineering team while 843 handles desktop beta. Extension package and signed catalog only, then live verification; separate bug tickets.

Note: another team (843) is cutting a desktop beta at the same time. Do not touch it, and expect extra load on this Mac during Phase B.

**The founder's word to publish is given** (README "Nothing is released without the founder's word"; RELEASE.md "AutoByteus Extensions"): the package `computer-engine-v1.0.0` and its catalog entry. Nothing else is authorized: **no desktop/app release, no other extension, no update to the user's nodes, no change to the catalog key.**

Done when (Task): publication and listing verified, post-release test results and cleanup reported, and any bugs handed off for separate tickets. Test failures do not require fixes in 801.

## 2. Workspace

| Item | Value |
| --- | --- |
| Records worktree (workspace repo) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-801-computer-engine-publication` |
| Records branch | `finalize/autobyteus-801-computer-engine-publication`, from `origin/personal` `4e0cf3e49e` (2026-12-15 15:53 UTC) |
| Ticket folder | `tickets/in-progress/autobyteus-801-computer-engine-publication/` (this file, `follow-ups.md`) |
| Records finalization target | `origin` / `personal` (records only: release report, test evidence; RELEASE.md Finalization Target and Secret Gate apply) |
| Release repository | `AutoByteus/autobyteus-extensions`, branch `main` |
| Release base (extensions) | `origin/main` **`79126723dc07a0b046d60f6c78016b5c2664f30b`** (merge of autobyteus-27, 2026-12-15 04:30 +0100) |
| Local extensions checkout | `/Users/normy/autobyteus_org/autobyteus-extensions` is on `main` at `c279b6a`, **6 behind**; do not release from it as is. Use a fresh worktree or fast-forward after checking it has no local changes |

The release base contains, in this linear order (checked with `git log origin/main`): the stamp fix `331725ecd9` (792 SR-002; **`d46741823d` alone must not be used**), the Ubuntu network-wait fix `8b1482d`/`c279b6a` (792 A2), and the Linux x64 build with the stricter Mac paths `dd62a91`…`b837020` (autobyteus-27). If `origin/main` has moved past `7912672` when you start, stop and ask me: the founder's word covers what was reviewed, not later commits.

## 3. What I checked before handing off (Solution Designer, 2026-12-15)

| Check the Task names | Finding | Evidence | Blocker? |
| --- | --- | --- | --- |
| Package not yet published | No `computer-engine-*` tag or release exists; the catalog lists only `voice-input` 1.0.0, `private-network-tailscale` 1.1.0, `private-network-own-vpn` 1.0.0 | `git ls-remote --tags origin`; `gh release list --repo AutoByteus/autobyteus-extensions`; `git show origin/main:catalog.json` | — |
| Package version | `computer-engine/extension.json` is `1.0.0`, `contractVersion: 4`, `provides: "computer-engine"`, `offeredOn: "every-node"`, `platforms: ["darwin-arm64","linux-x64"]`; 1.0.0 was never released, so no bump is needed: tag `computer-engine-v1.0.0` (README "The Computer Engine's order") | `git show origin/main:computer-engine/extension.json` | No |
| App supports contract v4 (app released first, per README order) | `SUPPORTED_CONTRACT_VERSIONS = [1,2,3,4]` at `v1.5.16`, `v1.5.17` (Latest), `v1.5.18-beta.1`, `-beta.2`, `-beta.3`. Older apps (≤ 1.5.15, and 1.5.16-beta.6…9 with [1,2,3]) show "Needs a newer AutoByteus"; that is the contract's designed answer, not a defect | `git grep SUPPORTED_CONTRACT_VERSIONS <tag> -- autobyteus-server-ts/src/extensions` | No |
| Linux app side (a7a92da758) in the released app | `a7a92da758` is an ancestor of `v1.5.17` | `git merge-base --is-ancestor a7a92da758 v1.5.17` | No |
| FU-808-04 / autobyteus-818 (more than one file for an extension's server part) | **Decided by me, within the direction: not a release blocker.** Publishing this package changes no contract: contract v4 is already in every app since v1.5.16. The package ships one `server/index.mjs`, which every v4 app loads. Multi-file support, if built later, is a loader/packer change that a later package would declare with a later contract version (older apps then say "Needs a newer AutoByteus" for that version only); nothing published now forecloses it. It stays a code-structure follow-up in 818 | `computer-engine/extension.json`; README "Layout" (§4 one module); 808 code review CRR-004 | No |
| FU-770-07 / autobyteus-802 (first `create_computer` on a fresh engine is slow) | **Decided by me, within the "release first" direction: not a release blocker; a known risk stated in the report.** Measured 126.9 s on the Mac (770 CEL-03, `firstReadyMs` with the image pull; second ready 2 s) and > 5 min on a Linux host (27 API-11i). An agent whose tool call gives up at 60 s (or an HTTP client at 300 s) gets an error while the node keeps creating; a retry finds the computer. No data loss, no security impact. The post-release test measures time to ready on the real package; a result there goes to the PM as evidence for 802 | 770 `api-e2e-execution-coverage-report.md` CEL-03; 27 `follow-ups.md` FU-27-04 | No (risk) |
| Package defects from the Linux review | Stamp rule cleared at `331725ecd9` (Linux SR-014 31/31); network-wait fix at `c279b6a`; both in the base | Task comments 2026-12-13 | No |
| Real Mac VM run of the latest package code | **Not done** on `b837020`/`7912672` (only 86/86 scripted tests). The founder moved it after publication (merged 805). Users can install before it; that is his accepted order | Task comments 2026-12-15 | No (by the founder's direction) |
| Windows exposure | **Note.** The Windows app (in `v1.5.17`) runs its node in its own WSL Linux (`linux-x64`, not a container), and on a *new* install's first start `useFirstStartEngineInstall` installs the Computer Engine automatically when the catalog offers it (792 DEC-004, the founder's design). Once listed, new Windows installs will install the Linux build inside WSL; existing Windows installs see an installable card. Nested KVM/computers inside WSL were never proven (792 delivery: "B6 … the nested part waits for 800"). Install checks `/dev/kvm` and QEMU before downloading and shows a failed Install with the reason if missing, so the worst case is a failed or non-working engine, not data loss. This matches the founder's design, so it is not a choice for him now; it is recorded as follow-up FU-801-01 | `v1.5.17:autobyteus-web/composables/useFirstStartEngineInstall.ts`; 792 `release-deployment-report.md` row B6; 792 requirements REQ-B1 | No (risk, follow-up) |
| Published v1.5.17 release notes | They say "There is no Computer Engine to install from the extension catalog, including on Apple silicon and Linux x64 … The Windows Linux setup is not a Computer Engine either." After publication this is out of date. Editing a published release's notes is not part of this request; recorded as FU-801-02 for the PM/founder to decide | `tickets/done/autobyteus-846-stable-release/release-notes.md` | No |
| Host load right now | `uptime` load 35.9 / 24.9 / 26.4 at 17:05 local. Respect TESTING.md's load gate before the real VM run | `uptime` | — |

No actual release blocker found. Nothing here needs the user before publication.

## 4. Phase A — publish (do this first; report it at once)

Follow `RELEASE.md` → "AutoByteus Extensions" and the extensions `README.md` → "Releasing" exactly; keep every workflow, signing, compatibility and safety check. Order: package, then catalog.

1. **Package.** Tag `computer-engine-v1.0.0` on `7912672` and push the tag. *Release an extension* tests, packs and publishes `computer-engine-1.0.0.tar.gz` and its `.sha256` (never Latest). Triage any failure (RELEASE.md "Triage every pipeline failure first"); a failure that is ours stops the release and comes back to me — do not change package code in this task.
2. **Verify the package assets:** download both, check the SHA-256, check the packed `extension.json` equals `origin/main`'s and the packed `server/index.mjs` equals the tagged source.
3. **Catalog entry.** Append one entry to `catalog.json`: the package's `extension.json` fields (including `provides`, `platforms`, `translations`) plus `packageUrl` `https://github.com/AutoByteus/autobyteus-extensions/releases/download/computer-engine-v1.0.0/computer-engine-1.0.0.tar.gz` and `sha256` from the release's `.sha256`. **Leave the three existing entries byte-for-byte unchanged.** Run `node scripts/check-catalog.mjs` locally, run the Secret Gate equivalent on the change, merge to `main`.
4. **Run *Release the catalog*.** It checks each listed package, signs with `EXTENSIONS_CATALOG_SIGNING_KEY` (checked against `catalog-public-key.pem`) and replaces the `catalog` release assets. No agent reads or handles the private key.
5. **Verify the public catalog:** `gh release view catalog --repo AutoByteus/autobyteus-extensions --json assets`; download `extensions-catalog.json` and `.sig`, verify the signature with `catalog-public-key.pem` (fingerprint `SHA256:75d4d2f80ed35374e7956d736aed66111e3eac76b911eb2367428a27dc64ad4c`), and that the app's built-in `EXTENSIONS_CATALOG_PUBLIC_KEY_PEM` at `v1.5.17` equals it; the catalog has four entries, the three old ones unchanged.
6. **Visibility on a compatible app:** with released `v1.5.17` code and the built-in key, no catalog override, confirm the node's catalog shows `computer-engine` as offered on an Apple silicon Mac (and the three old entries unchanged). This can be the first step of Phase B's isolated instance.
7. **Report publication immediately** to me with `send_message_to` (interim, before Phase B): tag, release run ID and result, asset names and SHA-256, catalog run ID, signature verification, entry count, the visibility check. I relay it to the PM at once.

## 5. Phase B — post-release live Mac verification (the merged autobyteus-805)

From the Task, verbatim:

> Merged 805 after publication: use released app and real public catalog, isolated instance/data on existing Apple silicon Mac account under TESTING.md and docs/isolated-app-instances.md. Verify Settings → Extensions card, install to On, startup of real VM, computer creation/use and suites, time to ready, folder sharing, stop/restart, turn off/remove and cleanup. Capture timings, quarantine/permission issues, errors and nonsecret evidence. Existing account is not proof of clean-account install. No new account, system changes, personal app/data, Docker Desktop, keys or other nodes touched. Respect load and test vault rules. No bypassing prompts.

- The released app is `v1.5.17` (Latest) for Apple silicon. Use `docs/isolated-app-instances.md` for an instance with its own data folder and ports; never the user's own app, data or nodes.
- Read TESTING.md first (load gate, test vault, isolated instances). ~~If load blocks the run, wait and record it; do not override the gate.~~ **Corrected 2026-12-15 (PM, founder's standing rule `/Users/normy/.autobyteus/server-data/memory/semantic-global/founder-rule-machine-load.md`):** no pause, quiet window or wait loop for the load without the founder's permission. Read `uptime`, record it, and run anyway: one heavy job at a time, capped workers, one browser probe at a time. Keep the founder's live app and Docker untouched. Report the card's actual visibility and the first-computer timings as separate results.
- Who runs it: the user asked for "the original engineering team"; inside this team, run it yourself or route it under your own handoff rules (API/E2E owns live executable validation). Earlier Mac VM evidence and procedures: `tickets/done/autobyteus-770-computers-without-docker/` (CEL cases, `release-deployment-report.md`) and `tickets/done/autobyteus-808-share-any-folder/`.
- Record per step: pass/fail, exact UI texts, timings (Install duration, engine start to ready, first `create_computer` to ready — evidence for 802, second create), quarantine/Gatekeeper or permission prompts (accept nothing on the user's behalf; a prompt that needs the founder is recorded and the step stops), errors, and what remained on disk after Remove. Evidence is nonsecret.
- **Bugs are not fixed in 801.** Each bug or failure becomes a row in `follow-ups.md` with evidence (what, where, steps, logs, why), and comes back to me; I send them to the PM for separate tickets. A **critical** risk (data loss, security, a machine deleted or a user's files touched, a VM that cannot be stopped) is reported to me at once, while the run continues or stops safely.
- **Cleanup:** turn the engine off, Remove it, stop and remove the isolated instance and its data, confirm no VM or `limactl` process and no leftover folders remain; record it.
- The existing account is not proof of a clean-account install: the report says so.

## 6. What comes back to me

`Delivery Completed` with: release report (Phase A evidence and the Phase B test report with timings, evidence paths, cleanup), the follow-ups rows (bugs found plus FU-801-01/02), records committed on `personal` per RELEASE.md, worktree cleanup state. Interim message at step A.7.

## 7. Sources

- Task `autobyteus-801` (description and comments, read 2026-12-15)
- `RELEASE.md` (sections "AutoByteus Extensions", "Extensions catalog check", "Secret Gate", "Triage every pipeline failure first") on `origin/personal`
- `AutoByteus/autobyteus-extensions` `README.md` at `7912672` ("Releasing", "Computer Engine")
- `tickets/done/autobyteus-770-computers-without-docker/` (release-deployment-report, CEL-03, FU-770-07)
- `tickets/done/autobyteus-808-share-any-folder/code-review-report.md` (FU-808-04, CRR-004/005)
- `tickets/done/autobyteus-27-computer-engine-linux/` (FU-27-04, design-spec)
- `tickets/done/autobyteus-792-windows-computer-engine/` (REQ-B1, DEC-004, DEC-022, release-deployment-report B6)
- `tickets/done/autobyteus-846-stable-release/release-notes.md`
- `TESTING.md`, `docs/isolated-app-instances.md`

## 8. Route

Classified `Release Requested`; handoff rule → `/delivery_engineer`. Delivered 2026-12-15 to run `delivery_engineer_b2e1175e65254674b7d718e5e8592de1`, with this file and `follow-ups.md` attached.
