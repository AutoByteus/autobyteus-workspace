import { ProviderUsageUnreadableError } from "../llm-management/provider-usage/provider-usage-reader.js";
import { createReadDeadline, DeadlineExceededError, isDeadlineExceeded, type ReadDeadline } from "../runtime-management/read-deadline.js";
import { UsageLimitsUnreadableError, type RuntimeUsageLimit } from "../runtime-management/agent-runtimes/usage-limits/usage-limits-reading.js";
import type { UnknownText, UsageLimitView } from "./available-agent-runtimes-report.js";

/** The steps of a read of what can run: each within its cap, a failed one put into words, limits as they are shown. */

/** A step that ignores its deadline still ends here, and is recorded as timed out. */
const BACKSTOP_MS = 500;

export type StepOutcome<T> = Readonly<{ ok: true; value: T }> | Readonly<{ ok: false; error: unknown }>;

/** Runs one step within its cap: the step gets the deadline (so its processes stop); a backstop ends it regardless. */
export const runStep = async <T>(capMs: number, work: (deadline: ReadDeadline) => Promise<T>): Promise<StepOutcome<T>> => {
  const deadline = createReadDeadline(capMs);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const backstop = new Promise<StepOutcome<T>>((resolve) => {
    timer = setTimeout(() => resolve({ ok: false, error: new DeadlineExceededError() }), capMs + BACKSTOP_MS);
  });
  try {
    return await Promise.race([
      work(deadline).then(
        (value): StepOutcome<T> => ({ ok: true, value }),
        (error: unknown): StepOutcome<T> => ({ ok: false, error }),
      ),
      backstop,
    ]);
  } finally {
    clearTimeout(timer);
  }
};

/** A provider reader's abort signal ended the request (`AbortSignal.timeout`). */
const isAbortTimeout = (error: unknown): boolean => (error as { name?: unknown } | null)?.name === "TimeoutError";

/**
 * The one wording of a failed step (REQ-007, SR-007): "<subject> timed out" when the step's deadline (or a reader's
 * time-out signal) ended it; "<subject> could not be read: <reason>" for an answer a reader classified as unusable;
 * otherwise "<subject> could not be read". The error's own text (vendor output, a key, a path) is never kept.
 */
export const failureText = (subject: string, error: unknown): UnknownText => {
  if (isDeadlineExceeded(error) || isAbortTimeout(error)) return `unknown: ${subject} timed out`;
  if (error instanceof UsageLimitsUnreadableError || error instanceof ProviderUsageUnreadableError) {
    return unreadableText(subject, error.reason);
  }
  return `unknown: ${subject} could not be read`;
};

/** "<subject> could not be read: <reason>", for a classified reason (a reader's, or a discovered source's state). */
export const unreadableText = (subject: string, reason: string): UnknownText => `unknown: ${subject} could not be read: ${reason}`;

export const toLimitViews = (limits: readonly RuntimeUsageLimit[]): UsageLimitView[] =>
  limits.map(({ name, remainingPercent, resetsAt }) => ({ name, remainingPercent, resetsAt }));
