#!/usr/bin/env python3
"""Read-only preflight from a proposed release checkout, with a known approved floor.

python3 /path/to/API-07-ios-floor.py v1.5.18-beta.5 1.5.18 406
Exit 1 rejects a closed version; 0 only clears this floor, not Apple validation.
Run before tagging. No Apple or GitHub connection. Use a current external floor.
"""
import argparse
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


def core(value):
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", value):
        raise argparse.ArgumentTypeError("expected numeric X.Y.Z")
    return tuple(map(int, value.split(".")))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tag")
    parser.add_argument("approved", type=core)
    parser.add_argument("build", type=int)
    args = parser.parse_args()
    sha = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
    with tempfile.TemporaryDirectory() as tmp:
        output = Path(tmp) / "outputs"
        # release-ios.yml: prepare-release on tag push, not manual dispatch.
        env = dict(PATH=os.environ["PATH"], GITHUB_SHA=sha, GITHUB_REF_NAME=args.tag,
                   GITHUB_REF="refs/tags/" + args.tag, GITHUB_RUN_NUMBER=str(args.build),
                   INPUT_PUBLISH_APP_STORE_CONNECT="false", INPUT_PRERELEASE="true",
                   INPUT_RELEASE_TAG="", INPUT_RELEASE_REF="", GITHUB_OUTPUT=str(output))
        process = subprocess.run(
            ["python3", "autobyteus-ios/scripts/resolve-ios-release-metadata.py"], env=env)
        if process.returncode:
            return 2
        lines = output.read_text().splitlines()
    print(*lines, sep="\n")
    meta = dict(line.split("=", 1) for line in lines)
    if (meta["release_tag"], meta["release_ref"], meta["publish_requested"], meta["build_number"]) != (
            args.tag, sha, "true", str(args.build)):
        parser.error("Unexpected resolver output, cannot evaluate candidate")
    version = meta["ios_marketing_version"]
    floor = ".".join(map(str, args.approved))
    if core(version) <= args.approved:
        print(f"FAIL: marketing {version} must exceed approved {floor}")
        return 1
    print(f"PASS: marketing {version} exceeds approved {floor} (floor only)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
