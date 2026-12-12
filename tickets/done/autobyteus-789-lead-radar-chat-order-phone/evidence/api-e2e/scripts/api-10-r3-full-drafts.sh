#!/bin/bash
# API-10: only remove truncation from the output in the disposable LR clone. Never touch the application.
set -eu
cd /private/tmp/api789/lr-fresh
sed -i '' -e 's/String(lead.draft.text).slice(0, 160)/String(lead.draft.text)/g' -e 's/String(lead.draft.text).slice(0, 140)/String(lead.draft.text)/g' tests/e2e/live/live-full-run.ts
