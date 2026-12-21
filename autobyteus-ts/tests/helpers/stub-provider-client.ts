/** Stands in for a client class's `providerClient`: every call gets `client`, without a key lookup. */
export const stubProviderClient = <T>(client: T): { get(): Promise<T>; noteRefusedKey(): Promise<void> } => ({
  get: async () => client,
  noteRefusedKey: async () => undefined,
});
