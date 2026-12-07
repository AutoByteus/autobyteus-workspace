#!/usr/bin/env python3
"""API/E2E (autobyteus-736, DEC-736-04): this branch's server package for Linux, built inside a throwaway container.

Replays the builder stage of autobyteus-server-ts/docker/Dockerfile.monorepo from /src (a `git archive` of the commit,
read-only) into /app: exactly its COPY instructions in order and its RUN steps, except `build:mobile-web` (the phone
bundle, not needed to run the server). From the final RUN only the deploy, the removal of the server's self-link and
the package's Prisma generate run (the onnx and Claude binary packaging and the mobile copy are image-only steps).
The package lands in /out/server-package.
"""
import shlex, shutil, subprocess, sys
from pathlib import Path

SRC, APP = Path("/src"), Path("/app")
dockerfile = (SRC / "autobyteus-server-ts/docker/Dockerfile.monorepo").read_text()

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

stage, inside = [], False
for ins in instructions(dockerfile):
    if ins.split(" ", 1)[0].upper() == "FROM":
        if inside: break
        inside = " AS builder" in ins
        continue
    if inside: stage.append(ins)

APP.mkdir(parents=True, exist_ok=True)
def run(command):
    print(f"\n$ {command}", flush=True)
    code = subprocess.run(["bash", "-lc", command], cwd=APP).returncode
    if code != 0: sys.exit(f"failed ({code}): {command}")

for ins in stage:
    cmd, _, rest = ins.partition(" ")
    cmd = cmd.upper()
    if cmd == "COPY":
        *sources, dest = [t for t in shlex.split(rest) if not t.startswith("--")]
        for s in sources:
            target = APP / dest
            if dest.endswith("/") or len(sources) > 1: target = target / Path(s).name
            target.parent.mkdir(parents=True, exist_ok=True)
            if (SRC / s).is_dir(): shutil.copytree(SRC / s, target, dirs_exist_ok=True)
            else: shutil.copy2(SRC / s, target)
        print(f"COPY {' '.join(sources)} -> {dest}", flush=True)
    elif cmd == "RUN" and "build:mobile-web" in rest:
        print(f"(skipped, the phone bundle) {rest}", flush=True)
    elif cmd == "RUN" and "deploy /out/server-package" in rest:
        parts = [p.strip() for p in rest.split("&&")]
        kept = [p for p in parts if p.startswith("pnpm --filter") or p.startswith("cd /out") or p.startswith("rm node_modules") or "prisma generate" in p]
        run(" && ".join(kept))
    elif cmd == "RUN":
        run(rest)
    elif cmd == "ENV":
        pass
    else:
        print(f"(skipped) {ins[:100]}", flush=True)
print("\nBUILT /out/server-package", flush=True)
