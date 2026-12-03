# Implementation revision record: autobyteus-725 (small-reds-725)

| ID | Date | Basis | What changed | Result |
|---|---|---|---|---|
| IR-001 | 2026-12-03 | Round A: REQ-A1..A4, DEC-A1..A5, SR-001..SR-003 | Test code only (21 files). A4: `origin` on test-built `TURN_STARTED` events (51 sites in 15 files). A2: the credential-proxy Team cells wait for `CONNECTED`. A3: probe reads Org members through `units`, waits for turns by status. A1b: the probe test uses the shared wait and timeout; the probe helper and the live-refresh raw watch rewrite their sentinel until the new FSEvents stream reports it. RC-13: launches counted before `alpha.start()` (638's boot restore). | Unit suite green; A2 7/7 runnable (control red without the fix); A3 RSM-01..07 Pass; A1b 4/4 and 10/10 at load 38. A1 file not run (load). Round stopped once on a product finding (Org send banner, now autobyteus-727); PM decision DEC-A5: commit Round A as scoped, RC-12 to Round C. |
| IR-002 | 2026-12-03 | CRR-001 CR-001 (Local Fix; F-01 of API-REV-001) | RC-13: counts back after `alpha.start()`; the owner stops the solo delegator and alpha's Team before the first alpha stop, and the Team before the cold one; alpha's running-run record is asserted to hold neither at each restart. Org roots are never recorded (638 DEC-004). Every assertion kept. | Whole two-server file at load 11: 61/61 (RC-13 and RC-12 green). |

## IR-001 notes

- **Stop and resume.** A3's screenshots showed the Org send "connection lost" banner on a delivered message. It was reported to the Solution Designer at once and the round held. The PM then decided option (b), DEC-A5 / SR-003: commit A4, A2, A3's probe fix, A1b and RC-13; move RC-12 to Round C; the banner is autobyteus-727.
- **Temporary material, none committed:**
  - The RC-12 diagnostics: patch kept in `evidence/A1-apply-diagnostics.py`; reverted from `src`; the build holding them deleted.
  - The A4 throw probe: source in `evidence/A4-turn-origin-throw.probe.test.ts`; the copy under `tests/` was removed after its run.
  - The A2 fake-GitHub copies: generator in `evidence/A2-make-github-fake.py`; both copies under `tests/` removed after their runs.
- **Superseded evidence kept under clear names:**
  - `IMP-A1b-01-os-file-event-probe-before-helper-rewrite.log`
  - `IMP-A1b-02-live-refresh-suite-single-sentinel-write.log` and `A1b-live-refresh-receipt-single-sentinel-write/`, a pass with a single sentinel write, before the rewrite fix.
- **Refresh:** done on `4a8c53c0f4`, then rebased at commit time onto `cea3d26c5b` (autobyteus-710; no shared file). Meeting-point rerun 17/17 files and typecheck at baseline. 688 Part B has not landed.
- **Rule files:** no change and no proposal.
- **Cleanup:** deleted by exact name: `/tmp/t725/{a1-evidence,a1b-evidence,a3-out,home-a1,home-a1b,home-a2,home-a3}/`, `/tmp/t725/{apply-a1-diagnostics.py,fix-turn-started-origin.py,make-github-fake.py,run.sh,scan-turn-started.py,suite-at-head.ts,zz-725-github-fake-control.probe.e2e.test.ts,zz-725-github-fake.probe.e2e.test.ts,zz-725-turn-origin-throw.probe.test.ts}`, then the empty `/tmp/t725`. Also `autobyteus-server-ts/dist` (it held the diagnostics). No background task or process of mine is running.
