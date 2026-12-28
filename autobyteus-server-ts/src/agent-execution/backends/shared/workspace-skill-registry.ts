/** What `WorkspaceSkillMaterializer` keeps about each link path it holds, and the outcome of making one. */

export type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void; reject: (reason: unknown) => void };

export const createDeferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

/** `workspace-owned`: a user-owned entry occupies the path (Rule 1); the collision policy decides. */
export type AcquisitionOutcome = { kind: "ready" } | { kind: "absent" } | { kind: "workspace-owned"; error: Error };

export type EntryIdentity = { name: string; managedSourceId: string | null; generation: string | null };

export type AcquiringRegistryEntry = EntryIdentity & { phase: "acquiring"; sourceRootPath: string; holders: Set<number>; claimWhenAvailable: boolean; readiness: Promise<AcquisitionOutcome> };

export type ReadyRegistryEntry = EntryIdentity & { phase: "ready"; sourceRootPath: string; holders: Set<number> };

export type TransferringRegistryEntry = EntryIdentity & { phase: "transferring"; sourceRootPath: string; holders: Set<number>; readiness: Promise<void> };

export type ReleasingRegistryEntry = { phase: "releasing"; sourceRootPath: string; holderId: number; cleanup: Promise<void> | null };

export type WorkspaceSkillRegistryEntry = AcquiringRegistryEntry | ReadyRegistryEntry | ReleasingRegistryEntry | TransferringRegistryEntry;
