"""The TESTING.md texts common to the three repositories (design Appendix A), taken from docs_lead_radar.py so that
the words stay the same, and the one-match edit helper. Used by docs_proofline.py and docs_website.py."""
import ast
import os
import sys

_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs_lead_radar.py"), encoding="utf-8").read()
_consts = {}
for node in ast.parse(_src).body:
    if isinstance(node, ast.Assign) and isinstance(node.value, ast.Constant) and node.targets[0].id in ("CHOOSING_THE_PATH", "EXPAND"):
        _consts[node.targets[0].id] = node.value.value
CHOOSING_THE_PATH = _consts["CHOOSING_THE_PATH"]
EXPAND = _consts["EXPAND"]


def choosing_the_path(names, check, command):
    return CHOOSING_THE_PATH.replace("{names}", names).replace("{check}", check).replace("{command}", command)


def edit(repo, name, pairs):
    path = f"{repo}/{name}"
    s = open(path, encoding="utf-8").read()
    for old, new in pairs:
        n = s.count(old)
        if n != 1:
            sys.exit(f"{name}: expected 1 match, found {n}: {old[:80]!r}")
        s = s.replace(old, new)
    open(path, "w", encoding="utf-8").write(s)
    print(f"{name}: {len(pairs)} edit(s)")
