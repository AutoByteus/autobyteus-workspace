# Handoff Summary — applications-catalog (autobyteus-46)

Delivery's summary of the integrated, verified state. The earlier `handoff.md` is the Solution Designer's design-stage handoff and is kept as history.

## What was delivered

Settings → **Applications** now has three install ways and nothing else:

1. **The application listing**: a signed list of applications AutoByteus offers, published from its own repository `AutoByteus/autobyteus-applications` with its own key (DEC-001). Cards offer **Install**, **Update**, **Open** and **Remove**; an entry that needs a newer AutoByteus says so ("Needs a newer AutoByteus"). Install checks the package against the signed SHA-256, installs only that application and only prebuilt files; Update keeps data and configuration; Remove clears vault secrets and keeps the data.
2. **Install from a folder** (developers; today's behavior, now owner-only).
3. **Install from a file** (a released package file someone sent; a warning first; the same checks except the signature; replacing asks first).

GitHub link install is removed completely (DEC-015). Every install, update, reload and remove action is an owner action (absorbs FU-001): a paired phone is refused with `NODE_ROUTE_NOT_PERMITTED`. The signed-list, checked-download and safe-unpack code moved from Extensions to `src/distribution/` and both features use it (Extensions behave as before: AC-010).

Plus the project documents: `DESIGN.md` rule 9 gains the fourth frozen contract (the listing), `GLOSSARY.md` the listing words, `RELEASE.md` the listing's repository, key, pre-tag check and rollback.

## State

- Ticket: task size `Large`, architectural risk `High`, route `Reviewed` (architecture review ARCH-REV-004 Pass; source review CRR-006 Pass, targeted CRR-008 Pass; API/E2E API-REV-001 Fail → API-REV-002 Pass → API-REV-003 Pass at 95.4%; test-code review CRR-007 and CRR-009 Pass).
- Branch `autobyteus-46-applications-catalog`; bootstrap base `5dd41fbd33`; integrated bases `d05a365fff` (merge `e1434a8883`) and `c91d5ce471` (merge `33fbb3b016`). Checked base revision for this summary: `origin/personal` `c91d5ce471`. Merged into `origin/personal` as `80a7069dea` (`--no-ff`).
- Integration method: merge. Post-integration checks: `delivery-revision-record.md` DR-001 and DR-002; every step has a log in `evidence/DEL-*`.

## What a reader should know

- **First listing release (OA-002) is done.** After the merge to `personal` (`80a7069dea`), delivery ran "Release the listing" on `AutoByteus/autobyteus-applications` (run 47138167442, 2026-12-03, both jobs green): the release `listing` holds `applications-listing.json` (`{ "applications": [] }`) and its 88-byte `.sig`. The post-release check with the built node, built-in key and no override printed `status: verified entries: 0` and `PASS` (`evidence/DEL-29`, `DEL-30`). Before this release a node showed the list as "cannot be reached"; now it shows an empty, verified list. Ryan's recorded word covered the release (DEC-014; requirements-doc "Owner actions").
- **The AutoByteus app is not released** by this delivery: nobody asked for it (RELEASE.md default: no release). A beta (`v1.5.15-beta.N`) is available when Ryan wants it; he is told before it is tagged (solution-revision-record note 2026-12-03).
- **Unverified by design:** macOS, Windows, x64, Docker, the native file dialog; two host-limited steps of the release job (the native and signed-record units fail as uid 0, and "AppImage runs in a clean Ubuntu image" needs docker). The real signed listing is checked only after OA-002.
- **Pre-existing failures** that also fail on the base, out of scope: FU-004 (root-container unit tests; four `user-file-routes` ETag cases failed again here), FU-005 (E2E: network gate, `sqlite3`, unwritable folders), FU-007 (a web spec). FU-006 is a non-urgent source follow-up. The Solution Designer sends them on (`follow-ups.md`).
- **Where the delivery found a problem:** the first rerun plan (DR-001) found that the base's autobyteus-623 changed the shared test runtime and broke the ticket's E2E harness; implementation fixed it (IR-007, `65664eb1c3`), reviewed in CRR-008/CRR-009, rerun by API/E2E in round 3.

## Documents

Requirements `requirements-doc.md`; design `design-spec.md`; reviews and records `design-review-report.md`, `architecture-review-revision-record.md`, `code-review-report.md`, `code-review-revision-record.md`, `api-e2e-test-review-report.md`; implementation `implementation-handoff.md`, `implementation-revision-record.md`; validation `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`; delivery `docs-sync-report.md`, `release-deployment-report.md`, `delivery-revision-record.md`; follow-ups `follow-ups.md`; evidence in `evidence/` (`IMP-*`, `API-*`, `DEL-*`).
