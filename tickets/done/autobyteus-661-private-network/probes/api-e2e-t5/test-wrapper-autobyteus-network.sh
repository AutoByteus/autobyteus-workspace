#!/bin/sh
# API/E2E test wrapper (not a product file): the real program (4d9d0f7) on this run's test network, guarded so it reaches
# nothing beyond this computer. It first prints a made-up link and key, to check the extension's log redaction.
export HTTPS_PROXY=http://127.0.0.1:9 HTTP_PROXY=http://127.0.0.1:9 https_proxy=http://127.0.0.1:9 http_proxy=http://127.0.0.1:9 NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
echo "api-e2e wrapper: see https://login.tailscale.com/a/apie2efake123 with key tskey-auth-kAPIE2EWRAP-9999999999999999" >&2
exec /tmp/661-api/t5/prog/autobyteus-network-4d9d "$@" --control-url "$(cat /tmp/661-api/t5/tn/control-url)" --verbose
