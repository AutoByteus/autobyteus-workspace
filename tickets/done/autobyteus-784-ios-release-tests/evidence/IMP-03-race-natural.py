"""The design's F-2 reproduction (evidence/post-body-race/s_main.swift) against the old and the new TinyHTTPListener.

Both servers get the same counter: did it answer before the body had arrived?
usage: race2.py <worktree> <new empty folder> <rounds> <width>
"""
import subprocess
import sys
from pathlib import Path

worktree, out, rounds, width = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], sys.argv[4]
ios = worktree / "autobyteus-ios"
evidence = worktree / "tickets/in-progress/autobyteus-784-ios-release-tests/evidence/post-body-race"
LISTENER = "AutoByteusMobileCoreTests/Media/TinyHTTPListener.swift"


def show(commit):
    return subprocess.run(["git", "-C", str(worktree), "show", f"{commit}:autobyteus-ios/{LISTENER}"],
                          capture_output=True, text=True, check=True).stdout


def replace(text, old, new):
    assert text.count(old) == 1, old
    return text.replace(old, new)


def counted(listener):
    listener = replace(listener, "    private var _requests: [Request] = []\n",
                       "    private var _requests: [Request] = []\n    private(set) var bodyMissing = false\n")
    send = "            connection.send(content: Data(text.utf8) + body"
    check = """            if let end = received.range(of: Data("\\r\\n\\r\\n".utf8)),
               received.distance(from: end.upperBound, to: received.endIndex) < (Int(request.headers["content-length"] ?? "") ?? 0) {
                self.lock.lock(); self.bodyMissing = true; self.lock.unlock()
            }
"""
    return replace(listener, send, check + send)


for server, commit in (("old", "402992cdf6"), ("new", "HEAD")):
    folder = out / server
    folder.mkdir()
    files = {
        "Listener.swift": counted(show(commit)),
        "Finder.swift": (ios / "AutoByteusMobileCore/AddedNodeFinder.swift").read_text(),
        "Way.swift": (evidence / "Way.swift").read_text(),
        "main.swift": (evidence / "s_main.swift").read_text(),
    }
    if server == "new":
        files["TestLimits.swift"] = (ios / "AutoByteusTestSupport/TestLimits.swift").read_text()
    for name, text in files.items():
        (folder / name).write_text(text)
    built = subprocess.run(["swiftc", "-o", "race", *files], cwd=folder, capture_output=True, text=True)
    if built.returncode != 0:
        print(server, "did not build:", built.stderr[:600])
        continue
    try:
        done = subprocess.run([str(folder / "race"), rounds, width], capture_output=True, text=True, timeout=200)
        print(f"{server} server -> {done.stdout.strip() or done.stderr.strip()[-300:]}  (exit {done.returncode})", flush=True)
    except subprocess.TimeoutExpired:
        print(f"{server} server -> no result within 200 s", flush=True)
