import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const settings = vi.hoisted(() => ({ values: new Map<string, string>() }));
vi.mock("../../../src/config/app-config-provider.js", () => ({
  appConfigProvider: { config: { get: (key: string) => settings.values.get(key) } },
}));

import {
  CONTEXT_FILE_AUDIO_VIDEO_MAX_MB_SETTING_KEY as AUDIO_VIDEO,
  CONTEXT_FILE_OTHER_MAX_MB_SETTING_KEY as OTHER,
  normalizeContextFileAudioVideoMaxMbForPersistence,
  normalizeContextFileOtherMaxMbForPersistence,
  resolveContextFileSizeLimits,
} from "../../../src/config/context-file-size-limit-settings.js";
import {
  audioVideoContextFileMimeTypes, contextFileMaxBytesFor, contextFileUploadCapBytes,
} from "../../../src/context-files/domain/context-file-upload-policy.js";

const MiB = 1024 * 1024;

describe("context-file size limit settings (AC-004; autobyteus-673 REQ-002)", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => { warn = vi.spyOn(console, "warn").mockImplementation(() => undefined); });
  afterEach(() => { settings.values.clear(); warn.mockRestore(); });

  it("has no default: unset (or blank) means no limit for either type, logging nothing", () => {
    expect(resolveContextFileSizeLimits()).toEqual({ otherFileMaxBytes: null, audioVideoMaxBytes: null });
    settings.values.set(OTHER, "  "); settings.values.set(AUDIO_VIDEO, "");
    expect(resolveContextFileSizeLimits()).toEqual({ otherFileMaxBytes: null, audioVideoMaxBytes: null });
    expect(warn).not.toHaveBeenCalled();
  });

  it("a set limit applies; unset again (no stored value) means no limit, without a restart (AC-002)", () => {
    settings.values.set(OTHER, "100");
    expect(resolveContextFileSizeLimits()).toEqual({ otherFileMaxBytes: 100 * MiB, audioVideoMaxBytes: null });
    settings.values.delete(OTHER);
    expect(resolveContextFileSizeLimits().otherFileMaxBytes).toBeNull();
  });

  it("reads a changed value at the next call (no restart)", () => {
    settings.values.set(AUDIO_VIDEO, "500");
    expect(resolveContextFileSizeLimits().audioVideoMaxBytes).toBe(500 * MiB);
    settings.values.set(AUDIO_VIDEO, "600");
    expect(resolveContextFileSizeLimits().audioVideoMaxBytes).toBe(600 * MiB);
  });

  it.each(["abc", "0", "-5", "1.5", "10241", "1e3", "5 GB"])("ignores the invalid audio/video value %j: no limit", (raw) => {
    settings.values.set(AUDIO_VIDEO, raw);
    expect(resolveContextFileSizeLimits().audioVideoMaxBytes).toBeNull();
  });

  it.each(["abc", "0", "1025", "2.5"])("ignores the invalid other-file value %j: no limit", (raw) => {
    settings.values.set(OTHER, raw);
    expect(resolveContextFileSizeLimits().otherFileMaxBytes).toBeNull();
  });

  it("logs an invalid stored value once per distinct value, naming the key and that no limit applies", () => {
    settings.values.set(OTHER, "twenty");
    for (let i = 0; i < 3; i++) resolveContextFileSizeLimits();
    settings.values.set(OTHER, "zero");
    resolveContextFileSizeLimits(); resolveContextFileSizeLimits();
    const lines = warn.mock.calls.map((call: unknown[]) => String(call[0])).filter((line: string) => line.includes(OTHER));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('"twenty"');
    expect(lines[0]).toContain("no other-file size limit applies");
    expect(lines[1]).toContain('"zero"');
  });

  it("accepts the range ends and trims whitespace", () => {
    settings.values.set(OTHER, " 1024 "); settings.values.set(AUDIO_VIDEO, "1");
    expect(resolveContextFileSizeLimits()).toEqual({ otherFileMaxBytes: 1024 * MiB, audioVideoMaxBytes: MiB });
  });

  it("refuses invalid values on save and normalizes valid ones", () => {
    expect(normalizeContextFileAudioVideoMaxMbForPersistence(" 4096 ")).toEqual([true, "4096"]);
    expect(normalizeContextFileAudioVideoMaxMbForPersistence("10241")[0]).toBe(false);
    expect(normalizeContextFileAudioVideoMaxMbForPersistence("two")[0]).toBe(false);
    expect(normalizeContextFileOtherMaxMbForPersistence("50")).toEqual([true, "50"]);
    expect(normalizeContextFileOtherMaxMbForPersistence("1025")[0]).toBe(false);
    expect(normalizeContextFileOtherMaxMbForPersistence("0")[0]).toBe(false);
  });

  it("saves a blank value as empty: no limit (autobyteus-673 DEC-004)", () => {
    for (const blank of ["", "  "]) {
      expect(normalizeContextFileOtherMaxMbForPersistence(blank)).toEqual([true, ""]);
      expect(normalizeContextFileAudioVideoMaxMbForPersistence(blank)).toEqual([true, ""]);
    }
    settings.values.set(OTHER, "");
    expect(resolveContextFileSizeLimits().otherFileMaxBytes).toBeNull();
  });
});

describe("context-file size policy", () => {
  const limits = { audioVideoMaxBytes: 2000, otherFileMaxBytes: 100 };
  const none = { audioVideoMaxBytes: null, otherFileMaxBytes: null };

  it("applies the audio/video limit to exactly the accepted audio and video types", () => {
    expect(audioVideoContextFileMimeTypes).toEqual(expect.arrayContaining(["video/mp4", "video/quicktime", "audio/mpeg", "audio/wav"]));
    expect(audioVideoContextFileMimeTypes.every((t) => t.startsWith("audio/") || t.startsWith("video/"))).toBe(true);
    for (const type of audioVideoContextFileMimeTypes) expect(contextFileMaxBytesFor(type, limits)).toBe(2000);
    for (const type of ["image/png", "application/pdf", "text/plain", "application/octet-stream", ""]) {
      expect(contextFileMaxBytesFor(type, limits)).toBe(100);
    }
  });

  it("caps the multipart read at the larger limit", () => {
    expect(contextFileUploadCapBytes(limits)).toBe(2000);
    expect(contextFileUploadCapBytes({ audioVideoMaxBytes: 50, otherFileMaxBytes: 100 })).toBe(100);
  });

  it("a type with no limit has none; the multipart cap is Infinity (a number) when either type has none (autobyteus-673 S-2)", () => {
    expect(contextFileMaxBytesFor("video/mp4", none)).toBeNull();
    expect(contextFileMaxBytesFor("application/pdf", none)).toBeNull();
    expect(contextFileMaxBytesFor("application/pdf", { audioVideoMaxBytes: null, otherFileMaxBytes: 100 })).toBe(100);
    expect(contextFileUploadCapBytes(none)).toBe(Number.POSITIVE_INFINITY);
    expect(contextFileUploadCapBytes({ audioVideoMaxBytes: null, otherFileMaxBytes: 100 })).toBe(Number.POSITIVE_INFINITY);
    expect(contextFileUploadCapBytes({ audioVideoMaxBytes: 2000, otherFileMaxBytes: null })).toBe(Number.POSITIVE_INFINITY);
  });
});
