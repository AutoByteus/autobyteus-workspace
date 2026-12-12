#!/bin/bash
set -eu
R=/private/tmp/api789/all
mkdir -p "$R/tmp" "$R/home"
echo "API-03 $(date) $(git rev-parse --short HEAD) env -i PATH=... HOME=$R/home TMPDIR=$R/tmp pnpm test:e2e; $(uptime)"
env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" pnpm test:e2e
echo "exit 0 $(date)"
