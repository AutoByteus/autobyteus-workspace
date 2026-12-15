#!/usr/bin/env python3
"""Keeps the readable part of a 1.6 MB vitest console log: the three header lines, the failing cases (' FAIL  tests/…'), the files with a
failure (' ❯ tests/…'), the summary and the exit line. Usage: imp-excerpt.py IN.log OUT.excerpt.log"""
import re, sys
ANSI = re.compile(r"\x1b\[[0-9;]*m")
lines = [ANSI.sub("", l.rstrip("\n")) for l in open(sys.argv[1], errors="replace")]
out = lines[:3] + ["# (excerpt of the full console log, kept in the implementation engineer's scratch folder, removed at the end; the lines below are copied unchanged)"]
for l in lines[3:]:
    if re.match(r"^ (FAIL  tests/|❯ tests/)", l) or re.match(r"^\s*(Test Files|Tests|Start at|Duration)\s", l) or l.startswith("# exit") or "ELIFECYCLE" in l:
        out.append(l)
open(sys.argv[2], "w").write("\n".join(out) + "\n")
print(len(out), "lines kept of", len(lines))
