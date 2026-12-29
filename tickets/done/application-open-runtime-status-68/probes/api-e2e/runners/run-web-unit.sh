#!/bin/bash
cd autobyteus-web && pnpm test:nuxt $(cat /home/ryan-ai/hdd_drive/autobyteus_org/scratch-68-api-e2e/web-nuxt-args.txt) --run --maxWorkers=2
