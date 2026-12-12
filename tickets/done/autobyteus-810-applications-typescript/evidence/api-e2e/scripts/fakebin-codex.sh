# fakebin/codex: scripted Codex CLI for the API-08 instance (tests/fixtures/agent-runtimes-fake-cli.mjs via symlink fakelink/codex); state codex-account=signedIn, codex-turn=complete
#!/bin/bash
export FAKE_RUNTIME_STATE_DIR=/private/tmp/ab810-api/fake-state
exec node /private/tmp/ab810-api/fakelink/codex "$@"
