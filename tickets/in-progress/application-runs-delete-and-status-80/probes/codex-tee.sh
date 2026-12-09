#!/bin/bash
# Records what the node sends to codex app-server (stdin) and what it answers (stdout); then behaves as codex.
tee -a "${CODEX_TEE_LOG}.in" | /usr/bin/codex "$@" | tee -a "${CODEX_TEE_LOG}.out"
