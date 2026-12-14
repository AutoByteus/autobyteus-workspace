#!/usr/bin/env bash
# Inventory of the stored interruption source event over C, S and web source (frozen migration copy excluded).
# usage: imp-inventory.sh   (run from the repository root)
set -u
FROZEN=':!autobyteus-server-ts/src/app-data-migrations/frozen'
echo "## quoted value (single, double or backtick quotes) in C/S/web source, files"
git grep -lE "['\"\`]AgentTurnInterruptedEvent['\"\`]" -- autobyteus-ts/src autobyteus-server-ts/src autobyteus-web ':!*/node_modules/*' ':!autobyteus-web/docs' "$FROZEN" || true
echo "## quoted value, lines"
git grep -nE "['\"\`]AgentTurnInterruptedEvent['\"\`]" -- autobyteus-ts/src autobyteus-server-ts/src autobyteus-web ':!*/node_modules/*' ':!autobyteus-web/docs' "$FROZEN" || true
echo "## identifier AgentTurnInterruptedEvent, all hits in C/S src"
git grep -n "AgentTurnInterruptedEvent" -- autobyteus-ts/src autobyteus-server-ts/src "$FROZEN" || true
echo "## constant AGENT_TURN_INTERRUPTED_SOURCE_EVENT, all hits in C/S src"
git grep -n "AGENT_TURN_INTERRUPTED_SOURCE_EVENT" -- autobyteus-ts/src autobyteus-server-ts/src || true
echo "## frozen migration copy (excluded above), for the record"
git grep -n "AgentTurnInterruptedEvent" -- autobyteus-server-ts/src/app-data-migrations/frozen || echo "(none)"
