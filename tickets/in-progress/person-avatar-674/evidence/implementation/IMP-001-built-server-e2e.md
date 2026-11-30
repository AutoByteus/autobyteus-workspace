# IMP-001 — Built-server E2E (AC-001, AC-004)

`autobyteus-server-ts/tests/e2e/person-profile/person-avatar-built-server.e2e.test.ts` on the built server (`dist/app.js`,
a private data root, HOME and database; only LM Studio is emulated). 2 of 2 pass; receipt `IMP-001/person-avatar-built-server.json`.

- **PA-E2E-001 (AC-001):**
  - A synthetic PNG goes up through `/rest/upload-file`, and the response is `/rest/files/images/<uuid>.png`.
  - `setPersonAvatar` with surrounding spaces stores it trimmed, and `personProfile` reads it back.
  - `<data root>/person-profile.json` is `{"avatarUrl": …}`, and no temporary file is left.
  - `/rest/files/…` serves the same bytes as `image/png`.
  - A server restart keeps the picture.
  - A definition-avatar address, `''` and `null` each clear it, leaving `{}` in the file.
- **PA-E2E-002 (AC-004):** with a picture set, an agent run on the native runtime takes a turn ("PA-TURN: please draft the plan."). Holding the address (or its file name):
  - the model's chat requests: 0 of 1;
  - the run's stream frames: 0 of 20;
  - the run's memory files: 0 of 7. These are raw traces, metadata, the working-context snapshot, and the work journal's active file and manifest.

  Under the whole data root, only `person-profile.json` names the address. The scan leaves out the uploaded media file, logs, HOME and the database.
- **Peer 403 (AC-004):** `tests/unit/api/rest/person-picture-access.test.ts` uses the real `NodeAccessGate` and the real `/rest/files` routes. The owner and the phone get 200 with the bytes, a peer gets 403, and a request without a credential gets 401.

Run:
`env -i PATH="$PATH" HOME="$(mktemp -d)" TMPDIR="$TMPDIR" pnpm -C autobyteus-server-ts exec vitest run tests/e2e/person-profile/person-avatar-built-server.e2e.test.ts --no-watch`
(after `pnpm -C autobyteus-server-ts build`).
