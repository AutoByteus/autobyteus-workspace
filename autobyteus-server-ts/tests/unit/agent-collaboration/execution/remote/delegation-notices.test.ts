import { describe, expect, it, vi } from "vitest";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { DELEGATION_NOTICE_SENDER_ID } from "../../../../../src/agent-execution/domain/system-task-notification-senders.js";
import { DelegationNotices } from "../../../../../src/agent-collaboration/execution/remote/delegation-notices.js";

const run = { rootSubjectKind: "agent", rootRunId: "run-pm" } as const;

describe("DelegationNotices", () => {
  it("posts a platform notice from system.delegation to the delegating agent", async () => {
    const postNotice = vi.fn(async () => ({ accepted: true as const }));
    const noticeTargetOf = vi.fn(async () => ({ postNotice }));
    const notices = new DelegationNotices({ restorability: { refusal: async () => null }, noticeTargetOf });

    expect(await notices.tell(run, "run-pm", "reviewer started on node \"docker\": run r1.")).toEqual({ delivered: true });
    expect(noticeTargetOf).toHaveBeenCalledWith(run, "run-pm");
    const notice = (postNotice.mock.calls[0] as unknown[])[0] as { content: string; senderType: SenderType; metadata: Record<string, unknown> };
    expect(notice.content).toBe("reviewer started on node \"docker\": run r1.");
    expect(notice.senderType).toBe(SenderType.SYSTEM);
    expect(notice.metadata.sender_id).toBe(DELEGATION_NOTICE_SENDER_ID);
    expect(DELEGATION_NOTICE_SENDER_ID).toBe("system.delegation");
  });

  it("does not tell a run that cannot be restored, and says why", async () => {
    const noticeTargetOf = vi.fn();
    const notices = new DelegationNotices({ restorability: { refusal: async () => ({ message: "the run's Task is closed" }) as never }, noticeTargetOf });
    expect(await notices.tell(run, "run-pm", "text")).toEqual({ delivered: false, reason: "the run's Task is closed" });
    expect(noticeTargetOf).not.toHaveBeenCalled();
  });

  it("a run with no target, a refused post or a failure is not told, with the reason", async () => {
    const gone = new DelegationNotices({ restorability: { refusal: async () => null }, noticeTargetOf: async () => null });
    expect(await gone.tell(run, "run-pm", "text")).toEqual({ delivered: false, reason: "the delegating run no longer exists" });

    const refused = new DelegationNotices({ restorability: { refusal: async () => null },
      noticeTargetOf: async () => ({ postNotice: async () => ({ accepted: false as const, reason: "busy" }) as never }) });
    expect(await refused.tell(run, "run-pm", "text")).toEqual({ delivered: false, reason: "busy" });

    const failing = new DelegationNotices({ restorability: { refusal: async () => { throw new Error("disk"); } }, noticeTargetOf: async () => null });
    expect(await failing.tell(run, "run-pm", "text")).toEqual({ delivered: false, reason: "disk" });
  });
});
