/** The facts of a saved key that were settings of the node, by the entry that holds the key. */
export type SavedKeyFacts = Readonly<Record<string, Readonly<{ baseUrl?: string; servingConfig?: string }>>>;

/**
 * The port through which the migration labels the keys a vault holds. The registry passes the live vault's keyrings, so
 * they stay the only writer of the index; the migration knows only this shape.
 */
export type KeyringIndexWriter = Readonly<{
  hasIndex(): Promise<boolean>;
  /** Labels every saved key "Default" and puts it in use, then reads the index back. */
  writeFirstIndex(facts: SavedKeyFacts): Promise<void>;
}>;
