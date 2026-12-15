import { toolResultRecord } from './toolResultRecord';

export type DelegatedLaunch = Readonly<{
  name: string;
  runtime: string;
  model: string;
  chosenBy: string;
  chooser: string | null;
  reason: string | null;
}>;

export type DelegatedLaunches = Readonly<{
  team: boolean;
  entries: readonly DelegatedLaunch[];
  notes: readonly string[];
}>;

const text = (value: unknown): value is string => typeof value === 'string' && !!value.trim();

/** A start is a historical fact. Never infer one from arguments, later Settings or a run ID. */
export const delegatedLaunchesOfResult = (result: unknown): DelegatedLaunches | null => {
  const record = toolResultRecord(result);
  if (record?.delegated !== true || !Array.isArray(record.launches) || !record.launches.length) return null;
  const entries: DelegatedLaunch[] = [];
  for (const row of record.launches) {
    if (!text(row?.name) || !text(row.runtime) || !text(row.model) || !text(row.chosen_by)) return null;
    if (row.chosen_by === 'delegator' && !text(row.chooser)) return null;
    entries.push({
      name: row.name, runtime: row.runtime, model: row.model, chosenBy: row.chosen_by,
      chooser: text(row.chooser) ? row.chooser : null, reason: text(row.reason) ? row.reason : null,
    });
  }
  return {
    entries, team: record.target_kind === 'team',
    notes: Array.isArray(record.launch_notes) ? record.launch_notes.filter(text) : [],
  };
};

/**
 * A remote start held for the person's launch choice (autobyteus-771 UC-007): `delegated: false` with `pending_start_id`
 * and `node`. The delegation card sits under that call.
 */
export const pendingRemoteStartOfResult = (result: unknown): Readonly<{ pendingStartId: string; node: string }> | null => {
  const record = toolResultRecord(result);
  return record?.delegated === false && text(record.pending_start_id) && text(record.node)
    ? { pendingStartId: record.pending_start_id, node: record.node } : null;
};
