#!/bin/sh
# AC-001 inventory: every production hit of the four values over C and S src (frozen migrations excluded).
git grep -nE "llm_request_recovery|output_limit_recovery|'system_instruction'|\"system_instruction\"|SYSTEM_INSTRUCTIONS_SUPPLIED" -- autobyteus-ts/src autobyteus-server-ts/src ':!autobyteus-server-ts/src/app-data-migrations/frozen' | cut -c1-230
echo "hits: $(git grep -nE "llm_request_recovery|output_limit_recovery|'system_instruction'|\"system_instruction\"|SYSTEM_INSTRUCTIONS_SUPPLIED" -- autobyteus-ts/src autobyteus-server-ts/src ':!autobyteus-server-ts/src/app-data-migrations/frozen' | wc -l)"
