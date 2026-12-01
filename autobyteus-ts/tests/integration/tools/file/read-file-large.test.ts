import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { readFile } from '../../../../src/tools/file/read-file.js';
import {
  READ_FILE_BINARY_PREFIX_BYTES,
  READ_FILE_TEXT_LIMIT_BYTES,
  readLineRangeStreamed,
} from '../../../../src/tools/file/read-file-text.js';

// autobyteus-654 K1 (R-2, R-7, DEC-004): read_file checks the size first. A text file over 2 MiB is never loaded whole:
// a whole read is refused with how to read it in parts, a line range streams and returns at most 2 MiB with where to
// continue, and a single selected line over 2 MiB is refused. Up to 2 MiB a file reads as before. The streamed path keeps
// every line terminator exactly and gives the same text as the whole-file path. Real files in a temp folder.
const MiB = 1024 * 1024;
const context = { agentId: 'agent-k1', workspaceRootPath: null };
let dir = '';
const file = async (name: string, content: string | Buffer): Promise<string> => {
  const filePath = path.join(dir, name);
  await fs.writeFile(filePath, content);
  return filePath;
};
/** `count` lines of `width` characters (plus the newline), numbered so a cut shows. */
const lines = (count: number, width: number, from = 1): string =>
  Array.from({ length: count }, (_, index) => `${String(from + index).padStart(8, '0')}${'x'.repeat(width - 8)}\n`).join('');

beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'read-file-k1-')); });
afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe('read_file over 2 MiB', () => {
  it('refuses a whole read with the size and how to read it in parts, without loading the file', async () => {
    const big = await file('big.log', lines(40_000, 99)); // 4,000,000 bytes
    const whole = vi.spyOn(fs, 'readFile');
    await expect(readFile(context, big)).rejects.toThrow(
      `'${big}' is 3.8 MiB (4000000 bytes), too large to read whole. Read it in parts with start_line and end_line (for example start_line=1, end_line=2000).`,
    );
    expect(whole).not.toHaveBeenCalled();
    // The spy sees read_file's reads: a small file is read whole, as before.
    await readFile(context, await file('small.txt', 'a\n'));
    expect(whole).toHaveBeenCalledTimes(1);
  });

  it('streams a line range of a big file: exactly the asked lines, numbered', async () => {
    const big = await file('big.log', lines(40_000, 99));
    const whole = vi.spyOn(fs, 'readFile');
    const text = await readFile(context, big, null, 30_001, 30_003) as string;
    expect(text).toBe(`30001: ${lines(1, 99, 30_001)}30002: ${lines(1, 99, 30_002)}30003: ${lines(1, 99, 30_003)}`);
    expect(whole).not.toHaveBeenCalled();
    expect(await readFile(context, big, null, 39_999, null, false)).toBe(lines(2, 99, 39_999));
  });

  it('stops a range at 2 MiB with where to continue; the next call continues there', async () => {
    const big = await file('big.log', lines(40_000, 99));
    const first = await readFile(context, big, null, 1) as string;
    const match = /\[read_file stopped after line (\d+) at 2 MiB; continue with start_line=(\d+)\]$/.exec(first);
    expect(match).not.toBeNull();
    const [last, next] = [Number(match![1]), Number(match![2])];
    expect(next).toBe(last + 1);
    const body = first.slice(0, first.lastIndexOf('[read_file stopped'));
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(READ_FILE_TEXT_LIMIT_BYTES);
    expect(body.endsWith(`${last}: ${lines(1, 99, last)}`)).toBe(true);
    const second = await readFile(context, big, null, next, next) as string;
    expect(second).toBe(`${next}: ${lines(1, 99, next)}`);
  });

  it('refuses a first selected line longer than 2 MiB with its size (R-7)', async () => {
    const oneLine = await file('one-line.json', `${'y'.repeat(3 * MiB)}\n`);
    await expect(readFile(context, oneLine, null, 1)).rejects.toThrow(
      `line 1 of '${oneLine}' is 3.0 MiB (3145729 bytes), longer than the 2 MiB read limit; read_file cannot return it.`,
    );
  });

  it('returns the lines before a long line, then the next call refuses it: no empty continuation (R-7)', async () => {
    const mixed = await file('mixed.txt', `short first line\n${'z'.repeat(3 * MiB)}\nthird\n`);
    const first = await readFile(context, mixed, null, 1);
    expect(first).toBe('1: short first line\n[read_file stopped after line 1 at 2 MiB; continue with start_line=2]');
    await expect(readFile(context, mixed, null, 2)).rejects.toThrow(`line 2 of '${mixed}' is 3.0 MiB`);
    expect(await readFile(context, mixed, null, 3)).toBe('3: third\n');
  });

  it('applies the binary rule to the first 64 KiB; a character cut at 64 KiB is not taken for broken UTF-8', async () => {
    const binary = Buffer.alloc(3 * MiB, 0x41);
    binary[10] = 0x00;
    binary[11] = 0xff;
    const binaryPath = await file('blob.bin.txt', binary);
    await expect(readFile(context, binaryPath, null, 1, 1)).rejects.toThrow('is a binary file and cannot be read as text');

    // Valid UTF-8 with a stray NUL whose 3-byte character "€" straddles the 64 KiB boundary: text.
    const head = Buffer.alloc(READ_FILE_BINARY_PREFIX_BYTES - 1, 0x61);
    head[5] = 0x00;
    const straddling = Buffer.concat([head, Buffer.from('€\n', 'utf8'), Buffer.from(lines(30_000, 99))]);
    const textPath = await file('straddle.log', straddling);
    expect(await readFile(context, textPath, null, 2, 2)).toBe(`2: ${lines(1, 99, 1)}`);

    // The accepted difference: a NUL and invalid bytes only beyond 64 KiB read as text.
    const late = Buffer.concat([Buffer.from(lines(30_000, 99)), Buffer.from([0x00, 0xff, 0x0a])]);
    expect(await readFile(context, await file('late.log', late), null, 30_001, 30_001)).toBe('30001: \u0000�\n');
  });
});

describe('read_file: the streamed range path and the whole-file path give the same text (R-2 parity)', () => {
  const cases: Array<[string, string]> = [
    ['LF', 'alpha\nbeta\n\ngamma\n'],
    ['CRLF', 'alpha\r\nbeta\r\n\r\ngamma\r\n'],
    ['no final newline', 'alpha\nbeta\ngamma'],
    ['a lone CR and a line separator', 'a\rb\nc d\ne'],
  ];

  it.each(cases)('%s: identical, terminators kept', async (_label, content) => {
    const small = await file('small.txt', content);
    for (const includeLineNumbers of [true, false]) {
      const whole = await readFile(context, small, null, null, null, includeLineNumbers);
      const streamed = await readLineRangeStreamed(small, { startLine: 1, endLine: null, includeLineNumbers });
      expect(streamed).toBe(whole);
      for (const [start, end] of [[2, 3], [3, null], [1, 1]] as const) {
        expect(await readLineRangeStreamed(small, { startLine: start, endLine: end, includeLineNumbers }))
          .toBe(await readFile(context, small, null, start, end, includeLineNumbers));
      }
    }
    expect(await readFile(context, small, null, null, null, false)).toBe(content);
  });

  it('a multi-byte character across a stream chunk boundary stays whole', async () => {
    // The read stream's chunks are 64 KiB: "日本" starts 1 byte before the first chunk ends.
    const content = `${'a'.repeat(64 * 1024 - 1)}日本\nnext line ✓\n`;
    const small = await file('multibyte.txt', content);
    const whole = await readFile(context, small, null, null, null, false);
    expect(whole).toBe(content);
    expect(await readLineRangeStreamed(small, { startLine: 1, endLine: null, includeLineNumbers: false })).toBe(whole);
    expect(await readLineRangeStreamed(small, { startLine: 2, endLine: 2, includeLineNumbers: true })).toBe('2: next line ✓\n');
  });

  it('a CRLF file reads with its content (the old split dropped every CRLF line\'s text)', async () => {
    const crlf = await file('windows.txt', 'first\r\nsecond\r\n');
    expect(await readFile(context, crlf)).toBe('1: first\r\n2: second\r\n');
  });
});
