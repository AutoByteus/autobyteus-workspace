#!/usr/bin/env python3
"""IMP-11 compare: the server unit suite before (code = base) and after, by case. Reads the two console logs
($D/IMP-04-unit-suite-before.log, $D/IMP-11-unit-suite-after.log): the totals, the per-file result lines (name, tests),
and the set of failing cases (the ' FAIL  <file> > <case>' lines of vitest's summary)."""
import os, re, sys
D = os.environ["D"]
ANSI = re.compile(r"\x1b\[[0-9;]*m")
def load(name):
    t = ANSI.sub("", open(f"{D}/{name}.log", errors="replace").read())
    fails = sorted(set(m.group(1).strip() for m in re.finditer(r"^ FAIL  (tests/.*)$", t, re.M)))
    files = {}
    for m in re.finditer(r"^ (✓|❯|↓|×) (tests/\S+) \((\d+) tests?(?: \| (\d+) (?:failed|skipped))?[^)]*\)", t, re.M):
        files[m.group(2)] = (m.group(1), int(m.group(3)))
    tot = re.search(r"Test Files\s+(.*)\n\s+Tests\s+(.*)\n", t)
    return fails, files, tot.groups() if tot else None
bf, bfiles, bt = load("IMP-04-unit-suite-before")
af, afiles, at = load("IMP-11-unit-suite-after")
print("# before (base code):  Test Files", bt[0], "|  Tests", bt[1])
print("# after  (the change): Test Files", at[0], "|  Tests", at[1])
print(f"# files with a result line: before {len(bfiles)}, after {len(afiles)}")
print(f"# failing cases: before {len(bf)}, after {len(af)}")
fixed = [c for c in bf if c not in af]; new = [c for c in af if c not in bf]
print("\n## failing before and not after (fixed):", len(fixed))
for c in fixed: print("   -", c[:200])
print("\n## failing after and not before (new):", len(new))
for c in new: print("   -", c[:200])
print("\n## files whose test count or status differs:")
diffs = [(f, bfiles.get(f), afiles.get(f)) for f in sorted(set(bfiles) | set(afiles)) if bfiles.get(f) != afiles.get(f)]
for f, b, a in diffs: print("   ", f, b, "->", a)
if not diffs: print("   none")
print("\n## failing in both (the known-red list at the base):", len([c for c in bf if c in af]))
bothfiles = sorted(set(c.split(" > ")[0] for c in bf if c in af))
for f in bothfiles: print("   ", f, sum(1 for c in bf if c in af and c.startswith(f + " > ")), "case(s)")
two = {"tests/unit/private-network/private-network-resolver.test.ts > PrivateNetworkResolver > NAS-08 the private network's overview is the owner's: a phone is refused; the owner reads state and machines",
       "tests/unit/private-network/private-network-resolver.test.ts > PrivateNetworkResolver > NAS-08 REQ-017 joined: the overview names the peers that last looked blocked, read against the current peers"}
print("\n## result: the two NAS-08 cases fixed:", set(fixed) >= two, "| newly failing cases:", len(new))
