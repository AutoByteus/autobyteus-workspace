"""The download mirror's one script, against a local stand-in for GitHub's releases.

The stand-in lists releases page by page and answers a download with a redirect to the bytes,
with ranges, as GitHub does. Limits and sizes are shrunk; nothing leaves the computer.

    python3 -m unittest scripts/tests/test_download_mirror.py
"""

import contextlib
import hashlib
import importlib.util
import io
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest import mock
from urllib.parse import parse_qs, urlsplit

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "release", "download-mirror", "mirror_releases.py")
SPEC = importlib.util.spec_from_file_location("mirror_releases", SCRIPT)
mirror = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(mirror)

PIECE = 1024
# The script's own limits, read before any test shrinks them.
LIMITS = {
    name: getattr(mirror, name)
    for name in ("KEPT_RELEASES", "PIECE_BYTES", "PIECES_AT_ONCE", "QUIET_SECONDS", "REQUEST_SECONDS",
                 "RETRY_PAUSES", "KEEP_FREE_BYTES")
}


def offered_names(version):
    """The nine files of a release that people download, as GitHub names them."""
    return [
        f"AutoByteus_personal_windows-{version}.exe",
        f"AutoByteus_personal_macos-arm64-{version}.dmg",
        f"AutoByteus_personal_macos-x64-{version}.dmg",
        f"AutoByteus_personal_linux-x64-{version}.AppImage",
        f"AutoByteus_personal_linux-arm64-{version}.AppImage",
        f"AutoByteus_personal_android-{version}-release.apk",
        f"autobyteus-wsl-{version}-x64.json",
        f"autobyteus-wsl-{version}-x64.tar.gz.001",
        f"autobyteus-wsl-{version}-x64.tar.gz.002",
    ]


def other_names(version):
    """Files of a release that are not copied."""
    return [
        "latest.yml",
        "latest-mac.yml",
        f"AutoByteus_personal_android-{version}-release.apk.sha256",
        f"AutoByteus_personal_macos-arm64-{version}.dmg.blockmap",
        f"AutoByteus_personal_macos-arm64-{version}.zip",
        f"AutoByteus_personal_linux-x64-{version}.AppImage.release.json",
        f"autobyteus-server-{version}-linux-x64.tar.gz",
    ]


def content(seed, size):
    block = hashlib.sha256(seed.encode()).digest()
    return (block * (size // len(block) + 1))[:size]


def sha256(data):
    return hashlib.sha256(data).hexdigest()


class GitHub:
    """Releases newest first, their bytes, and what goes wrong with a download."""

    def __init__(self):
        self.releases = []
        self.files = {}
        self.fault = lambda path, start: None
        self.list_status = 200
        self.list_body = None
        self.downloads = []  # (path, first byte, last byte) of every request for bytes
        self.pages = []
        self.released = threading.Event()  # ends the answers that are being held open
        standin = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *arguments):
                pass

            def do_GET(self):
                standin.answer(self)

        class Server(ThreadingHTTPServer):
            daemon_threads = True

            def handle_error(self, request, client_address):
                pass  # the script closes connections it has given up on

        self.server = Server(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.server.server_port}"

    def close(self):
        self.released.set()
        self.server.shutdown()
        self.server.server_close()

    def asset(self, tag, name, data):
        self.files[f"{tag}/{name}"] = data
        return {
            "name": name,
            "state": "uploaded",
            "size": len(data),
            "digest": "sha256:" + sha256(data),
            "browser_download_url": f"{self.url}/download/{tag}/{name}",
        }

    def release(self, tag, published, prerelease=False, draft=False, size=2 * PIECE + 100):
        version = tag[1:]
        release = {
            "tag_name": tag,
            "draft": draft,
            "prerelease": prerelease,
            "published_at": published,
            "assets": [
                self.asset(tag, name, content(f"{tag}/{name}", size))
                for name in offered_names(version) + other_names(version)
            ],
        }
        self.releases.insert(0, release)
        return release

    def paths(self, tag):
        return sorted(f"{tag}/{name}" for name in offered_names(tag[1:]))

    def asset_of(self, release, name):
        return next(asset for asset in release["assets"] if asset["name"] == name)

    def requests_for(self, path):
        return [(start, end) for requested, start, end in self.downloads if requested == path]

    def answer(self, request):
        url = urlsplit(request.path)
        if url.path == "/releases":
            query = parse_qs(url.query)
            per_page, page = int(query["per_page"][0]), int(query["page"][0])
            self.pages.append(page)
            body = self.list_body
            if body is None:
                body = json.dumps(self.releases[(page - 1) * per_page : page * per_page]).encode()
            self.send(request, self.list_status, body)
        elif url.path.startswith("/download/"):
            request.send_response(302)
            request.send_header("Location", self.url + "/bytes/" + url.path[len("/download/") :])
            request.send_header("Content-Length", "0")
            request.end_headers()
        else:
            self.send_bytes(request, url.path[len("/bytes/") :])

    def send(self, request, status, body, headers=()):
        request.send_response(status)
        for name, value in headers:
            request.send_header(name, value)
        request.send_header("Content-Length", str(len(body)))
        request.end_headers()
        request.wfile.write(body)

    def send_bytes(self, request, path):
        data = self.files[path]
        asked = re.fullmatch(r"bytes=(\d+)-(\d+)", request.headers.get("Range", ""))
        start, end = (int(asked[1]), int(asked[2])) if asked else (0, len(data) - 1)
        self.downloads.append((path, start, end))
        fault = self.fault(path, start)
        piece = data[start : end + 1]
        if isinstance(fault, int):
            return self.send(request, fault, b"")
        if fault == "hang":
            return self.released.wait(10)
        if fault == "whole":
            return self.send(request, 200, data)
        total = len(data) + 1 if fault == "other size" else len(data)
        headers = [("Content-Range", f"bytes {start}-{end}/{total}")]
        if fault == "wrong bytes":
            piece = bytes(byte ^ 1 for byte in piece)
        if fault in ("ends early", "trickle"):
            request.send_response(206)
            request.send_header("Content-Range", headers[0][1])
            request.send_header("Content-Length", str(len(piece)))
            request.end_headers()
            if fault == "ends early":
                request.wfile.write(piece[: len(piece) // 2])
                request.close_connection = True
                return None
            for byte in piece:
                if self.released.wait(0.05):
                    break
                request.wfile.write(bytes([byte]))
                request.wfile.flush()
            return None
        return self.send(request, 206, piece, headers)


class DownloadMirrorTest(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.mkdtemp(prefix="download-mirror-")
        self.addCleanup(shutil.rmtree, self.folder, ignore_errors=True)
        self.github = GitHub()
        self.addCleanup(self.github.close)
        self.umask = os.umask(0o022)
        self.addCleanup(os.umask, self.umask)
        self.limit(PIECE_BYTES=PIECE, RETRY_PAUSES=(0, 0, 0, 0), QUIET_SECONDS=5, REQUEST_SECONDS=30,
                   KEEP_FREE_BYTES=0)

    def limit(self, **values):
        for name, value in values.items():
            patch = mock.patch.object(mirror, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def run_mirror(self):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            code = mirror.main(["--folder", self.folder, "--releases-url", self.github.url + "/releases"])
        self.output = output.getvalue()
        return code

    def public(self, path=""):
        return os.path.join(self.folder, "public", path)

    def offered(self):
        return sorted(
            os.path.relpath(os.path.join(directory, name), self.public())
            for directory, _, names in os.walk(self.public())
            for name in names
        )

    def state(self):
        with open(os.path.join(self.folder, "state.json"), encoding="utf-8") as file:
            return json.load(file)

    def pieces(self, data):
        folder = os.path.join(self.folder, "incoming", sha256(data))
        return sorted(os.listdir(folder)) if os.path.isdir(folder) else []

    def read(self, path):
        with open(self.public(path), "rb") as file:
            return file.read()

    def three_releases(self):
        for day, tag in ((1, "v1.0.0"), (2, "v1.1.0"), (3, "v1.2.0")):
            self.github.release(tag, f"2026-01-0{day}T00:00:00Z")
        self.assertEqual(self.run_mirror(), 0, self.output)
        self.github.downloads.clear()

    # What is offered

    def test_the_limits_of_a_run(self):
        self.assertEqual(LIMITS, {
            "KEPT_RELEASES": 3,
            "PIECE_BYTES": 4 * 1024 * 1024,
            "PIECES_AT_ONCE": 16,
            "QUIET_SECONDS": 30,
            "REQUEST_SECONDS": 15 * 60,
            "RETRY_PAUSES": (5, 10, 20, 40),
            "KEEP_FREE_BYTES": 10 * 1000**3,
        })

    def test_offers_the_files_of_a_stable_release_with_githubs_bytes(self):
        self.github.release("v1.2.0", "2026-01-03T00:00:00Z")
        self.github.release("v1.3.0-beta.1", "2026-01-04T00:00:00Z", prerelease=True)
        self.github.release("v1.3.0", "2026-01-05T00:00:00Z", draft=True)

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(self.offered(), self.github.paths("v1.2.0"))
        for path in self.offered():
            self.assertEqual(self.read(path), self.github.files[path], path)
        self.assertEqual(self.state(), {path: sha256(self.github.files[path]) for path in self.offered()})
        self.assertEqual(os.listdir(os.path.join(self.folder, "incoming")), [])
        path = "v1.2.0/AutoByteus_personal_windows-1.2.0.exe"
        self.assertEqual(sorted(self.github.requests_for(path)), [(0, 1023), (1024, 2047), (2048, 2147)])

    def test_installers_come_before_the_linux_system_and_the_newest_release_first(self):
        self.github.release("v1.0.0", "2026-01-01T00:00:00Z", size=100)
        self.github.release("v1.1.0", "2026-01-02T00:00:00Z", size=100)

        self.assertEqual(self.run_mirror(), 0, self.output)

        expected = [f"v{version}/{name}" for version in ("1.1.0", "1.0.0") for name in offered_names(version)]
        self.assertEqual([path for path, _, _ in self.github.downloads], expected)

    def test_a_second_run_asks_only_for_the_release_list(self):
        self.three_releases()

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(self.github.downloads, [])

    def test_a_release_that_is_not_complete_is_not_offered(self):
        def without(release, name):
            release["assets"] = [asset for asset in release["assets"] if asset["name"] != name]

        published = iter(range(1, 10))
        cases = {
            "v2.0.1": lambda r: without(r, "latest.yml"),
            "v2.0.2": lambda r: without(r, "AutoByteus_personal_macos-x64-2.0.2.dmg"),
            "v2.0.3": lambda r: without(r, "autobyteus-wsl-2.0.3-x64.json"),
            "v2.0.4": lambda r: [without(r, f"autobyteus-wsl-2.0.4-x64.tar.gz.00{n}") for n in (1, 2)],
            "v2.0.5": lambda r: self.github.asset_of(r, "latest.yml").update(state="starter"),
            "v2.0.6": lambda r: self.github.asset_of(r, "autobyteus-wsl-2.0.6-x64.tar.gz.002").update(state="starter"),
            "v2.0.7": lambda r: self.github.asset_of(r, "AutoByteus_personal_windows-2.0.7.exe").update(digest=None),
        }
        for tag, spoil in cases.items():
            spoil(self.github.release(tag, f"2026-02-0{next(published)}T00:00:00Z"))

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(self.offered(), [])
        self.assertEqual(self.github.downloads, [])

    def test_keeps_the_newest_three_by_publication_time(self):
        for tag, published in (("v1.3.0", "2026-01-04"), ("v1.0.0", "2026-01-01"), ("v1.2.0", "2026-01-03"),
                               ("v1.1.0", "2026-01-02")):
            self.github.release(tag, published + "T00:00:00Z")

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual({path.split("/")[0] for path in self.offered()}, {"v1.1.0", "v1.2.0", "v1.3.0"})

    def test_a_fourth_release_replaces_the_oldest_only_once_all_its_files_are_public(self):
        self.three_releases()
        self.github.release("v1.3.0", "2026-01-04T00:00:00Z")
        missing = "v1.3.0/AutoByteus_personal_linux-arm64-1.3.0.AppImage"
        self.github.fault = lambda path, start: 404 if path == missing else None

        self.assertEqual(self.run_mirror(), 1)

        self.assertEqual(
            self.offered(),
            sorted(
                [path for tag in ("v1.0.0", "v1.1.0", "v1.2.0", "v1.3.0") for path in self.github.paths(tag)
                 if path != missing]
            ),
        )

        self.github.fault = lambda path, start: None
        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(
            self.offered(),
            sorted(path for tag in ("v1.1.0", "v1.2.0", "v1.3.0") for path in self.github.paths(tag)),
        )
        self.assertFalse(os.path.exists(self.public("v1.0.0")))
        self.assertEqual(sorted(self.state()), self.offered())

    def test_an_incomplete_release_or_many_betas_remove_nothing(self):
        self.three_releases()
        before = self.offered()
        newest = self.github.release("v1.3.0", "2026-01-04T00:00:00Z")
        newest["assets"] = [asset for asset in newest["assets"] if asset["name"] != "latest.yml"]
        for number in range(1, 61):
            self.github.release(f"v1.4.0-beta.{number}", "2026-01-05T00:00:00Z", prerelease=True, size=10)
        self.github.pages.clear()

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(self.offered(), before)
        self.assertEqual(self.github.pages, [1, 2], "the stable releases are on the second page")
        self.assertEqual(self.github.downloads, [])

    def test_nothing_changes_when_github_cannot_be_read(self):
        self.three_releases()
        before = (self.offered(), self.state())
        leftover = os.path.join(self.folder, "incoming", "0" * 64)
        os.makedirs(leftover)

        for status, body in ((500, b""), (200, b"<html>"), (200, b'{"message": "rate limited"}'), (403, b"")):
            self.github.list_status, self.github.list_body = status, body
            self.assertEqual(self.run_mirror(), 1, f"{status} {body}")
            self.assertEqual((self.offered(), self.state()), before)
            self.assertTrue(os.path.isdir(leftover))
            self.assertIn("release list not readable", self.output)

    def test_fewer_than_three_complete_releases_remove_nothing(self):
        self.three_releases()
        self.github.releases = [r for r in self.github.releases if r["tag_name"] == "v1.2.0"]

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual({path.split("/")[0] for path in self.offered()}, {"v1.0.0", "v1.1.0", "v1.2.0"})

    # A file replaced on GitHub

    def replace(self, path, data):
        tag, name = path.split("/")
        release = next(r for r in self.github.releases if r["tag_name"] == tag)
        self.github.asset_of(release, name).update(size=len(data), digest="sha256:" + sha256(data))
        self.github.files[path] = data

    def test_a_replaced_file_is_withdrawn_before_anything_is_fetched(self):
        self.three_releases()
        path = "v1.0.0/autobyteus-wsl-1.0.0-x64.tar.gz.001"
        self.replace(path, content("republished", 3 * PIECE))
        self.github.release("v1.3.0", "2026-01-04T00:00:00Z")
        offered_at_first_download = []

        def note(requested, start):
            if not offered_at_first_download:
                offered_at_first_download.append(os.path.exists(self.public(path)))

        self.github.fault = note

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(offered_at_first_download, [False])
        self.assertFalse(os.path.exists(self.public("v1.0.0")), "v1.0.0 is the fourth release now")

    def test_a_replaced_file_of_a_kept_release_is_fetched_again(self):
        self.three_releases()
        path = "v1.2.0/AutoByteus_personal_windows-1.2.0.exe"
        data = content("republished", 2 * PIECE + 100)  # the same size as before
        self.replace(path, data)

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertIn(f"removed {path}", self.output)
        self.assertEqual(self.read(path), data)
        self.assertEqual(self.state()[path], sha256(data))
        self.assertEqual({requested for requested, _, _ in self.github.downloads}, {path})

    def test_a_file_github_is_uploading_again_is_withdrawn(self):
        self.three_releases()
        path = "v1.2.0/AutoByteus_personal_windows-1.2.0.exe"
        release = self.github.releases[0]
        self.github.asset_of(release, "AutoByteus_personal_windows-1.2.0.exe").update(state="starter", digest=None)

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertNotIn(path, self.offered())
        self.assertEqual({p.split("/")[0] for p in self.offered()}, {"v1.0.0", "v1.1.0", "v1.2.0"})

    def test_a_lost_state_file_fetches_everything_again(self):
        self.three_releases()
        os.remove(os.path.join(self.folder, "state.json"))

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(len(self.state()), 27)
        self.assertEqual(len({requested for requested, _, _ in self.github.downloads}), 27)

    # A fetch that goes wrong

    def one_release(self, size=2 * PIECE + 100):
        self.github.release("v1.2.0", "2026-01-03T00:00:00Z", size=size)
        path = "v1.2.0/AutoByteus_personal_windows-1.2.0.exe"
        return path, self.github.files[path]

    def fail_one(self, path, fault):
        self.github.fault = lambda requested, start: fault if requested == path else None

    def assert_failed_alone(self, path):
        self.assertNotIn(path, self.offered())
        self.assertEqual(self.offered(), [p for p in self.github.paths("v1.2.0") if p != path])
        self.assertNotIn(path, self.state())
        self.assertIn(f"failed {path}", self.output)

    def test_a_missing_file_fails_at_once_and_the_others_are_offered(self):
        path, _ = self.one_release(size=PIECE)
        self.fail_one(path, 404)

        self.assertEqual(self.run_mirror(), 1)

        self.assertEqual(len(self.github.requests_for(path)), 1)
        self.assert_failed_alone(path)

    def test_an_answer_that_is_not_the_asked_range_fails_at_once(self):
        path, _ = self.one_release(size=PIECE)
        for fault in ("whole", "other size"):
            self.github.downloads.clear()
            self.fail_one(path, fault)

            self.assertEqual(self.run_mirror(), 1)

            self.assertEqual(len(self.github.requests_for(path)), 1, fault)
            self.assertIn("not the asked range", self.output)
            self.assert_failed_alone(path)

    def test_no_further_piece_is_started_once_the_file_has_failed(self):
        self.limit(PIECES_AT_ONCE=2)
        path, _ = self.one_release(size=40 * PIECE)
        self.fail_one(path, 404)

        self.assertEqual(self.run_mirror(), 1)

        self.assertLessEqual(len(self.github.requests_for(path)), 2)

    def test_a_piece_is_tried_five_times(self):
        path, _ = self.one_release(size=PIECE)
        for fault in (500, 429, "ends early"):
            self.github.downloads.clear()
            self.fail_one(path, fault)

            self.assertEqual(self.run_mirror(), 1, str(fault))

            self.assertEqual(len(self.github.requests_for(path)), 5, str(fault))
            self.assert_failed_alone(path)

    def test_the_pauses_between_the_tries_of_a_piece(self):
        self.limit(RETRY_PAUSES=LIMITS["RETRY_PAUSES"])
        stop = mock.Mock()
        stop.is_set.return_value = False
        with mock.patch.object(mirror, "request_piece", side_effect=OSError("down")):
            with self.assertRaises(OSError):
                mirror.fetch_piece(None, 0, 1, "unused", stop)

        self.assertEqual([call.args[0] for call in stop.wait.call_args_list], [5, 10, 20, 40])

    def test_a_piece_that_comes_on_a_later_try_is_published(self):
        path, data = self.one_release(size=PIECE)
        faults = iter([429, "ends early", 503, None])
        self.github.fault = lambda requested, start: next(faults) if requested == path else None

        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(self.read(path), data)

    def test_a_download_that_never_answers_ends_after_the_quiet_limit(self):
        self.limit(QUIET_SECONDS=0.2)
        path, _ = self.one_release(size=PIECE)
        self.fail_one(path, "hang")
        started = time.monotonic()

        self.assertEqual(self.run_mirror(), 1)

        self.assertLess(time.monotonic() - started, 8)
        self.assertEqual(len(self.github.requests_for(path)), 5)
        self.assert_failed_alone(path)

    def test_a_trickling_download_ends_at_the_limit_for_a_whole_request(self):
        self.limit(REQUEST_SECONDS=0.3)
        path, _ = self.one_release(size=PIECE)
        self.fail_one(path, "trickle")  # a byte every 50 ms: never quiet, and 50 s for the piece
        started = time.monotonic()

        self.assertEqual(self.run_mirror(), 1)

        self.assertLess(time.monotonic() - started, 8)
        self.assertIn("took longer than", self.output)
        self.assert_failed_alone(path)

    def test_the_next_run_asks_only_for_the_missing_pieces(self):
        self.limit(PIECES_AT_ONCE=1)
        path, data = self.one_release(size=40 * PIECE)
        self.github.fault = lambda requested, start: 500 if requested == path and start >= 30 * PIECE else None

        self.assertEqual(self.run_mirror(), 1)

        self.assertEqual(self.pieces(data), [f"{number:05}" for number in range(30)])
        self.assert_failed_alone(path)

        self.github.downloads.clear()
        self.github.fault = lambda requested, start: None
        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual([start // PIECE for start, _ in self.github.requests_for(path)], list(range(30, 40)))
        self.assertEqual(self.read(path), data)
        self.assertEqual(self.pieces(data), [])

    def test_wrong_bytes_are_not_offered_and_are_all_fetched_again(self):
        path, data = self.one_release()
        self.fail_one(path, "wrong bytes")

        self.assertEqual(self.run_mirror(), 1)

        self.assertIn("wrong bytes", self.output)
        self.assertEqual(self.pieces(data), [])
        self.assert_failed_alone(path)

        self.github.downloads.clear()
        self.github.fault = lambda requested, start: None
        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(len(self.github.requests_for(path)), 3)
        self.assertEqual(self.read(path), data)

    def test_pieces_of_a_file_github_replaced_are_deleted(self):
        path, data = self.one_release()
        self.github.fault = lambda requested, start: 404 if requested == path and start else None
        self.limit(PIECES_AT_ONCE=1)
        self.assertEqual(self.run_mirror(), 1)
        self.assertEqual(self.pieces(data), ["00000"])

        self.replace(path, content("republished", 2 * PIECE + 100))
        self.github.fault = lambda requested, start: None
        self.assertEqual(self.run_mirror(), 0, self.output)

        self.assertEqual(os.listdir(os.path.join(self.folder, "incoming")), [])

    def test_a_file_starts_only_if_ten_gigabytes_stay_free_beside_twice_its_size(self):
        self.limit(KEEP_FREE_BYTES=LIMITS["KEEP_FREE_BYTES"])
        self.one_release(size=PIECE)
        usage = shutil.disk_usage(self.folder)

        with mock.patch("shutil.disk_usage", return_value=usage._replace(free=10 * 1000**3 + 2 * PIECE - 1)):
            self.assertEqual(self.run_mirror(), 1)
        self.assertEqual(self.github.downloads, [])
        self.assertEqual(self.offered(), [])
        self.assertIn("not enough disk space", self.output)

        with mock.patch("shutil.disk_usage", return_value=usage._replace(free=10 * 1000**3 + 2 * PIECE)):
            self.assertEqual(self.run_mirror(), 0, self.output)
        self.assertEqual(self.offered(), self.github.paths("v1.2.0"))

    # For the web server

    def test_what_is_published_can_be_read_by_the_web_server_whatever_the_umask(self):
        os.umask(0o077)
        self.one_release(size=10)

        self.assertEqual(self.run_mirror(), 0, self.output)

        for directory, _, names in os.walk(self.public()):
            self.assertEqual(stat.S_IMODE(os.stat(directory).st_mode), 0o755, directory)
            for name in names:
                self.assertEqual(stat.S_IMODE(os.stat(os.path.join(directory, name)).st_mode), 0o644, name)

    def test_the_command_line_runs_once_and_its_exit_says_how_it_went(self):
        command = [sys.executable, "-I", SCRIPT, "--folder", self.folder, "--releases-url",
                   self.github.url + "/releases"]

        self.assertEqual(subprocess.run(command, capture_output=True, timeout=60).returncode, 0)
        self.github.list_status = 500
        failed = subprocess.run(command, capture_output=True, timeout=60)

        self.assertEqual(failed.returncode, 1)
        self.assertIn(b"release list not readable", failed.stdout)


if __name__ == "__main__":
    unittest.main()
