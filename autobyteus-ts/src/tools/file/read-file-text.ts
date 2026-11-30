import { createReadStream } from 'fs';
import fs from 'fs/promises';
import { StringDecoder } from 'string_decoder';

/**
 * The most text one read_file call returns (autobyteus-654 K1, DEC-004): 2 MiB is far beyond any model's context
 * window, so a larger whole file is refused and a line range stops there with a continuation.
 */
export const READ_FILE_TEXT_LIMIT_BYTES = 2 * 1024 * 1024;
/** How much of a file above the limit the binary rule looks at. */
export const READ_FILE_BINARY_PREFIX_BYTES = 64 * 1024;

/**
 * One line with its own terminator: everything up to and including a `\n`, or the last line without one. A `\r` stays
 * in its line, so `\r\n` reads back as `\r\n`.
 */
export const LINE_PATTERN = /[^\n]*(?:\n|$)/g;

const strictUtf8Decoder = new TextDecoder('utf-8', { fatal: true });

const isValidUtf8 = (bytes: Uint8Array): boolean => {
  try {
    strictUtf8Decoder.decode(bytes);
    return true;
  } catch {
    return false;
  }
};

/** The bytes without a multi-byte character the cut left incomplete at their end (up to 3 bytes). */
const withoutCutCharacter = (bytes: Uint8Array): Uint8Array => {
  let start = bytes.length - 1;
  let continuation = 0;
  while (start >= 0 && continuation < 3 && (bytes[start]! & 0xc0) === 0x80) {
    start -= 1;
    continuation += 1;
  }
  if (start < 0) return bytes;
  const lead = bytes[start]!;
  const length = lead >= 0xf0 ? 4 : lead >= 0xe0 ? 3 : lead >= 0xc0 ? 2 : 1;
  return bytes.length - start < length ? bytes.subarray(0, start) : bytes;
};

/**
 * Binary (DEC-007): a NUL byte AND bytes that are not valid UTF-8. Text with stray NULs (for example build logs) is
 * valid UTF-8 and reads as text; bytes without a NUL are never binary. `prefix`: the bytes are only the file's start,
 * so a character the cut split is left out of the UTF-8 check.
 */
export const isBinaryText = (bytes: Uint8Array, prefix: boolean): boolean =>
  bytes.includes(0) && !isValidUtf8(prefix ? withoutCutCharacter(bytes) : bytes);

/** The first `READ_FILE_BINARY_PREFIX_BYTES` of a file. */
export const readFilePrefix = async (filePath: string): Promise<Uint8Array> => {
  const handle = await fs.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(READ_FILE_BINARY_PREFIX_BYTES);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
};

/** A size as people read it, with its exact bytes. */
export const describeSize = (bytes: number): string =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MiB (${bytes} bytes)`
    : bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KiB (${bytes} bytes)` : `${bytes} bytes`;

/** A line as read_file returns it: with its number in front when asked, its terminator kept. */
export const formatLine = (lineNo: number, line: string, includeLineNumbers: boolean): string => {
  if (!includeLineNumbers) return line;
  const hasNewline = line.endsWith('\n');
  return `${lineNo}: ${hasNewline ? line.slice(0, -1) : line}${hasNewline ? '\n' : ''}`;
};

export type LineRange = Readonly<{ startLine: number; endLine: number | null; includeLineNumbers: boolean }>;

const stoppedNote = (lastLine: number): string =>
  `[read_file stopped after line ${lastLine} at 2 MiB; continue with start_line=${lastLine + 1}]`;

/**
 * The selected lines of a file of any size, streamed (never loaded whole): chunks decoded with a `StringDecoder` (a
 * character split across chunks stays whole) and split as `LINE_PATTERN` does. The returned text stops before it would
 * pass `READ_FILE_TEXT_LIMIT_BYTES`, ending with where to continue. A selected line that alone is longer than the limit
 * is refused when it is the first one, and otherwise left for the next call, so a continuation never repeats empty.
 */
export const readLineRangeStreamed = async (filePath: string, range: LineRange): Promise<string> => {
  const limit = READ_FILE_TEXT_LIMIT_BYTES;
  const out: string[] = [];
  let outBytes = 0;
  let lineNo = 1;
  let current = '';
  let currentBytes = 0;
  let started = false;
  let tooLong = false;
  let note: string | null = null;
  const selected = () => lineNo >= range.startLine && (range.endLine === null || lineNo <= range.endLine);
  const prefixBytes = () => (range.includeLineNumbers ? Buffer.byteLength(`${lineNo}: `) : 0);

  /** Adds text to the current line; false when the call is to stop (the line cannot be returned after others). */
  const append = (text: string): boolean => {
    if (text.length === 0) return true;
    started = true;
    if (!selected()) return true;
    currentBytes += Buffer.byteLength(text);
    if (!tooLong) current += text;
    if (currentBytes + prefixBytes() > limit) {
      tooLong = true;
      current = '';
    }
    if (out.length > 0 && outBytes + currentBytes + prefixBytes() > limit) {
      note = stoppedNote(lineNo - 1);
      return false;
    }
    return true;
  };

  /** Ends the current line; false when the call is to stop. */
  const finishLine = (): boolean => {
    if (selected()) {
      if (tooLong && out.length === 0) {
        throw new Error(
          `line ${lineNo} of '${filePath}' is ${describeSize(currentBytes)}, longer than the 2 MiB read limit; read_file cannot return it.`,
        );
      }
      const formatted = formatLine(lineNo, current, range.includeLineNumbers);
      const size = Buffer.byteLength(formatted);
      if (tooLong || outBytes + size > limit) {
        note = stoppedNote(lineNo - 1);
        return false;
      }
      out.push(formatted);
      outBytes += size;
    }
    lineNo += 1;
    current = '';
    currentBytes = 0;
    started = false;
    tooLong = false;
    return range.endLine === null || lineNo <= range.endLine;
  };

  const stream = createReadStream(filePath);
  const decoder = new StringDecoder('utf8');
  /** Splits decoded text into the current line and the lines it ends; false when the call is to stop. */
  const take = (text: string): boolean => {
    let from = 0;
    for (;;) {
      const newline = text.indexOf('\n', from);
      if (newline === -1) return append(text.slice(from));
      if (!append(text.slice(from, newline + 1)) || !finishLine()) return false;
      from = newline + 1;
    }
  };
  try {
    let going = true;
    for await (const chunk of stream) {
      going = take(decoder.write(chunk as Buffer));
      if (!going) break;
    }
    if (going && take(decoder.end()) && started) finishLine();
  } finally {
    stream.destroy();
  }
  return note ? `${out.join('')}${out.length > 0 && !out[out.length - 1]!.endsWith('\n') ? '\n' : ''}${note}` : out.join('');
};
