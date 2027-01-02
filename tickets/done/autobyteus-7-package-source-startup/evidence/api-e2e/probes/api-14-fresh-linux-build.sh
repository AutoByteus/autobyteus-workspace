#!/bin/bash
# API-14: fresh-start build of the release job "Build Linux x64" (.github/workflows/release-desktop.yml), in a
# disposable ubuntu:22.04 container (the host has no C toolchain). Inputs in /in: src.tar (`git archive` of the
# commit under test, without tickets/) and node22.tar (the host's Node 22, folder `node/`). Output in /out:
# the AppImage. Usage:
#   docker run --name <own name> -v <in>:/in:ro -v <out>:/out ubuntu:22.04 bash /in/api-14-fresh-linux-build.sh
# Not run here: signing, the updater-metadata and clean-image checks (they need the runner's identity or a second
# Docker), and `go test` / desktop-package node units (this ticket changes no file they read).
set -euo pipefail
stamp() { printf '\n=== %s %s ===\n' "$(date -u +%H:%M:%S)" "$*"; }
stamp "system packages (the runner has these)"
export DEBIAN_FRONTEND=noninteractive
printf 'Acquire::Retries "8";\nAcquire::ForceIPv4 "true";\n' > /etc/apt/apt.conf.d/99retries
apt-get update -qq
apt-get install -y -qq build-essential python3 git file libarchive-tools ca-certificates curl xz-utils >/dev/null
mkdir -p /opt && tar -xf /in/node22.tar -C /opt
stamp "Go 1.27.4 (the job's setup-go)"
curl -fsSL https://go.dev/dl/go1.27.4.linux-amd64.tar.gz -o /tmp/go.tgz && tar -C /usr/local -xzf /tmp/go.tgz
useradd -m -u 1000 builder
mkdir -p /work && tar -xf /in/src.tar -C /work && chown -R builder:builder /work /out
cat > /tmp/build.sh <<'INNER'
set -euo pipefail
stamp() { printf '\n=== %s %s ===\n' "$(date -u +%H:%M:%S)" "$*"; }
export PATH=/home/builder/bin:/opt/node/bin:/usr/local/go/bin:$PATH GOTOOLCHAIN=local
export GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace CI=true COREPACK_ENABLE_DOWNLOAD_PROMPT=0
cd /work
git init -q && git add -A && git -c user.name=fresh -c user.email=fresh@local commit -qm "fresh start"
mkdir -p /home/builder/bin
corepack enable --install-directory /home/builder/bin
corepack prepare pnpm@10.28.2 --activate
stamp "node $(node -v), pnpm $(pnpm -v), $(go version)"
stamp "release metadata checks"
python3 scripts/check_repository_artifact_hygiene.py
python3 scripts/check_licensing.py
stamp "pnpm install --frozen-lockfile"
pnpm install --frozen-lockfile
stamp "prepare build-only trust"
: > /tmp/github-env
GITHUB_ENV=/tmp/github-env node scripts/desktop-package/prepare-build-trust.mjs build-only /tmp/desktop-trust
set -a; . /tmp/github-env; set +a
stamp "pnpm build:electron:linux:x64"
cd autobyteus-web
AUTOBYTEUS_BUILD_FLAVOR=personal pnpm build:electron:linux:x64
stamp "built"
ls -l electron-dist/*.AppImage
cp electron-dist/*.AppImage /out/
INNER
su builder -c 'bash /tmp/build.sh'
stamp "done"
