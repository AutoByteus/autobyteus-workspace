#!/usr/bin/env python3
"""autobyteus-784 IMP-03: force, in a copy of the sources, what a slow release runner does to the unit tests.

usage: IMP-03-force-waits.py <folder holding a copy of autobyteus-ios> <variant>

The copy is restored to what it was before each variant. Never run it on a worktree.
  none      restore only
  body      the added-phone POST's body is still arriving after its headers: 4 MB of padding. (A 2-byte body held back
            1 s did not fail the client on this Mac; it read the early answer before the close reached it.)
  answers   each awaited event comes late: a test server's answer after 10 s; the media read, the status check, the
            question to the computer, the voice events and the test page each past their old limit
  lateport  the test server opens its port after 10 s
  noport    the test server cannot open its port (an address this Mac does not have)
"""
import shutil
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve() / "autobyteus-ios"
variant = sys.argv[2]
if (root.parent / ".git").exists():
    sys.exit("refusing to edit a git checkout")

LISTENER = "AutoByteusMobileCoreTests/Media/TinyHTTPListener.swift"
late = "DispatchQueue.global().asyncAfter(deadline: .now() + %d)"

VARIANTS = {
    "none": [],
    "body": [("AutoByteusMobileCore/AddedNodeFinder.swift", 'request.httpBody = Data("{}".utf8)',
              'request.httpBody = Data("{}".utf8) + Data(repeating: 32, count: 4_194_304)', 1)],
    "answers": [
        (LISTENER, "connection.send(content: Data(text.utf8) + body, completion: .contentProcessed { _ in connection.cancel() })",
         late % 10 + " { connection.send(content: Data(text.utf8) + body, completion: .contentProcessed { _ in connection.cancel() }) }", 1),
        ("AutoByteusMobileCoreTests/NodeConnectionFlowTests.swift",
         "statusCheck: { [status] entry in answers ?? .reachable(entry: entry, status: status) }",
         "statusCheck: { [status] entry in try? await Task.sleep(nanoseconds: 10_000_000_000); return answers ?? .reachable(entry: entry, status: status) }", 1),
        ("AutoByteusMobileCoreTests/AddedNodeOfferTests.swift", "func name() async -> String? { await names.wait() }",
         "func name() async -> String? { try? await Task.sleep(nanoseconds: 10_000_000_000); return await names.wait() }", 1),
        ("AutoByteusMobileCoreTests/AddedNodeOfferTests.swift", "func pairingLink() async -> String? { await links.wait() }",
         "func pairingLink() async -> String? { try? await Task.sleep(nanoseconds: 10_000_000_000); return await links.wait() }", 1),
        ("AutoByteusMobileCoreTests/VpnGuideTests.swift", "func name() async -> String? { await names.wait() }",
         "func name() async -> String? { try? await Task.sleep(nanoseconds: 10_000_000_000); return await names.wait() }", 1),
        # The loader's queue stands still for 20 s at a test's first read; what is queued keeps its order.
        ("AutoByteusMobileCoreTests/Media/AuthorizedMediaLoaderReadAheadTests.swift", "    private func done(_ read: Read",
         "    private var stalled = false\n\n    private func done(_ read: Read", 1),
        ("AutoByteusMobileCoreTests/Media/AuthorizedMediaLoaderReadAheadTests.swift", "loader.queue.async { loader.serve(read) }",
         """if !stalled {
            stalled = true
            loader.queue.suspend()
            DispatchQueue.global().asyncAfter(deadline: .now() + 20) { loader.queue.resume() }
        }
        loader.queue.async { loader.serve(read) }""", 1),
        ("AutoByteusMobileAppHostedTests/VoiceAudioInputTests.swift", "{ started.fulfill() } else",
         "{ " + late % 10 + " { started.fulfill() } } else", 1),
        ("AutoByteusMobileAppHostedTests/VoiceAudioInputTests.swift", "DispatchQueue.main.async { drained.fulfill() }",
         late % 10 + " { drained.fulfill() }", 1),
        ("AutoByteusMobileAppHostedTests/VoiceAudioInputTests.swift", "defer { ended.fulfill() }",
         "defer { " + late % 10 + " { ended.fulfill() } }", 2),
        ("AutoByteusMobileAppHostedTests/VoiceReplySizeTests.swift", "        loaded.fulfill()\n",
         "        " + late % 30 + " { [loaded] in loaded.fulfill() }\n", 1),
        ("AutoByteusMobileAppHostedTests/VoiceReplySizeTests.swift", "            received.fulfill()\n",
         "            " + late % 50 + " { received.fulfill() }\n", 1),
    ],
    "lateport": [(LISTENER, "listener.start(queue: queue)",
                  late % 10 + " { [listener, queue] in listener.start(queue: queue) }", 1)],
    "noport": [(LISTENER, 'host: "127.0.0.1"', 'host: "10.255.255.1"', 1)],
}

originals = root.parent / "originals"
for saved in originals.rglob("*.swift") if originals.exists() else []:
    shutil.copy2(saved, root / saved.relative_to(originals))
    (root / saved.relative_to(originals)).touch()

for relative, old, new, count in VARIANTS[variant]:
    path, saved = root / relative, originals / relative
    if not saved.exists():
        saved.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, saved)
    text = path.read_text(encoding="utf-8")
    if text.count(old) != count:
        sys.exit(f"{relative}: expected {count} of {old!r}, found {text.count(old)}")
    path.write_text(text.replace(old, new), encoding="utf-8")
print(f"variant {variant}: {len(VARIANTS[variant])} edits in {root}")
