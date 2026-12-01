# API/E2E Test Review Report — application-configuration-follow-ups (autobyteus-39), Round A

## Review Meta

- Review Round: 1
- Trigger: API/E2E `Pass` (API-REV-001, evidence commit `5246d7c53a`, product code `8bc8a19c1f`), Medium / High → proportional test-code review
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002; REQ-001…REQ-007, AC-001…AC-008, QR-001)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec Reviewed As Context: `design-spec.md` (SR-002, Round A)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001…FU-003)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-001)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001, IR-002)
- Original Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: None (first test review)
- Project testing guideline(s) applied: `TESTING.md` (root), as the coverage investigation records; no conflicts. The two rules this round adds to it are reviewed below.
- Supported Product Scenario Basis Confirmed: `Yes`. Each test reproduces SCN-001, SCN-002 or SCN-004 and the governing contract QR-001 ("server tests with crafted requests"). It sends exactly the requests a sandboxed page sends, `Origin: null` plus the owner credential that the desktop attaches. The real Electron run (API-20) confirms that request shape.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-page-isolation.e2e.test.ts` | Added | AC-001, AC-003, AC-004, AC-007; QR-001; NAS-47…NAS-50 | The node itself is the barrier, proven against the built server (`dist/app.js`) with real sockets and a real worker. Covered: admission on the page's own routes; 403 elsewhere, including old routes and the descriptor; 404 for a crossed or guessed token; credential before token; no token in the output; rotation on restart; removal | 428 lines, one surface, 8 named cases API-10a…h. Mutation controls API-10m1/m2 make 10a/10c and 10d/10g fail as they should |
| `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` | Added | AC-001, AC-003, AC-005, AC-007 | Real Studio (Nuxt dev) + headless Chromium + built node, and a page on the real frontend SDK. Checks the sandbox and the origin, the handshake, the page's own query and notifications, refusals from inside the page and straight to the node, a top-level open, re-entry, removal, and no token in the console or node log | IMP-11 promoted, per the coverage plan (API-11) |
| `autobyteus-web/package.json` | Updated | — | Script `test:e2e:application-page-isolation` | Same pattern as the other probe scripts |
| `TESTING.md` | Updated | — | Two general desktop-automation rules: an owned Xvnc display when Xvfb is missing; attach CDP before the page creates its frames, and read the desktop credential from the window's own requests | Project rules, not tests; see Note 4 |

- No durable test file changed: `No`
- Not reviewed as durable code (ticket-owned evidence): `probes/API-desktop-probe.mjs`, `probes/API-desktop-lib.mjs`, `probes/devkit-owner-credential-preload.mjs`.

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each server case names its IDs and AC ("API-10d refuses another application's page path … (AC-003, AC-004)"). The file header lists purpose, prerequisites and the clean-environment command. The probe header lists cases a–f. Labels in loop assertions say which route failed |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Refusals assert status, code and the absent CORS grant. The write case also asserts the stored configuration did not change (`before`/`after`, no "from-an-attacker"). Admission asserts the CORS grant, the real query result and WebSocket frames from the real handlers. The log case searches every token seen. Two assertions on removal are loose (Note 1) |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reuses `buildConfigurationProbePackage` (autobyteus-37), the shared `test-runtime-bootstrap` (`startBuiltTestServer`, `reserveLoopbackPort`, owned runtime removal) and `probe-node-access.mjs`. One `Studio` helper gives `owner` / `asNullOrigin` / `descriptor`, which keeps every request's credential and origin explicit |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Unique runtime root, database, temp HOME and ports; everything is removed in `afterAll`. The server is killed on failure. The probe owns its node, Nuxt server and browser, and cleans up in `finally`. Cases share one server in order (10f reads the refusals of 10c/10d; 10g restarts it; 10h uses the new one), and the comments say so. That is acceptable for one built server per file. Note 2 names one timing window |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | One surface per file (node-side isolation; browser journey) |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Nothing disabled or skipped. The probe's direct-to-node refusals overlap API-10c on purpose: the same requests at a different layer, which AC-001's "not only the browser" asks for |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-10 and API-11 match "Durable Coverage To Add". Evidence: `API-10-…-e2e.log` (8/8), the receipt, `API-10m1/m2` (2 failures each, as expected), `API-11-…-probe-result.log` (`"result": "Pass"`). One planned item is narrower than written and not recorded as a deviation (Note 3) |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | The request shape comes from the real desktop run (API-20: Origin `null` + owner credential from the sandboxed frame), not from the test |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | The probe enters the app through Studio's "Enter application" button, with the real SDK bundled the way the devkit bundles apps. The server test imports packages through GraphQL, saves the secret through the REST route, and gets page paths only from the descriptor route, as Studio does. The "no credential" case uses a made-up bearer because the shared test setup attaches the launch credential, and the comment explains this |

## Findings

None.

Non-blocking notes for API/E2E's next edit of these files (they do not change the result):

1. **Loose removal assertions.** API-10h asserts only `not.toBe(200)` for the removed application's query and asset. The receipt shows 503 and 404. Asserting those statuses (or the gateway's refusal code) would also catch a 500 crash.
2. **One timing window.** API-10b reads the backend-route socket's `opened` frame and agent communication's `INVALID_TARGET` frame within `upgrade`'s fixed 1.5 s window. That frame needs a worker round trip (the fixture resolves a secret first). The file itself gives the server 240 s to start on a loaded host. Resolving on the expected frame, or a longer window for the admitted cases, would remove the flake risk. Refused cases return at once on `unexpected-response`, so a longer window costs nothing.
3. **Plan vs. coverage.** The coverage plan's API-10 row lists command, GraphQL and `routes/*` as admitted. The suite admits the query, the preflight and the three WebSockets. The other HTTP families and the CSP overwrite on `routes/*` are covered by the unit test `application-pages.test.ts` (NAS-47), and admission is decided by one route-prefix rule. So the proof holds, but the narrowing belongs in the execution report's deviations. There are also two no-ops: `${"/rest"}` (l.275) and `.replace("/rest", "")` on a path without `/rest` (l.422).
4. **TESTING.md placement.** The Xvnc command line is a runnable recipe. TESTING.md says such recipes live in `docs/isolated-app-instances.md#linux`. The rule itself fits here, and the CDP attach rule is a general lesson.

## Follow-ups

- Follow-ups this review added: None.
- Recorded by API/E2E, checked here, kept as follow-ups:
  - **FU-001 and FU-002** are pre-existing and untouched by this diff. FU-002 also explains why AC-006's literal wording cannot pass on the base commit either. REQ-006 is proven with the credential attached.
  - **FU-003** (Electron's own stderr line names a failed frame's URL with the token) is new exposure, since the token is new in this ticket. It is outside NA-8, which covers the logs the product keeps; those are clean (API-24, API-24-failload). The delivered design is no worse without the change, so it stays a follow-up for the Solution Designer to decide.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/applications/application-page-isolation.e2e.test.ts`, `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs`, `autobyteus-web/package.json`, `TESTING.md`
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: product code stays at `8bc8a19c1f`, as reviewed in CRR-002. Notes 1–4 are optional improvements.
