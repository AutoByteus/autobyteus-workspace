/**
 * autobyteus-83: the run resources' turn-failure recorder for a test that builds an `AgentRunResourceManager` and does not
 * look at failed turns: it attaches to nothing and has nothing open or unwritten. A test of failed turns uses the real
 * `TurnFailureRecorder` over a real `TurnFailureStore` in a temporary memory directory.
 */
export const NO_TURN_FAILURES = Object.freeze({
  attachToRun: () => Object.freeze({ detach: () => undefined, openTurnId: null }),
  whenPersisted: async (): Promise<void> => undefined,
});
