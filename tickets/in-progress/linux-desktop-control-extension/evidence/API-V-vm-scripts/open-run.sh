#!/usr/bin/env bash
# From the app's start page: opens the Temp Workspace, the Operator and its one conversation.
cd "$(dirname "$0")" || exit 1
python3 -I vm.py click 87 588; sleep 3; python3 -I vm.py click 93 620; sleep 2; python3 -I vm.py click 220 652; sleep 8
