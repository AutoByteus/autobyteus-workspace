#!/usr/bin/env python3
"""IMP-11 compare (Round 14): the server unit suite before (code = base) and after, by case. Reads the two console logs
($D/IMP-05-unit-suite-before.log, $D/IMP-11-unit-suite-after.log): the totals, the per-file result lines (name, tests),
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
bf, bfiles, bt = load("IMP-05-unit-suite-before")
af, afiles, at = load("IMP-11-unit-suite-after")
print("# before (base code):  Test Files", bt[0], "|  Tests", bt[1])
print("# after  (the change): Test Files", at[0], "|  Tests", at[1])
print(f"# files with a result line: before {len(bfiles)}, after {len(afiles)}")
print(f"# failing cases: before {len(bf)}, after {len(af)}")
fixed = [c for c in bf if c not in af]; new = [c for c in af if c not in bf]
print("\n## failing before and not after (fixed):", len(fixed))
for c in fixed: print("   -", c[:210])
print("\n## failing after and not before (new):", len(new))
for c in new: print("   -", c[:210])
print("\n## files whose test count or status differs:")
diffs = [(f, bfiles.get(f), afiles.get(f)) for f in sorted(set(bfiles) | set(afiles)) if bfiles.get(f) != afiles.get(f)]
for f, b, a in diffs: print("   ", f, b, "->", a)
if not diffs: print("   none")
print("\n## failing in both (the known-red list at the base):", len([c for c in bf if c in af]))
bothfiles = sorted(set(c.split(" > ")[0] for c in bf if c in af))
for f in bothfiles: print("   ", f, sum(1 for c in bf if c in af and c.startswith(f + " > ")), "case(s)")
U = "tests/unit/agent-package-definitions/unreadable-package-root.test.ts"
R = "tests/unit/computers/computer-folder-refusals.test.ts"
FLAKY = "tests/unit/api/rest/user-files/user-file-routes.test.ts > user-file routes F3, F9–F15 > "   # the same-size/same-mtime ETag family (autobyteus-55 FU-009): a different set fails each run
isflaky = lambda c: c.startswith(FLAKY) and "same-size, same-mtime rewrite gets a new ETag" in c
base_target = {c for c in bf if c.startswith(U + " > ") or c.startswith(R + " > ")}
fixed_real = [c for c in fixed if not isflaky(c)]; new_real = [c for c in new if not isflaky(c)]
print("\n## the ETag flake family (user-file-routes F3, F9–F15), failing cases by run:")
print("   before:", sorted(c.split(' > ')[-1].split(':')[0] for c in bf if isflaky(c)))
print("   after: ", sorted(c.split(' > ')[-1].split(':')[0] for c in af if isflaky(c)))
print("\n## the target files' failing cases at the base:", len(base_target), "| of them fixed:", len([c for c in fixed if c in base_target]))
print("## fixed outside the flake family:", len(fixed_real), "| newly failing outside the flake family:", len(new_real))
print("## result: all 3 target failures fixed and nothing else changed outside the flake family:", base_target <= set(fixed) and len(base_target) == 3 and len(fixed_real) == 3 and len(new_real) == 0)
