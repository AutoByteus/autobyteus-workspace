# Handoff — application-configuration-follow-ups (autobyteus-39), Round A

- Classification: `Architecture Design Complete`. `task_size: Medium`, `architectural_risk: High`.
- Route (handoff rules): independent architecture review → `/architecture_reviewer`
- Package identifier: `application-configuration-follow-ups`
- Project Task: `autobyteus-39` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`). Requested by `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`) for Ryan.
- Current solution revision: `SR-002`
- Worktree / branch: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups` / `codex/application-configuration-follow-ups`
- Base: `origin/personal` @ `a337db18e7`. Finalization target: `origin/personal`.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups`

## Original request

The five follow-ups of autobyteus-37, merged into one Task by Ryan:

1. Urgent security: isolate application pages from the node's Studio APIs.
2. A standalone host configuration entry.
3. Secrets of applications that a package reload drops.
4. The setup header wording for settings-only apps.
5. Later extensions.

Item 1 goes first. Items 3, 4 and the scope of 5 are Ryan's decisions.

## What this round covers

Round A is item 1 only: REQ-001…REQ-007 and AC-001…AC-008.

- Approval: the Solution Designer approved these within the direction, with the user informed (2026-12-01). SR-002 refines REQ-001 so the sandbox allows forms and dialogs, which maintained apps need (evidence SD-02).
- Not in this round:
  - REQ-008 (standalone CLI) is approved but staged for Round B.
  - REQ-009…REQ-011 wait on Ryan (DEC-005…DEC-007).

## Design in one paragraph

App pages run sandboxed (`allow-scripts allow-forms allow-modals`, iframe attribute plus a CSP header), so their origin is `null`. Their assets and their only node endpoints live under `/application-pages/<applicationId>/<pageToken>`. The page token is `HMAC(processSecret, applicationId)` and is checked by an encapsulated route hook. The node admits `Origin: null` only on those paths: route pattern, or path for preflights. The backend gateway routes and the three app WebSockets move there as a clean cut. Studio fetches `GET /rest/applications/:id/page` → `{ pagePath, entryAssetPath }`, loads the sandboxed iframe and does the handshake by window identity. Already-built bundles need no change.

## Review focus

- Admission rule: whether `Origin: null` admission on page paths only, plus the token, keeps other `null` content out (REQ-004). Cases to check: previewed HTML, extension pages, other apps.
- Preflight via path: the CORS preflight handling reads the path for `OPTIONS`.
- The clean-cut move of the seven gateway routes.
- Token lifetime: tokens rotate on restart.
- Residual risks: no-cors GETs with the owner credential (same as NAS-17 today); token rotation on restart.

## Documents

- `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (Round A)
- Probes and evidence: `probes/sandbox-origin-probe.mjs`, `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs`, `evidence/SD-01-sandbox-origin-probe.log`, `evidence/SD-02-sandbox-flags-probe.log`
- Earlier ticket: `git show origin/personal:tickets/done/application-configuration-vault/<file>`

## Open items

- DEC-005, DEC-006, DEC-007 are with Ryan. They do not affect Round A.

## Next expected action

Architecture review of Round A.
