/**
 * An idle shutdown prepared by a run's owner (autobyteus-789): the run was quiet and no longer takes input. `finish` ends
 * it (true when the end was accepted); `cancel`, before `finish`, admits input again. `not_active`: the run is not live;
 * `not_quiet`: it works, input waits, or a command or background task is pending, so nothing changed.
 */
export type RunIdleShutdownPreparation =
  | Readonly<{ kind: "not_active" }>
  | Readonly<{ kind: "not_quiet" }>
  | Readonly<{ kind: "prepared"; finish(): Promise<boolean>; cancel(): void }>;
