/** The node ID in a released node identity file: the released writer's shape (`srv_` + 32 or more URL-safe characters). */
export const isReleasedNodeId = (value: unknown): value is string =>
  typeof value === "string" && /^srv_[A-Za-z0-9_-]{32,}$/.test(value);
