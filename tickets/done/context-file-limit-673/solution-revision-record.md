# Solution Revision Record

## SR-001 (2026-11-29)

- Trigger: autobyteus-673, from `/project_task_manager` (the founder's phone refusal of a `.pptx`).
- Findings:
  - every reason for the 25 MiB default is now covered elsewhere: inline guards, documents by path, Memory Sync batching, streaming;
  - no proxy layer caps bodies;
  - a full disk answers with raw text.
- Decisions:
  - DEC-001: no default cap on any context file; owners keep both settings;
  - DEC-002: a clear 507 for a full disk;
  - DEC-003: the received-file limit is unchanged.
- Data contract: nullable limits and a new 507 code; no stored-data change.
- Status: requirements Approved within the direction (the founder told in one line); design Ready.
- Classification: `Medium` / `High`. Routing: architecture review.

## SR-002 (2026-11-29)

- Trigger: ARCH-REV-001 failed (AR-001 blocking).
- AR-001: "no cap" as an omitted multipart limit falls back to @fastify/multipart's registered default, the app's body limit (1 MiB). That would have refused every file over 1 MiB.
  - S-2: the cap owner returns `Infinity` for no cap, and every route passes it explicitly.
  - S-6: the wrong "No plugin-wide limit" comment is corrected.
  - A spec goes through the real plugin.
- N-1…N-3 adopted in Guidance.
- Requirements unchanged. Classification still `Medium` / `High`. Routing: architecture review.
- Design case: Case 21 gains this ticket (an omitted option read as "none").

## SR-003 (2026-11-29)

- Trigger: the implementation engineer's Requirement Gap. A set limit could not be returned to "no limit": the predefined rows cannot be deleted, and an empty save was refused.
- DEC-004: an empty value saves as "no limit"; REQ-002 and AC-002 say so. Rejected: deletable predefined rows (a shared-service change that drops their metadata) and `.env` only.
- W-3 deviation accepted: setting descriptions are server-side English for every setting; zh-CN would need a new mechanism (FU-002).
- Within the direction, user informed. Classification unchanged (`Medium` / `High`); the reviewed design is refined, with no new risk surface. Sent to `/implementation_engineer`.

## SR-004 (2026-11-29)

- Trigger: the founder in this conversation, in his own words: "In general I don't need this limitation", in reply to the owner-settable limit and how to return to no limit.
- Requirements: renewed approval by the founder.
  - REQ-002 now says no setting.
  - REQ-003: no pre-check and no `size-limits` route.
  - REQ-004 withdrawn.
  - AC-002, AC-003 and AC-004 rewritten.
  - DEC-005 recorded; DEC-004 superseded.
- Design:
  - the settings, the per-type limits, `ContextFileTooLargeError`, the 413, the `size-limits` route, the web pre-check and its messages are removed;
  - kept: the explicit unbounded multipart limit (AR-001), the 507 for disk full and the corrected comment.
- Stored data: none changed. A stored or environment value of the removed keys is ignored, and Settings lists a stored one as a removable custom row.
- FU-002 (setting description localization) no longer touches this ticket; it stays as a general follow-up.
- Classification: `Medium` / `Low`. It is a removal; the risk surface was reviewed in ARCH-REV-002 and the server part is built. Routing: direct implementation, to the implementation engineer already building it.
