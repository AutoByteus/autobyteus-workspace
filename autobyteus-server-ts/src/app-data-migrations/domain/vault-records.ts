/** Only vault records may be read or written. Other entries can be checked for presence, not read. */
export type VaultRecords = Readonly<{
  has(entryId: string): Promise<boolean>;
  read(recordId: string): Promise<string>;
  /** All records in one transaction. */
  write(records: ReadonlyArray<Readonly<{ id: string; text: string }>>): Promise<void>;
}>;
