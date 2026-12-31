#!/usr/bin/env python3
"""Download mirror: keeps a public copy of the newest stable AutoByteus release files.

One run copies what is missing from GitHub and then ends. The systemd timer beside this file
starts it every 15 minutes. Installation, checks and recovery: RELEASE.md, "Download mirror".
Python standard library only.

    mirror_releases.py --folder <dir> [--releases-url <url>]

<dir>/public/v<version>/<file>  what the web server offers: each file is complete and had
                                GitHub's SHA-256 when it was put there
<dir>/state.json                the SHA-256 each public file was checked against
<dir>/incoming/<sha256>/        the finished pieces of a file that is not complete yet

The run exits 1 when GitHub's release list can't be read (nothing is changed then) or when a
file failed; the next run tries again.
"""

import argparse
import hashlib
import http.client
import json
import os
import re
import shutil
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from typing import NamedTuple

RELEASES_URL = "https://api.github.com/repos/AutoByteus/autobyteus-workspace/releases"
RELEASES_PER_PAGE = 50
KEPT_RELEASES = 3

PIECE_BYTES = 4 * 1024 * 1024
PIECES_AT_ONCE = 16
QUIET_SECONDS = 30  # a request ends after this long without a byte,
REQUEST_SECONDS = 15 * 60  # and after this long in all
RETRY_PAUSES = (5, 10, 20, 40)  # seconds; a piece is tried once more than there are pauses
KEEP_FREE_BYTES = 10 * 1000**3  # stays free on the disk beside a file's pieces and joined copy

# The files of a stable release that are offered, besides the Windows app's Linux system.
INSTALLERS = (
    "AutoByteus_personal_windows-{}.exe",
    "AutoByteus_personal_macos-arm64-{}.dmg",
    "AutoByteus_personal_macos-x64-{}.dmg",
    "AutoByteus_personal_linux-x64-{}.AppImage",
    "AutoByteus_personal_linux-arm64-{}.AppImage",
    "AutoByteus_personal_android-{}-release.apk",
)
UPLOADED_LAST = "latest.yml"  # a release without it is still being published; it is not copied


class ReleaseFile(NamedTuple):
    path: str  # "v<version>/<name on GitHub>", its place below public/
    url: str
    size: int
    sha256: str


class FetchError(Exception):
    """This run can't get the file."""


class Refused(FetchError):
    """An answer that asking again won't change."""


def log(message):
    print(message, flush=True)


# GitHub's releases


def digest_of(asset):
    """GitHub's SHA-256 of an asset, or None while the asset is not completely there."""
    match = re.fullmatch("sha256:([0-9a-f]{64})", asset.get("digest") or "")
    return match.group(1) if match and asset.get("state") == "uploaded" else None


def release_files(release):
    """The files to offer of a complete stable release, installers first; otherwise None."""
    tag = release["tag_name"]
    if release["draft"] or release["prerelease"] or not re.fullmatch(r"v\d+\.\d+\.\d+", tag):
        return None
    version = tag[1:]
    archive = f"autobyteus-wsl-{version}-x64"
    assets = {asset["name"]: asset for asset in release["assets"]}
    parts = sorted(n for n in assets if re.fullmatch(re.escape(archive) + r"\.tar\.gz\.\d{3}", n))
    names = [pattern.format(version) for pattern in INSTALLERS] + [archive + ".json"] + parts
    needed = names + [UPLOADED_LAST]
    if not parts or any(name not in assets or not digest_of(assets[name]) for name in needed):
        return None
    return [
        ReleaseFile(f"{tag}/{name}", assets[name]["browser_download_url"], assets[name]["size"],
                    digest_of(assets[name]))
        for name in names
    ]


def open_url(url, headers):
    request = urllib.request.Request(url, headers={"User-Agent": "autobyteus-download-mirror", **headers})
    try:
        return urllib.request.urlopen(request, timeout=QUIET_SECONDS)
    except urllib.error.HTTPError as error:
        error.close()  # only its status is used
        raise


def read_releases(releases_url):
    """GitHub's releases, page by page until the kept ones are found or the list ends."""
    releases = []
    page = 1
    while True:
        with open_url(f"{releases_url}?per_page={RELEASES_PER_PAGE}&page={page}", {}) as response:
            batch = json.load(response)
        if not isinstance(batch, list):
            raise ValueError("the release list is not a list")
        releases += batch
        complete = sum(1 for release in releases if release_files(release))
        if complete >= KEPT_RELEASES or len(batch) < RELEASES_PER_PAGE:
            return releases
        page += 1


def newest_releases(releases):
    """The files of each of the newest complete stable releases, newest first."""
    complete = [release for release in releases if release_files(release)]
    complete.sort(key=lambda release: release["published_at"], reverse=True)
    return [release_files(release) for release in complete[:KEPT_RELEASES]]


# The mirror's folder


def public_path(folder, path):
    return os.path.join(folder, "public", path)


def read_state(folder):
    try:
        with open(os.path.join(folder, "state.json"), encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return {}


def write_state(folder, state):
    target = os.path.join(folder, "state.json")
    with open(target + ".new", "w", encoding="utf-8") as file:
        json.dump(state, file, indent=1, sort_keys=True)
    os.replace(target + ".new", target)


def is_public(folder, state, file):
    try:
        size = os.path.getsize(public_path(folder, file.path))
    except FileNotFoundError:
        return False
    return size == file.size and state.get(file.path) == file.sha256


def remove_stale(folder, state, releases, wanted):
    """Withdraws what GitHub no longer has in these bytes, and pieces nobody will use."""
    listed_tags = {release["tag_name"] for release in releases}
    now = {
        f"{release['tag_name']}/{asset['name']}": digest_of(asset)
        for release in releases
        for asset in release["assets"]
    }
    for path, checked in list(state.items()):
        if path.split("/")[0] in listed_tags and now.get(path) != checked:
            if os.path.exists(public_path(folder, path)):
                os.remove(public_path(folder, path))
            del state[path]
            write_state(folder, state)
            log(f"removed {path}: GitHub no longer has this file")
    digests = {file.sha256 for file in wanted}
    for name in os.listdir(os.path.join(folder, "incoming")):
        if name not in digests:
            shutil.rmtree(os.path.join(folder, "incoming", name))


def remove_other_releases(folder, state, kept_tags):
    for tag in os.listdir(os.path.join(folder, "public")):
        if tag not in kept_tags:
            shutil.rmtree(public_path(folder, tag))
            log(f"removed {tag}: newer releases replace it")
    kept = {path: sha256 for path, sha256 in state.items() if path.split("/")[0] in kept_tags}
    if kept != state:
        write_state(folder, kept)


# One file


def request_piece(file, start, end, target):
    deadline = time.monotonic() + REQUEST_SECONDS
    try:
        response = open_url(file.url, {"Range": f"bytes={start}-{end}"})
    except urllib.error.HTTPError as error:
        if 400 <= error.code < 500 and error.code != 429:
            raise Refused(f"HTTP {error.code}") from error
        raise
    with response:
        answered = response.headers.get("Content-Range")
        if response.status != 206 or answered != f"bytes {start}-{end}/{file.size}":
            raise Refused(f"not the asked range: HTTP {response.status}, Content-Range {answered}")
        left = end - start + 1
        with open(target + ".new", "wb") as piece:
            while left:
                if time.monotonic() > deadline:
                    raise TimeoutError(f"a piece took longer than {REQUEST_SECONDS} s")
                data = response.read1(min(left, 65536))  # returns what is there, so the clock is read
                if not data:
                    raise OSError("the answer ended early")
                piece.write(data)
                left -= len(data)
    os.replace(target + ".new", target)


def fetch_piece(file, start, end, target, stop):
    """Tries one piece until it is there, its tries are used, or the file has failed elsewhere."""
    try:
        for pause in (*RETRY_PAUSES, None):
            if stop.is_set():
                return
            try:
                request_piece(file, start, end, target)
                return
            except (OSError, http.client.HTTPException):
                if pause is None:
                    raise
                stop.wait(pause)
    except BaseException:
        stop.set()  # no further piece of this file is started
        raise


def fetch(folder, file, pieces):
    """Gets the missing pieces, joins them, checks the whole and returns the joined file."""
    free = shutil.disk_usage(folder).free
    if free - 2 * file.size < KEEP_FREE_BYTES:
        raise FetchError(f"not enough disk space: {free} bytes are free")
    os.makedirs(pieces, exist_ok=True)
    ranges = [
        (start, min(start + PIECE_BYTES, file.size) - 1, os.path.join(pieces, f"{start // PIECE_BYTES:05}"))
        for start in range(0, file.size, PIECE_BYTES)
    ]
    stop = threading.Event()
    with ThreadPoolExecutor(PIECES_AT_ONCE) as pool:
        jobs = [
            pool.submit(fetch_piece, file, start, end, target, stop)
            for start, end, target in ranges
            if not os.path.exists(target)
        ]
    for job in jobs:
        job.result()
    digest = hashlib.sha256()
    size = 0
    joined = os.path.join(pieces, "joined")
    with open(joined, "wb") as whole:
        for _, _, target in ranges:
            with open(target, "rb") as piece:
                for block in iter(lambda: piece.read(1 << 20), b""):
                    digest.update(block)
                    whole.write(block)
                    size += len(block)
        whole.flush()
        os.fsync(whole.fileno())
    if size != file.size or digest.hexdigest() != file.sha256:
        shutil.rmtree(pieces)
        raise FetchError("wrong bytes: size or SHA-256 differ from GitHub's")
    return joined


def publish(folder, state, file):
    started = time.monotonic()
    pieces = os.path.join(folder, "incoming", file.sha256)
    joined = fetch(folder, file, pieces)
    target = public_path(folder, file.path)
    os.makedirs(os.path.dirname(target), exist_ok=True)
    os.replace(joined, target)
    state[file.path] = file.sha256
    write_state(folder, state)
    shutil.rmtree(pieces)
    log(f"published {file.path}: {file.size} bytes in {time.monotonic() - started:.0f} s")


# One run


def run(folder, releases_url):
    for name in ("public", "incoming"):
        os.makedirs(os.path.join(folder, name), exist_ok=True)
    failed = set()
    while True:
        # The list is read again before each file, so a replaced file stays public for one fetch at most.
        try:
            releases = read_releases(releases_url)
        except (OSError, http.client.HTTPException, ValueError) as error:
            log(f"release list not readable: {error}")
            return 1
        kept = newest_releases(releases)
        wanted = [file for files in kept for file in files]
        state = read_state(folder)
        remove_stale(folder, state, releases, wanted)
        missing = [file for file in wanted if not is_public(folder, state, file)]
        untried = [file for file in missing if file not in failed]
        if not untried:
            break
        try:
            publish(folder, state, untried[0])
        except (OSError, http.client.HTTPException, FetchError) as error:
            failed.add(untried[0])
            log(f"failed {untried[0].path}: {error}")
    if len(kept) == KEPT_RELEASES and not missing:
        remove_other_releases(folder, state, {file.path.split("/")[0] for file in wanted})
    return 1 if failed else 0


def main(arguments=None):
    parser = argparse.ArgumentParser(description="Copy the newest stable release files into a public folder.")
    parser.add_argument("--folder", required=True, help="the mirror's folder; public/ below it is served")
    parser.add_argument("--releases-url", default=RELEASES_URL, help="GitHub's release list")
    options = parser.parse_args(arguments)
    os.umask(0o022)  # the web server's user must be able to read what is published
    return run(options.folder, options.releases_url)


if __name__ == "__main__":
    sys.exit(main())
