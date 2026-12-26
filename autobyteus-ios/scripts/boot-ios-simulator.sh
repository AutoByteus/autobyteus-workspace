#!/usr/bin/env bash
# Boots the simulator and returns when it has finished booting (autobyteus-784): what runs in a simulator that is still
# starting can stand still for tens of seconds. An already booted simulator returns at once.
set -euo pipefail
UDID="${1:?usage: boot-ios-simulator.sh <simulator udid>}"
xcrun simctl boot "$UDID" >/dev/null 2>&1 || true # fails for a booted simulator; bootstatus reports a failed boot
xcrun simctl bootstatus "$UDID" -b
