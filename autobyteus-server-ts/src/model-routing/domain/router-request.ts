import { z } from "zod";

export const FAILURE_CODES = ["NOT_ACTIVE", "START_FAILED", "BUSY", "TIME_LIMIT", "NO_ANSWER", "TURN_FAILED",
  "NOT_TAKEN", "STOPPED", "REQUEST_ERROR"] as const;
export const CANCEL_CODES = ["TURNED_OFF", "ROUTER_CHANGED", "NO_LONGER_NEEDED"] as const;
export type RouterRequestEndCode = typeof FAILURE_CODES[number] | typeof CANCEL_CODES[number];
export type RouterFailure = Readonly<{ code: typeof FAILURE_CODES[number]; detail: string | null }>;

export const outcomeOf = (code: RouterRequestEndCode) =>
  CANCEL_CODES.some(cancel => cancel === code) ? "cancelled" : "failed";

const launch = z.object({ runtimeKind: z.string(), llmModelIdentifier: z.string() });
const subject = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("usage_limit"), from: launch }),
  z.object({ kind: z.literal("start"), taskKey: z.string().nullable(), taskTitle: z.string(), target: z.string() }),
]);
export type RouterSubject = z.infer<typeof subject>;

/** Contract B. Store only what the router received and answered, never the caller's subsequent action. */
export const routerRequestSchema = z.object({
  requestId: z.string().min(1), openedAt: z.iso.datetime(), endedAt: z.iso.datetime(),
  kind: z.enum(["usage_limit", "start"]), routerRunId: z.string().nullable(), routerLaunch: launch,
  agents: z.array(z.object({ agent: z.string(), agentDefinitionId: z.string() })).nonempty(),
  subject, outcome: z.enum(["answered", "failed", "cancelled"]),
  outcomeReason: z.object({ code: z.enum([...FAILURE_CODES, ...CANCEL_CODES]), detail: z.string().max(300).nullable() }).nullable(),
  choices: z.array(launch.extend({ agent: z.string(), llmConfig: z.record(z.string(), z.unknown()), reason: z.string() })),
}).refine(row => row.kind === row.subject.kind && (row.outcomeReason
  ? outcomeOf(row.outcomeReason.code) === row.outcome && row.choices.length === 0
  : row.outcome === "answered" && row.choices.length > 0));
export type RouterRequestRecord = z.infer<typeof routerRequestSchema>;
export type RouterRequestFilter = {
  limit: number; before?: string | null;
  kind?: RouterRequestRecord["kind"] | null; outcome?: RouterRequestRecord["outcome"] | null;
};
export type RouterRequestPage = { requests: RouterRequestRecord[]; nextBefore: string | null };
