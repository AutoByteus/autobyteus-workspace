/** The port through which a migration moves a server setting. The registry passes the live configuration. */
export type ServerSettingMover = Readonly<{
  /** The effective value, or `undefined`. */
  read(setting: string): string | undefined;
  /** Throws when the value could not be written to the settings file. */
  save(setting: string, value: string): void;
  /** Throws on failure, so the migration can retry. */
  remove(setting: string): void;
}>;
