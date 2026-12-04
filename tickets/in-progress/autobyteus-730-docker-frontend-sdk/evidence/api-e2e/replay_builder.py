#!/usr/bin/env python3
"""Replay the Docker builder stage of autobyteus-server-ts/docker/Dockerfile.monorepo without a Docker daemon.

Usage: replay_builder.py <source tree> <dockerfile> <work dir> <log>

Copies exactly what the builder stage's COPY instructions copy (in order, from the source tree, a `git archive` of the
commit) into an empty work dir, and runs the stage's `pnpm install --frozen-lockfile` and the first command of the
final `RUN pnpm --filter autobyteus-server-ts deploy ...` (the deploy itself, into <work dir>/out/server-package).
The build RUNs between them (contract builds, prisma generate, the server and mobile-web builds) are skipped: they
produce build output, not workspace packages, so they cannot change which workspace packages the deploy finds.
"""
import os, re, shlex, shutil, subprocess, sys
from pathlib import Path

src, dockerfile, work, log = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
if work.exists():
    shutil.rmtree(work)
work.mkdir(parents=True)

def instructions(text):
    pending = ""
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        pending = f"{pending} {line}".strip()
        if pending.endswith("\\"):
            pending = pending[:-1].rstrip(); continue
        yield pending; pending = ""

stage = []
inside = False
for ins in instructions(dockerfile.read_text()):
    cmd = ins.split(" ", 1)[0].upper()
    if cmd == "FROM":
        if inside: break
        inside = " AS builder" in ins
        continue
    if inside:
        stage.append(ins)

env = {"PATH": os.environ["PATH"], "HOME": os.environ["HOME"], "TMPDIR": os.environ.get("TMPDIR", "/tmp"),
       "COREPACK_ENABLE_DOWNLOAD_PROMPT": "0", "ELECTRON_SKIP_BINARY_DOWNLOAD": "1",
       "PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD": "1", "PUPPETEER_SKIP_DOWNLOAD": "1",
       "npm_config_store_dir": os.environ.get("STORE_DIR", "")}
env = {k: v for k, v in env.items() if v}
out = log.open("w")
def run(command):
    out.write(f"\n$ {command}\n"); out.flush()
    result = subprocess.run(command, shell=True, cwd=work, env=env, stdout=out, stderr=subprocess.STDOUT)
    out.write(f"[exit {result.returncode}]\n"); out.flush()
    return result.returncode

for ins in stage:
    cmd, _, rest = ins.partition(" ")
    cmd = cmd.upper()
    if cmd == "COPY":
        tokens = [t for t in shlex.split(rest) if not t.startswith("--")]
        *sources, dest = tokens
        for s in sources:
            target = work / dest
            if dest.endswith("/") or len(sources) > 1:
                target = target / Path(s).name
            target.parent.mkdir(parents=True, exist_ok=True)
            (shutil.copytree if (src / s).is_dir() else shutil.copy2)(src / s, target, **({"dirs_exist_ok": True} if (src / s).is_dir() else {}))
        out.write(f"COPY {' '.join(sources)} -> {dest}\n")
    elif cmd == "RUN" and rest.startswith("pnpm install"):
        if run(rest) != 0: sys.exit("install failed")
    elif cmd == "RUN" and "deploy" in rest:
        deploy = rest.split("&&")[0].strip().replace("/out/server-package", str(work / "out" / "server-package"))
        code = run(deploy)
        print(f"deploy exit {code}")
        sys.exit(code)
    else:
        out.write(f"(skipped) {ins[:140]}\n")
