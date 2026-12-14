#!/bin/bash
# E-13 preparation: the AutoByteus of ticket autobyteus-789's base (c76435dee5, frontend SDK contract 6) and the
# Lead Radar 1.1.0 release file (bbf2ced), both built in scratch clones.
S=/private/tmp/api839.6Qy2FV
C="$S/scripts/clean-env.sh"
rm -rf "$S/work/ab-base" "$S/work/lr110"
git clone -q --shared --no-checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo "$S/work/ab-base" && git -C "$S/work/ab-base" checkout -q c76435dee5 || exit 1
bash "$S/scripts/ab_build.sh" "$S/work/ab-base" || exit 1
git clone -q --no-local /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-lead-radar "$S/work/lr110" && git -C "$S/work/lr110" checkout -q bbf2ced || exit 1
cd "$S/work/lr110" || exit 1
"$C" npm ci --include=dev --no-audit --no-fund > "$S/logs/e13-110.log" 2>&1; echo "1.1.0 npm ci exit $?"
"$C" npm run build >> "$S/logs/e13-110.log" 2>&1; echo "1.1.0 build exit $?"
"$C" npm run package:release >> "$S/logs/e13-110.log" 2>&1; echo "1.1.0 package:release exit $?"
ls -la release/
