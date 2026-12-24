#!/usr/bin/env python3
"""Samples the test machine's screen and reports when GNOME's permission window is on it (its orange Share button).

  watch.py live SECONDS NAME     sample for SECONDS, keep the first frame with the window as shots/NAME.png
  watch.py check PICTURE.png     the same test on a saved picture (to prove the detector)
"""
import os
import struct
import sys
import time
import zlib

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from vm import ROOT, Monitor  # noqa: E402

BOX = (928, 176, 992, 202)  # inside the Share button at 1280x800


def orange(red, green, blue):
    return red > 160 and green < 120 and blue < 80


def share_of(width, rows):
    left, top, right, bottom = BOX
    hits = total = 0
    for y in range(top, bottom):
        for x in range(left, right):
            total += 1
            hits += orange(*rows[y][3 * x:3 * x + 3])
    return hits / total


def ppm(path):
    data = open(path, 'rb').read()
    magic, size, depth, pixels = data.split(b'\n', 3)
    width, height = map(int, size.split())
    return width, [pixels[y * width * 3:(y + 1) * width * 3] for y in range(height)]


def png(path):
    data = open(path, 'rb').read()
    at, chunks, header = 8, b'', None
    while at < len(data):
        length, kind = struct.unpack('>I4s', data[at:at + 8])
        body = data[at + 8:at + 8 + length]
        if kind == b'IHDR':
            header = struct.unpack('>IIBBBBB', body)
        elif kind == b'IDAT':
            chunks += body
        at += 12 + length
    width, height, depth, colour = header[:4]
    assert depth == 8 and colour == 2, header
    raw, step, stride, rows = zlib.decompress(chunks), 3, width * 3, []
    previous = bytes(stride)
    for y in range(height):
        kind, line = raw[y * (stride + 1)], bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        for i in range(stride):
            a = line[i - step] if i >= step else 0
            b, c = previous[i], previous[i - step] if i >= step else 0
            if kind == 1:
                line[i] = (line[i] + a) & 255
            elif kind == 2:
                line[i] = (line[i] + b) & 255
            elif kind == 3:
                line[i] = (line[i] + (a + b) // 2) & 255
            elif kind == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[i] = (line[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        previous = bytes(line)
        rows.append(previous)
    return width, rows


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'check':
        print(f'orange share of the Share button box: {share_of(*png(sys.argv[2])):.2f}')
    else:
        seconds, name = float(sys.argv[2]), sys.argv[3]
        monitor, path = Monitor(), f'{ROOT}/shots/.watch.ppm'
        end, frames, seen = time.time() + seconds, 0, []
        while time.time() < end:
            monitor.run('screendump', filename=path)
            frames += 1
            if share_of(*ppm(path)) > 0.5:
                if not seen:
                    monitor.shot(name)
                seen.append(time.time())
            if os.path.exists(f'{ROOT}/shots/.watch.stop'):
                seconds = time.time() - (end - seconds)
                break
            time.sleep(0.1)
        span = f'{seen[-1] - seen[0]:.1f} s' if seen else 'never'
        print(f'{frames} pictures in {seconds:.0f} s; permission window seen in {len(seen)} of them ({span})')
