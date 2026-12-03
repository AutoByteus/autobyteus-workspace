# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-46) | N/A | N/A | Ready for Approval | BEH-001..006; REQ-001..015; AC-001..014 | Waiting for Ryan on DEC-001 |
| SR-002 | Requirements | Ryan's decisions in the conversation, 2026-12-02 | DEC-001, DEC-014..DEC-020 | Ready for Approval | Approved | BEH-001, BEH-007; REQ-001..016; AC-001..015; SCN-005, SCN-008 | Approved by Ryan |
| SR-003 | Design | Architecture design after approval | N/A | N/A | Design Ready | all | Large / High; contract validated by prototype |
| SR-004 | Requirements + Design | ARCH-REV-001 (Fail), round 1 | AR-001..AR-005 | Approved / Design Ready | Approved / Design Ready | REQ-002, REQ-003, REQ-013, DEC-012, DEC-018, AC-012 (wording); BEH-007/SP-5 order | Requirements amended within Ryan's direction; design revised |
| SR-005 | Design | ARCH-REV-003 (Fail; supersedes ARCH-REV-002 Pass), round 3 | AR-006..AR-009 | Design Ready | Design Ready | REQ-014/AC-013, REQ-006, REQ-016, REQ-013, REQ-012 (ownership only; no behavior change) | One owner per decision |
| SR-006 | Requirements | CRR-001 (code review Fail), CR-003 | CR-003 | Approved | Approved | REQ-001 (UI row content) | Row wording corrected; no design or code change |

## Revision Entries

### SR-001 — Requirements baseline for the Applications catalog

- Phase and classification: Requirements, `Initial Baseline`
- Triggering input: Task autobyteus-46 from `/project_task_manager` (Ryan's direction via the autobyteus-36 designer, 2026-12-02)
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements `Ready for Approval`; design not started
- IDs affected: BEH-001..006, UC-001..006, REQ-001..015, AC-001..014, SCN-001..007, DEC-001..014
- Scenario-basis changes: N/A (baseline)
- Why recorded: first coherent baseline, presented to Ryan for DEC-001
- Canonical sections changed: all (new)
- Supplemental artifacts: Task context proposal (input only)
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline)
- Approval impact: pending; DEC-001 needs Ryan (security/owner-action choice of catalog repository and key)
- Behavior-defining supplement versions: none
- Affected design/review basis: N/A
- Post-design classification: N/A
- Applied handoff-rule outcome: N/A
- Downstream impact: N/A
- Remaining gaps: DEC-001; DEC-014 at delivery
- Next action: ask Ryan; on approval, architecture design

### SR-002 — Approved requirements: listing, folder and file installs; GitHub link removed

- Phase and classification: Requirements, `Refinement`
- Trigger: Ryan in the Solution Designer's conversation, 2026-12-02: asked whether the package import is still needed; "there is actually no install from GitHub"; how to use another person's app; marketplace vision (future, autobyteus.com not involved now); "I like your suggestion 1 2 3"; confirmed the three install ways; "as long as the bigger direction is correct you can continue".
- Prior status: Ready for Approval (SR-001). Current: Approved.
- IDs affected: DEC-001 (A, own repository and key), DEC-014 (empty listing release, yes), DEC-015 (GitHub link install removed, no compatibility), DEC-016 (install from a file), DEC-017 (GitHub URL now), DEC-018 (publisher-prefixed IDs; open format), DEC-019 (all install actions owner-only; FU-001 absorbed), DEC-020 (file install identity); BEH-001 changed, BEH-007 new; REQ-001, 002, 003, 007, 008, 010, 011, 015 changed, REQ-016 new; AC-005, 008, 009, 014 changed, AC-015 new; UC-004, 006 changed, UC-007, 008 new; SCN-008 new.
- Intended behavior changed: Yes (from SR-001).
- Approval: Ryan (user), conversation of 2026-12-02; the exact baseline is `requirements-doc.md` at SR-002.
- Next action: architecture design.

### SR-003 — Architecture design

- Phase and classification: Design, `Initial Baseline` of the design
- Trigger: approved SR-002.
- Current status: requirements Approved (unchanged); design Ready.
- Design: `design-spec.md` (data contract C-1..C-4 validated by `probes/listing-contract-prototype.mjs`; `src/distribution/` extracted from Extensions; listing subsystem; archive installer; owner gate; GitHub removal; catalog repository and founder setup script as S6 with owner action OA-001).
- Requirements impact: none. Two design details differ from words used with Ryan, without changing intended behavior: no listing-level format version (per-entry `requires` with the unknown-key rule does the job); the release tag is `listing`.
- Project documents: `DESIGN.md` rule 9 third exception (application listing contract frozen across versions); `GLOSSARY.md` Applications terms (application catalog, application listing, listing entry, listing ID, application package file, install kinds).
- Classification: `task_size` Large, `architectural_risk` High (design-spec "Task Size And Architectural Risk").
- Follow-ups: FU-002, FU-003 (FU-001 absorbed).
- Next action: handoff per rules (Architecture Design Complete).

### SR-004 — Revision after architecture review ARCH-REV-001

- Phase and classification: Requirements `Refinement` (AR-001, AR-002) and Design `Refinement` (AR-003..AR-005)
- Trigger: `design-review-report.md` round 1, `Fail`, from `/architecture_reviewer`
- Prior status: requirements Approved (SR-002), design Ready (SR-003). Current: requirements Approved (SR-004), design Ready (SR-004).
- AR-001 (Requirement Gap): REQ-003 and DEC-018 said the listing file carries a format version; the design has none. Decided: REQ-003 now says the listing file carries **no file-level format version**; each entry declares what it needs in `requires`, and an entry with a `requires` key the node does not know shows "Needs a newer AutoByteus". DEC-018 updated. Reason: a file-level version would have no reader that changes behavior (Principle 17); per-entry `requires` covers growth and future paid apps (prototype shows the rule).
- Approval of the amendment: by the Solution Designer within Ryan's approved direction ("as long as the bigger direction is correct you can continue"). It changes no user-visible behavior and meets the goal Ryan approved (older AutoByteus versions keep working while the listing grows: they show newer entries as "Needs a newer AutoByteus"). Ryan informed in the Solution Designer's conversation. SR-003's "Requirements impact: none" was wrong and is superseded by this entry.
- AR-002 (wording): REQ-002 now names `applications-listing.json` (+ `.sig`) on release `listing` of `AutoByteus/autobyteus-applications`; DEC-012/REQ-013/AC-012 use `AUTOBYTEUS_APPLICATIONS_LISTING_URL` and `AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY`; a vocabulary note maps "the list" to the application listing; external-contract row, AC-014, SCN-007 and the UI line (reviewer suggestion: package file name instead of "file version") follow. No behavior change.
- AR-003 (Design Impact): design-spec LS-1 now stages into a unique folder under `<data>/application-packages/.staging/` (same filesystem as the roots), with `moveToPending` and `discard`; new "Install from a file: order" (stage → application id → package ID → busy → record check → 409 with discard | move to `<root>.new` → validate → transition → release, discard on any refusal); listing order stated; busy-set text corrected; leftover staging cleared at start.
- AR-004 (non-blocking): Persisted Data now says a GitHub row's root is rediscovered as a folder install under a new package ID; RSK-001 widened (older reader needs `normalizedSource`, so it drops all rows after the new writer writes; folder installs keep their path-derived package ID).
- AR-005 (non-blocking): `downloadChecked` `maxBytes` optional, Extensions pass none, extension message wording kept.
- Canonical sections changed: requirements-doc Document Status, Requirements (vocabulary note, REQ-002, REQ-003), UI line, External Contracts row, AC-014, SCN-007, DEC-012, DEC-018, Architecture Phase Input; design-spec Approval Basis, deliberate deviations, validation note, SP-5, LS-1, listing order, file-install order, busy set, owner table row, `downloadChecked`, Persisted Data, RSK-001, tests; investigation-notes findings (AR-004, AR-005 evidence).
- Project documents: unchanged (DESIGN.md rule 9 exception and GLOSSARY already use "listing" and say nothing of a format version).
- Classification: unchanged, Large / High.
- Next action: re-review by `/architecture_reviewer` (AR-001..AR-003, AR-004/005 text).

### SR-005 — Single owners after architecture review ARCH-REV-003

- Phase and classification: Design `Refinement`; requirements unchanged (Approved, SR-004)
- Trigger: `design-review-report.md` ARCH-REV-003, `Fail` (Design Impact), which supersedes ARCH-REV-002's Pass under the reviewer's updated scorecard (any Medium finding fails) and the user's request that ownership be checked closely
- AR-006 (Medium): install state had two owners. Now `ApplicationPackageCommandService` decides busy / already installed / not installed under the busy lock for every kind (listing and file). `ApplicationListingService` keeps only the listing decisions, in order: verified → listed → runnable (`requires`) → (Update) higher version → command; it reads records and `isBusy` for the view only. Design-spec: Task Design Health line, SP-2 narrative, owner table, "Install from the listing" order, busy set, ownership boundaries, tests.
- AR-007 (Medium): the developer-override rule was copied. Now one `readSignedListSource(env, { url, publicKeyPem, urlVariable, publicKeyVariable })` in `src/distribution/signed-list-source.ts`; `extension-catalog-source.ts` and `application-listing-source.ts` keep only constants. File mapping and S1 updated.
- AR-008 (Low): the `requires` rule is owned by `application-listing-entry.ts` and applied by the service; the upload size limit is owned by the route's `bodyLimit` (and the download's `maxBytes` for the listing), no longer also by stage step 1.
- AR-009 (Low): `unpackPackageArchive(bytes, targetDir)` owns the temporary archive file for both installers; LS-1 updated.
- Intended behavior changed: No. API: unchanged.
- Implementation note: implementation is already under way; the implementation engineer adapts the affected code (listing service preconditions, command service record checks, override rule, unpack input) after the re-review passes.
- Classification: unchanged, Large / High.
- Next action: re-review by `/architecture_reviewer` (AR-006..AR-009 only).

### SR-006 — "Install it yourself" rows show no version (CR-003)

- Phase and classification: Requirements `Refinement` (Requirement Gap, Low)
- Trigger: `code-review-report.md` CRR-001, CR-003, from `/code_reviewer`
- Problem: the UI requirements line (written at SR-004, where I took the reviewer's suggestion to drop "file version" but wrote "name, version, …") listed a version for folder and file install rows. Neither has one: the manifest has no version field and DEC-003 keeps the version only in listing entries and `LISTING` records; C-3 gives `FILE` only `fileName`.
- Decision: the rows show the name (folder name, or the application id for a file install), how it was installed, the folder path or package file name, Reload for folders and Remove; no version. No new data source is added: reading a display name or version from the package is not something the approved contract provides, and adding it would be a contract change outside this ticket's need.
- Approval: Solution Designer within Ryan's approved direction; it corrects a detail to what the approved contract can show, no change to what the owner can do. Ryan informed.
- Design: unchanged (design-spec SR-005; implementation handoff deviation 2 matches). Code and docs: no change needed (`autobyteus-web/docs/applications.md` names no version for these rows).
- Classification: unchanged, Large / High.
- Next action: decision to the implementation engineer (round 2 of code review carries it) and reply to the code reviewer; OA-001 still waits for Ryan.

### Note 2026-12-03 — Ryan delegates the owner actions (no revision of intent)

- Ryan in the Solution Designer's conversation: "whatever you can do then you'll do it … I will only do the stuff that when you for example when you want me to step in … you are in Control you can plan and you can dedicate".
- Effect: his word covers OA-001 (the Solution Designer runs `founder-setup-applications-repository.sh --visibility public` itself, as in autobyteus-657) and OA-002 (release of the empty listing at delivery). The AutoByteus release kind is still chosen at verification; the Solution Designer proposes a beta (`v1.5.15-beta.N`) and tells Ryan before it is tagged.
- The script assumed Ryan's Mac paths; this team runs in a Linux container whose workspace is a Mac folder mounted at `/home/autobyteus/workspace`. Asked the implementation engineer to derive the paths and accept the https origin, with stub validation, before the run. The private key will live in the container's `/root/autobyteus-applications-listing-key` (700/600) until Ryan backs it up; that backup is the one step he does.
- Requirements and design unchanged.
- Outcome 2026-12-03: Ryan confirmed ("now you can continue … you have the github command"). The implementation engineer adapted the script (commit 3b6e586f66, stub validation IMP-31). The Solution Designer ran it at 08:08Z: all OK. `AutoByteus/autobyteus-applications` is public; main is at 3753196; the secret `APPLICATIONS_LISTING_SIGNING_KEY` is set; GitHub check run 47063857271 passed; public key fingerprint SHA256:691c15d153e0f7fc4bd6e20c357742fc5f7ec1b0a20f93cabba2111b6d30bd36. Output (no secret): `evidence/OA-001-founder-setup-run.txt`. The public key was sent to the implementation engineer. The private key file is at `/root/autobyteus-applications-listing-key/listing-signing-key.pem` until Ryan backs it up; no agent opened it.
- 2026-12-03: Ryan: "backedup" (private key backed up in his password manager). The Solution Designer deleted `/root/autobyteus-applications-listing-key` without opening the file; absence verified. The only copies of the private key are Ryan's backup and the GitHub secret.
