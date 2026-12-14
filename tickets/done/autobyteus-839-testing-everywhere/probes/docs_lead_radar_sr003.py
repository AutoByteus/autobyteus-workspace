"""SR-003 / CR-002: replace Lead Radar TESTING.md "What Runs" bullets with design-spec Appendix B's revised text, taken
word for word from the markdown block under "What Runs, Lead Radar". usage: docs_lead_radar_sr003.py <design-spec> <repo>"""
import sys

spec, repo = sys.argv[1:3]
s = open(spec, encoding="utf-8").read()
start = s.index("**What Runs, Lead Radar** (SR-003")
block = s[s.index("```markdown\n", start) + len("```markdown\n"):]
new = block[: block.index("```\n")]

path = f"{repo}/TESTING.md"
t = open(path, encoding="utf-8").read()
head = "### What Runs\n\n"
a = t.index(head) + len(head)
b = t.index("\n## Choosing The Layer\n", a)
old = t[a:b]
assert old.startswith("- Every change: typecheck and `npm test`") and old.count("\n- ") == 2, old
open(path, "w", encoding="utf-8").write(t[:a] + new + t[b:])
print(f"replaced {old.count(chr(10))} lines with {new.count(chr(10))} lines")
