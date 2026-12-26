#!/usr/bin/env python3
"""autobyteus-784 IMP-06: plant one product fault (AC-008) in a copy of the sources.

usage: IMP-06-plant-faults.py <folder holding a copy of autobyteus-ios> <fault>

The copy is restored to what it was before each fault. Never run it on a worktree.
  none         restore only
  link-by-get  the added computer's pairing link is asked with GET
  no-found-row the node list leaves the found computer's row out
  demo-blocked the demo's web view refuses to open its page
  crash        the app crashes at launch
"""
import shutil
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve() / "autobyteus-ios"
fault = sys.argv[2]
if (root.parent / ".git").exists():
    sys.exit("refusing to edit a git checkout")

FAULTS = {
    "none": [],
    "link-by-get": [("AutoByteusMobileCore/AddedNodeFinder.swift", 'await ask("POST")?.mobileUrl', 'await ask("GET")?.mobileUrl')],
    "no-found-row": [("AutoByteusMobile/Start/StartViewController.swift", "top.addArrangedSubview(foundRow(found))\n", "\n")],
    "demo-blocked": [("AutoByteusMobile/Demo/DemoWebViewController.swift",
                      'decisionHandler([DemoSchemeHandler.scheme, "about", "blob", "data"].contains(scheme) ? .allow : .cancel)',
                      "_ = scheme; decisionHandler(.cancel)")],
    "crash": [("AutoByteusMobile/SceneDelegate.swift", "guard let windowScene = scene as? UIWindowScene else { return }\n",
               'guard let windowScene = scene as? UIWindowScene else { return }\n        if windowScene.activationState != .background { fatalError("planted fault") }\n')],
}

originals = root.parent / "originals"
for saved in originals.rglob("*.swift") if originals.exists() else []:
    shutil.copy2(saved, root / saved.relative_to(originals))
    (root / saved.relative_to(originals)).touch()

for relative, old, new in FAULTS[fault]:
    path, saved = root / relative, originals / relative
    if not saved.exists():
        saved.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, saved)
    text = path.read_text(encoding="utf-8")
    if text.count(old) != 1:
        sys.exit(f"{relative}: expected 1 of {old!r}, found {text.count(old)}")
    path.write_text(text.replace(old, new), encoding="utf-8")
print(f"fault {fault}: {len(FAULTS[fault])} edits in {root}")
