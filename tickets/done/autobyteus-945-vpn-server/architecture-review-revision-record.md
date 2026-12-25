# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, first review | SR-004 | N/A | Fail (Design Impact) | 9.0; 7 (categories 2 and 5) | AR-001 to AR-009 |
| ARCH-REV-002 | Round 2, answers to round 1 | SR-005 | Fail | Fail (Design Impact) | 9.7; 8 (category 11) | AR-001 to AR-009 resolved; AR-010 to AR-014 new |
| ARCH-REV-003 | Round 3, answers to round 2 | SR-006 | Fail | Pass | 9.95; 9.5 (category 11) | AR-010 to AR-014 resolved; AR-015 new (Low) |
| ARCH-REV-004 | Round 4, design changes after code review CRR-001 | SR-009 (and SR-007) | Pass | Pass | 9.95; 9.5 (category 2) | AR-015 resolved; AR-016 new (Low) |
| ARCH-REV-005 | Round 5, Windows | SR-012 (and SR-010, SR-011) | Pass | Fail (Design Impact) | 9.8; 8 (category 11) | AR-016 resolved; AR-017 new (Medium); AR-018 new (Low) |
| ARCH-REV-006 | Round 6, answers to round 5 | SR-013 | Fail | Pass | 10; 10 | AR-017, AR-018 resolved |
| ARCH-REV-007 | Round 7, answers to CRR-006 | SR-014 | Pass | Fail (Design Impact) | 9.8; 8 (category 11) | AR-019 new (Medium) |
| ARCH-REV-008 | Round 8, answers to round 7 | SR-015 | Fail | Pass | 10; 10 | AR-019 resolved |

## Revision Entries

### ARCH-REV-001 — First review: sound structure, missing contract and rules

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's request
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-to-architecture-review.md`; none
- Relevant solution revision IDs: `SR-004`
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: the baseline. Owners, spines, the program's place, the routes without a credential and the one-time ip range hold. Three High, five Medium and one Low finding are open.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001, AR-002, AR-003 (High); AR-004, AR-005, AR-006, AR-007, AR-008 (Medium); AR-009 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: autobyteus-834 is not merged. The module graph was built on 945 at `23c8cce933` merged with 834 at `f4e92880db`; rebuild it when either changes.

### ARCH-REV-002 — Round 1 resolved; three error cases left

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, `SR-005`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-to-architecture-review.md`; AR-001 to AR-009
- Relevant solution revision IDs: `SR-005`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: all nine findings are resolved. The walk of the new rules found three Medium and two Low findings.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-005 | C6 and DS-4: the exchange writes the link for both ways; `exchangePairingCode` is where the record is made |
| AR-002 | Open, High | Resolved | SR-005 | C8, C4, C5 compared with the card lines, problems and texts of the screens and with the strict role states |
| AR-003 | Open, High | Resolved | SR-005 | `resetShared()` at both present callers of `set({ privateNetwork: false })`; DS-9 |
| AR-004 | Open, Medium | Resolved | SR-005 | `--address` in launcher, C7 and `start` |
| AR-005 | Open, Medium | Resolved | SR-005 | one rule in D-5, C5, DS-9 and the Ownership Map. The text that comes with it: AR-012 |
| AR-006 | Open, Medium | Resolved | SR-005 | D-11, with a first check in step 2 |
| AR-007 | Open, Medium | Resolved | SR-005 | Dependency Rules; same shape as tried in round 1 |
| AR-008 | Open, Medium | Resolved | SR-005 | D-12; `GLOSSARY.md` with its entries |
| AR-009 | Open, Low | Resolved | SR-005 | C6 and security rule 4 name the 404 of `api/rest/private-network.ts:28` |

- New or remaining finding IDs: AR-010, AR-011, AR-012 (Medium); AR-013, AR-014 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: 9.0 to 9.7. Categories 5, 6 and 7 rise to 10 (AR-003, AR-007, AR-008, AR-009); category 2 to 9.5 (AR-001, AR-002 resolved, AR-014 new). Category 4 falls to 9.5 (AR-013). Category 11 stays at 8 (AR-004 to AR-006 resolved, AR-010 to AR-012 new)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: AR-011 was already in SR-004 and missed in round 1. The module graph is carried from round 1, because no source changed on either branch.

### ARCH-REV-003 — Pass

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, `SR-006`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-to-architecture-review.md`; AR-010 to AR-014
- Relevant solution revision IDs: `SR-006`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the three error cases have an owner and an answer, and both lists are complete.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-010 | Open, Medium | Resolved | SR-006 | D-9, C1 `home` and C8 now agree; unknown never means "another network" |
| AR-011 | Open, Medium | Resolved | SR-006 | Launcher, five steps, checked against `start_node`: the check stands before `docker start` and every `docker rm`; the state is written only after success |
| AR-012 | Open, Medium | Resolved | SR-006 | C5 table; the reason text is replaced only for `ownerRun` targets; the dialog opens only while another provider is on, so {from} is always known |
| AR-013 | Open, Low | Resolved | SR-006 | Boundaries names four actions; a new address ends the update, which is right |
| AR-014 | Open, Low | Resolved | SR-006 | C6 and C7 |

- New or remaining finding IDs: AR-015 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: 9.7 to 9.95. Categories 2 and 4 rise to 10 (AR-014, AR-013), category 11 to 9.5 (AR-010 to AR-012 resolved, AR-015 new)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the launcher's port check was not run; see Residual Risks. The module graph is carried from round 1.

### ARCH-REV-004 — Pass: one clock, and codes refused by name

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 4, `SR-009`
- Triggering role, report path, and finding IDs: `/solution_designer`; `code-review-report.md` (CRR-001); CR-945-02, CR-945-03
- Relevant solution revision IDs: `SR-009`; `SR-007` changed only the release order
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: both rules hold in every order of events walked. Reviewed: the changed parts of the contract and the design, against the built program. The rest is carried.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-015 | Open, Low | Resolved | IR-001 | `scripts/public/docker/autobyteus-docker.d/bash/vpn.sh:13` and `powershell/Vpn.ps1:15` say `vpn --port <port>` |

- New or remaining finding IDs: AR-016 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: overall unchanged. Category 11 rises to 10 (AR-015), category 2 falls to 9.5 (AR-016)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: rounds 1 to 3 did not ask which network a lookup was made on; the code review found it. One rare case is accepted, see the report.

### ARCH-REV-005 — Windows: Start is right, Phone Setup misses one rule

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 5, `SR-012`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-to-architecture-review.md`; API/E2E's question on Windows, no finding ID
- Relevant solution revision IDs: `SR-012`; `SR-010` (the shown name) and `SR-011` (order of work) change no design
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: no Start in the Windows app holds on every way to start. Phone Setup in WSL's `nat` mode loses the tabs, and with them the owner of "which way is selected".

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-016 | Open, Low | Resolved | IR-001 and later | `data-contract.md` C8 holds the three sentences: the saved home address, the report after the lookup's answer, and the lookup at a save that counts at once |

- New or remaining finding IDs: AR-017 (Medium), AR-018 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: overall 9.95 to 9.8. Category 2 rises to 10 (AR-016); category 9 falls to 9.5 (AR-018), category 11 to 8 (AR-017)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: this review missed the Windows case itself in rounds 1 to 4. No real Windows computer has run any of it.

### ARCH-REV-006 — Pass: Phone Setup on Windows selects the VPN itself

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 6, `SR-013`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-to-architecture-review.md`; AR-017, AR-018
- Relevant solution revision IDs: `SR-013`, `SR-012`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the panel owns the choice of the way where it has no tabs. The Windows paths were walked again, with a reload that fails and with a Docker node's window.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-017 | Open, Medium | Resolved | SR-013 | `design-spec.md`, "Phone Setup on a Windows computer": `vpn` selected after every load, ready or not; name as heading and label; two rows in the Design Walk. Fits `PhonesPanel.vue`, the only caller of `load()` |
| AR-018 | Open, Low | Resolved | SR-013 | D-13 and DEC-012 (Docker, PowerShell `vpn`); the guide's row; `docs/remote_access.md` in the web mapping; the card only in `nat`; C5 `host()` reworded |

- New or remaining finding IDs: none
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: overall 9.8 to 10. Categories 9 and 11 rise to 10
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: nothing of it is built or run; no real Windows computer until the beta.

### ARCH-REV-007 — The last answered address needs the present port too

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 7, `SR-014`
- Triggering role, report path, and finding IDs: `/solution_designer`; `code-review-report.md` (CRR-006); CR-945-09, RG-1; FU-011 in part
- Relevant solution revision IDs: `SR-014`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: the firewall sentences (D-14) and the server's name (D-16) hold. `lastAnswered` (D-15) heals a wrong name alone. Together with a new port it does not, measured in a throwaway copy of the program (`evidence/ARCH-REV-007-probes.txt`).

#### Prior Finding Resolution

None was open.

- New or remaining finding IDs: AR-019 (Medium)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: overall 10 to 9.8; category 11 falls to 8 (AR-019)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: whether macOS asks again after an update of the program; `--hostname` was not run.

### ARCH-REV-008 — Pass: the old address is tried at the present port too

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 8, `SR-015`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-to-architecture-review.md`; AR-019
- Relevant solution revision IDs: `SR-015`, `SR-014`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the order to try and the moment of writing `lastAnswered` are exact. Both suggestions of round 7 were taken.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-019 | Open, Medium | Resolved | SR-015 | `data-contract.md` C1, "Order to try" and "Written"; the combined case in the Design Walk; AC-016 asks for a network that drops packets as a home router does. The same addresses came back in 4.1 s in `evidence/ARCH-REV-007-probes.txt` (variant B) |

- New or remaining finding IDs: none
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: overall 9.8 to 10; category 11 rises to 10 (AR-019)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: whether macOS asks again after an update of the program; `--hostname` was not run.
