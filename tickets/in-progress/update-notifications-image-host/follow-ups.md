# Follow-ups · autobyteus-149 · update-notifications-image-host

The Task asked for other tests that reach the real network or read the host's image marker (E14, E15).

| ID | Kind | Finding | Suggested owner |
| --- | --- | --- | --- |
| FU-001 | Test hygiene (not urgent) | The e2e fetch stubs pass every host they do not answer to the real `fetch`. This applies to the two suites' inline stubs and to `tests/e2e/helpers/agent-runtimes-e2e-harness.ts:122–150`. A request the server makes that a test did not expect therefore goes out to the real network unnoticed; that is how this Task's npm requests stayed hidden until the time-outs. A shared e2e guard could make such a request fail and name the host. The image marker search found no other test that reads the host marker by accident. `agent-runtime-node-installs-container.e2e.test.ts` reads it on purpose, and the other `system-level` hits are the shipped `docker/system-level.json` (E15). Plain server startup reaches only 127.0.0.1 (E14). | Project Task Manager to triage |
