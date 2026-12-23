import type { ChildProcessWithoutNullStreams } from 'node:child_process';

export type TestDatabaseLocation = Readonly<{
  databasePath: string;
  databaseUrl: string;
  rootKeyPath: string;
}>;

export type MaterializedTestRuntime = Readonly<{
  runtimeRoot: string;
  runtimeEnvironmentPath: string;
  database: TestDatabaseLocation;
  serverUrl: string;
  templateBytes: Buffer;
}>;

export const workspaceRoot: string;
export const serverRoot: string;
export const trackedTestEnvironmentPath: string;
export const testRuntimeRoot: string;
export const persistentTestRuntimeRoot: string;
export const builtServerEntry: string;
export const testVaultSettingName: 'AUTOBYTEUS_TEST_VAULT';
export function parseTrackedTestEnvironmentSource(
  source: string,
): Readonly<Record<'APP_ENV' | 'AUTOBYTEUS_SERVER_HOST', string>>;
/** A test runtime's database: always `<runtimeRoot>/db/test.db`, its data folder's own (autobyteus-623). */
export function testRuntimeDatabase(runtimeRoot: string): TestDatabaseLocation;
export function readTrackedTestEnvironment(): Readonly<{
  bytes: Buffer;
  values: Readonly<Record<'APP_ENV' | 'AUTOBYTEUS_SERVER_HOST', string>>;
}>;
export function materializeTestRuntime(options?: {
  runtimeRoot?: string;
  serverUrlOverride?: string;
}): MaterializedTestRuntime;
export function createSanitizedTestEnvironment(
  extra?: Record<string, string | undefined>,
): NodeJS.ProcessEnv;
export function reserveLoopbackPort(): Promise<number>;
/** What every built server a test starts gets: an ordinary computer's node, and no Prisma version check. */
export function builtTestServerProcessEnvironment(nodeOptions?: string): Readonly<{ NODE_OPTIONS: string; CHECKPOINT_DISABLE: string }>;
/** The account's home from the OS account record (not `HOME`); `HOME`'s folder when the OS has no record. */
export function resolveAccountHome(): string;
/** Throws `TEST_SERVER_LIVE_DATA_REFUSED` when a path is inside `<account home>/.autobyteus`. */
export function assertOutsideAccountDataFolder(paths: ReadonlyArray<string | undefined>, options?: { accountHome?: string }): void;
export function startBuiltTestServer(options?: {
  runtimeRoot?: string;
  /** Tests of the refusal only: the account home to protect (default: the OS account record's). */
  accountHome?: string;
  port?: number;
  timeoutMs?: number;
  environment?: Record<string, string | undefined>;
  /** Live opt-in only: the `AUTOBYTEUS_TEST_VAULT` the server should use. */
  testVaultSetting?: string;
}): Promise<MaterializedTestRuntime & {
  host: string;
  port: number;
  child: ChildProcessWithoutNullStreams;
  /** The launch owner credential the server was started with; already attached to this process's requests to it. */
  ownerCredential: string;
  output(): string;
  stop(): Promise<void>;
}>;
export function executeGraphql<T>(
  serverUrl: string,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T>;
/** Removes a test runtime and its database with it. */
export function removeOwnedTestRuntime(runtimeRoot: string): Promise<void>;
