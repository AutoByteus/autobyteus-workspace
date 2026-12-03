# autobyteus-725 A4: list test sites that build a canonical TURN_STARTED run event without `origin`.
# A site is an occurrence of AgentRunEventType.TURN_STARTED or eventType: "TURN_STARTED"; it "has origin" when
# `origin` appears on its line or within the next 4 lines before a line closing the construction.
# Usage: python3 -I scan-turn-started.py <tests dir>
import os, re, sys

pat = re.compile(r'AgentRunEventType\.TURN_STARTED|eventType:\s*"TURN_STARTED"')
assertish = re.compile(r'expect\(|toEqual|toContain|toMatchObject|\.filter\(|===|!==|includes\(|eventTypes|\.map\(|case ')
for dirpath, _, files in os.walk(sys.argv[1]):
    for name in files:
        if not name.endswith((".ts", ".mjs", ".js")):
            continue
        path = os.path.join(dirpath, name)
        lines = open(path, encoding="utf8").read().split("\n")
        for i, line in enumerate(lines):
            if not pat.search(line):
                continue
            window = "\n".join(lines[i:i + 5])
            if "origin" in window:
                continue
            tag = "ASSERT?" if assertish.search(line) else "BUILD"
            print(f"{tag}\t{path}:{i + 1}\t{line.strip()[:150]}")
