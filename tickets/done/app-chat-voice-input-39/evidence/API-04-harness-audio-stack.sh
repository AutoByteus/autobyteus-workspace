#!/usr/bin/env bash
# evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
# A private PipeWire audio server with one virtual microphone. No hardware monitors (WirePlumber "policy" profile), so the
# user's sound server and devices are not touched. Playing into sink ab39sink comes out of source ab39mic.
set -u
E=/home/ryan-ai/hdd_drive/ab39-e2e
export XDG_RUNTIME_DIR=$E/rt HOME=$E/pwhome
unset DBUS_SESSION_BUS_ADDRESS PULSE_SERVER PULSE_RUNTIME_PATH PIPEWIRE_RUNTIME_DIR PIPEWIRE_REMOTE DISPLAY
pipewire & echo $! > $E/rt/pids; sleep 1
wireplumber -p policy & echo $! >> $E/rt/pids
pipewire-pulse & echo $! >> $E/rt/pids; sleep 2
pw-loopback --capture-props='media.class=Audio/Sink node.name=ab39sink node.description=ab39-sink audio.position=[MONO]' \
  --playback-props='media.class=Audio/Source node.name=ab39mic node.description=AB39-Virtual-Microphone audio.position=[MONO]' & echo $! >> $E/rt/pids
wait
