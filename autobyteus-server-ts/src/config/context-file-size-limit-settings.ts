import { appConfigProvider } from "./app-config-provider.js";
import type { ContextFileSizeLimits } from "../context-files/domain/context-file-upload-policy.js";

export const CONTEXT_FILE_OTHER_MAX_MB_SETTING_KEY = "AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB";
export const CONTEXT_FILE_AUDIO_VIDEO_MAX_MB_SETTING_KEY = "AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB";

const MiB = 1024 * 1024;
/** A size-limit setting. It has no default (autobyteus-673 DEC-001): unset means no limit. */
interface LimitSetting { key: string; label: string; minMb: number; maxMb: number }
const OTHER: LimitSetting = { key: CONTEXT_FILE_OTHER_MAX_MB_SETTING_KEY, label: "Other-file size limit", minMb: 1, maxMb: 1024 };
const AUDIO_VIDEO: LimitSetting = { key: CONTEXT_FILE_AUDIO_VIDEO_MAX_MB_SETTING_KEY, label: "Audio/video size limit", minMb: 1, maxMb: 10240 };

const parseMb = (setting: LimitSetting, rawValue: string | undefined): number | null => {
  const normalized = rawValue?.trim() ?? "";
  if (!/^\d+$/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isSafeInteger(value) && value >= setting.minMb && value <= setting.maxMb ? value : null;
};

/** The invalid stored values already logged, by key and value: each is logged once per process. */
const loggedInvalidValues = new Set<string>();

/** The limit in bytes, or null (no limit) when the setting is unset or its stored value is invalid. */
const resolveBytes = (setting: LimitSetting): number | null => {
  const rawValue = appConfigProvider.config.get(setting.key);
  if (rawValue === undefined || rawValue === null || !String(rawValue).trim()) return null;
  const parsed = parseMb(setting, String(rawValue));
  if (parsed !== null) return parsed * MiB;
  const logKey = `${setting.key}=${String(rawValue)}`;
  if (!loggedInvalidValues.has(logKey)) {
    loggedInvalidValues.add(logKey);
    console.warn(`${setting.key} has the invalid value ${JSON.stringify(String(rawValue))}: no ${setting.label.toLowerCase()} applies (a whole number of MiB from ${setting.minMb} through ${setting.maxMb} sets one).`);
  }
  return null;
};

/** A value to save: blank saves as "no limit" (autobyteus-673 DEC-004); anything else must be a valid whole MiB. */
const normalizeForPersistence = (setting: LimitSetting) => (rawValue: string): [true, string] | [false, string] => {
  if (!rawValue.trim()) return [true, ""];
  const parsed = parseMb(setting, rawValue);
  return parsed === null
    ? [false, `${setting.label} must be a whole number of MiB from ${setting.minMb} through ${setting.maxMb}.`]
    : [true, String(parsed)];
};

/**
 * Read at the start of each operation, so a changed setting applies to the next upload. A limit is null (no limit)
 * unless an owner set a valid one; an invalid stored value is ignored and logged once.
 */
export const resolveContextFileSizeLimits = (): ContextFileSizeLimits => ({
  audioVideoMaxBytes: resolveBytes(AUDIO_VIDEO),
  otherFileMaxBytes: resolveBytes(OTHER),
});

export const normalizeContextFileOtherMaxMbForPersistence = normalizeForPersistence(OTHER);
export const normalizeContextFileAudioVideoMaxMbForPersistence = normalizeForPersistence(AUDIO_VIDEO);
