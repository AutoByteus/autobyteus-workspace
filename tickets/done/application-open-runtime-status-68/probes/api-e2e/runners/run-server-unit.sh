#!/bin/bash
cd autobyteus-server-ts && pnpm exec vitest run $(cat /home/ryan-ai/hdd_drive/autobyteus_org/scratch-68-api-e2e/server-unit-files.txt) --no-watch
