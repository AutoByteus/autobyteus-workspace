import type { ContextFileSizeLimits } from "../../src/context-files/domain/context-file-upload-policy.js";

export const MiB = 1024 * 1024;
/** The shipped defaults: no limit for either type (autobyteus-673). */
export const defaultContextFileSizeLimits: ContextFileSizeLimits = { audioVideoMaxBytes: null, otherFileMaxBytes: null };
/** Limits an owner set: 25 MiB for other files, 2048 MiB for audio/video (the defaults before autobyteus-673). */
export const setContextFileSizeLimits: ContextFileSizeLimits = { audioVideoMaxBytes: 2048 * MiB, otherFileMaxBytes: 25 * MiB };
