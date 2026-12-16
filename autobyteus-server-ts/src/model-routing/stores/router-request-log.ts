import { SealedJsonlLog } from "../../utils/sealed-jsonl-log.js";
import { routerRequestSchema, type RouterRequestFilter, type RouterRequestPage, type RouterRequestRecord } from "../domain/router-request.js";

const DAY = 86_400_000;
const RETENTION_DAYS = 90;
const cursor = ({ endedAt, requestId }: RouterRequestRecord) =>
  Buffer.from(JSON.stringify([endedAt, requestId])).toString("base64url");

const parse = (line: string) => {
  try {
    return routerRequestSchema.safeParse(JSON.parse(line)).data;
  } catch {
    return undefined;
  }
};

/** Append order is completion order, including requests sharing a millisecond across a rotation. */
export class RouterRequestLog {
  private readonly log: SealedJsonlLog;
  private readonly now: () => Date;

  constructor(options: { dir: string; rotationLimitBytes?: number; now?: () => Date }) {
    this.now = options.now ?? (() => new Date());
    this.log = new SealedJsonlLog({ ...options, baseName: "router-requests",
      retention: { days: RETENTION_DAYS, timeOf: value => {
        const row = routerRequestSchema.safeParse(value).data;
        return row ? Date.parse(row.endedAt) : null;
      } },
    });
  }

  removeExpired(): Promise<readonly string[]> {
    return this.log.removeSealedOlderThan();
  }

  append(record: RouterRequestRecord): Promise<void> {
    return this.log.append([record]);
  }

  private async *newestFirst() {
    const cutoff = this.now().getTime() - RETENTION_DAYS * DAY;
    for (const name of [...await this.log.fileNames()].reverse()) {
      const lines = await this.log.completeLines(name);
      for (let i = lines.length - 1; i >= 0; i--) {
        const row = parse(lines[i]!);
        if (!row) {
          console.warn(`Model Routing: ignoring invalid request at ${name}:${i + 1}.`);
          continue;
        }
        if (Date.parse(row.endedAt) >= cutoff) yield row;
      }
    }
  }

  async latestCounting(): Promise<RouterRequestRecord | null> {
    for await (const row of this.newestFirst()) {
      if (row.outcome !== "cancelled" && row.outcomeReason?.code !== "NOT_ACTIVE") return row;
    }
    return null;
  }

  async page({ limit, before, kind, outcome }: RouterRequestFilter): Promise<RouterRequestPage> {
    const requests: RouterRequestRecord[] = [];
    let pastCursor = !before;
    for await (const row of this.newestFirst()) {
      if (!pastCursor) {
        pastCursor = cursor(row) === before;
        continue;
      }
      if ((kind && row.kind !== kind) || (outcome && row.outcome !== outcome)) continue;
      if (requests.length === limit) return { requests, nextBefore: cursor(requests[limit - 1]!) };
      requests.push(row);
    }
    return { requests, nextBefore: null };
  }
}
