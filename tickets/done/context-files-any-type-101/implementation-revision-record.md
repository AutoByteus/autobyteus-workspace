# Implementation Revision Record

The current code and `implementation-handoff.md` are the authority. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer assignment (design `f42c00852a`, SR-002 `6150139d02`, SR-003 `adc0cb64d8`) | N/A | Initial Baseline | SR-001, SR-002, SR-003 | Implemented; handed to API/E2E (Medium/Low, direct route) |

## Revision Entries

### IR-001 — Any file type is a context file

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/context-files-any-type-101/design-spec.md` (SR-001, plus the SR-002 and SR-003 sections), round 1.
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: Implemented on `codex/context-files-any-type-101`; see `implementation-handoff.md` for the commit and checks.
- Related solution revision IDs: SR-001, SR-002, SR-003
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: the initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001 to REQ-007; AC-001 to AC-006.
- Implementation delta:
  - Server: `contextFileMimeType(nameOrPath, declared?)` and the own-extension stored name in `context-file-upload-policy.ts`. `allowedMimeTypes`, `contextFileMimeTypeForPath`, `UnsupportedContextFileTypeError` and both 415 branches are removed, as is the Task context store's type refusal. The tool texts now say "Any file type; no size limit".
  - Runtimes: no code change (every runtime already gets absolute paths from `AgentRunProviderInputNormalizer`); one spec pins each runtime's input.
  - Web (SR-002): `contextAttachmentPresentation.openAttachment` has one rule. A viewable uploaded file opens in the in-app viewer, its text loaded with the credential (the new `context-file` access intent, `fileExplorerContentActions._loadContextFileText`). Any other file downloads (the new `contextFileDownload.ts`). `.patch`/`.diff` are text. `unsupported_type` and its en/zh-CN texts are removed.
  - Phone (SR-003): `downloadMimeTypeOf` allows any type in a phone browser (`application/octet-stream` fallback), and only PDF and images in the app shell (`getShellBridge()`).
  - Docs, release notes.
- Changed files or areas: see the handoff's Key Files.
- Local validation and result: see the handoff's Checks Run (IMP-03 red on the base source, then IMP-04 onward green).
- Next recipient or routing: `/api_e2e_engineer` (Medium/Low, direct).
- Remaining limitations or risks: the phone apps can't save a non-PDF, non-image file (FU-001); see the handoff's Known Risks.
