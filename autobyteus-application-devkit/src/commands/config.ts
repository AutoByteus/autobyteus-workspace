import path from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import type { StandaloneApplicationConfiguration } from 'autobyteus-server-ts';
import type {
  ApplicationConfigurationChange,
  ApplicationConfigurationFieldDeclaration,
  ApplicationConfigurationFieldView,
  ApplicationConfigurationValue,
  ApplicationConfigurationView,
} from '@autobyteus/application-sdk-contracts';
import { resolveStandaloneApplicationTarget } from '../standalone/standalone-application-target.js';
import { HiddenLineEditor } from './hidden-line-editor.js';
import { parseCommandOptions, readStringFlag } from './command-options.js';

export const CONFIG_USAGE = 'autobyteus-app config <list | set <key> <value> | set-secret <key> | clear <key>>'
  + ' [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--dev]';

/** How the command reads a secret and writes its lines; the process's own streams unless a test gives others. */
export type ConfigCommandIo = Readonly<{
  stdin: NodeJS.ReadStream;
  stdout: Pick<NodeJS.WriteStream, 'write'>;
  stderr: Pick<NodeJS.WriteStream, 'write'>;
}>;

const processIo = (): ConfigCommandIo => ({ stdin: process.stdin, stdout: process.stdout, stderr: process.stderr });

/** A refusal shown as its own lines (one per field issue), with exit code 1. Never holds a value. */
export class ConfigCommandRefusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigCommandRefusal';
  }
}

const NUMBER_TEXT = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * The typed value of `set <key> <value>` for the field's declared kind. Text that is not of the kind's form stays text,
 * so the shared validator refuses it with the field's own message, as Studio does.
 */
export const typeConfigValue = (
  field: ApplicationConfigurationFieldDeclaration | undefined,
  raw: string,
): ApplicationConfigurationValue => {
  switch (field?.kind) {
    case 'number':
      return NUMBER_TEXT.test(raw.trim()) && Number.isFinite(Number(raw)) ? Number(raw) : raw;
    case 'boolean':
      return raw === 'true' ? true : raw === 'false' ? false : raw;
    case 'multiChoice':
      return raw.split(',').map((item) => item.trim()).filter((item) => item.length > 0);
    default:
      return raw;
  }
};

const formatValue = (value: ApplicationConfigurationValue): string =>
  Array.isArray(value) ? value.join(', ') : String(value);

const stateText = (entry: ApplicationConfigurationFieldView): string => {
  const { state } = entry;
  if (state.kind === 'SECRET') {
    return state.secretState === 'SET' ? 'Set' : state.secretState === 'NOT_SET' ? 'Not set' : 'Vault unavailable';
  }
  if (state.source === 'NONE' || state.value === null) return '(none)';
  return state.source === 'DEFAULT' ? `= ${formatValue(state.value)} (default)` : `= ${formatValue(state.value)}`;
};

/** One field's line: `<key>  <kind>[, required]  <state>[  <issue>]`, padded to the view's widest key and kind. */
const fieldLine = (view: ApplicationConfigurationView, entry: ApplicationConfigurationFieldView): string => {
  const kindOf = (field: ApplicationConfigurationFieldDeclaration) => `${field.kind}${field.required ? ', required' : ''}`;
  const keyWidth = Math.max(...view.fields.map(({ field }) => field.key.length)) + 2;
  const kindWidth = Math.max(...view.fields.map(({ field }) => kindOf(field).length)) + 2;
  const issues = view.readiness.issues.filter((issue) => issue.fieldKey === entry.field.key).map((issue) => issue.message);
  const line = `${entry.field.key.padEnd(keyWidth)}${kindOf(entry.field).padEnd(kindWidth)}${stateText(entry)}`;
  return issues.length > 0 ? `${line}  ${issues.join(' ')}` : line;
};

export const formatConfigList = (view: ApplicationConfigurationView): string[] => [
  ...view.fields.map((entry) => fieldLine(view, entry)),
  view.readiness.status === 'READY' ? 'Ready' : `Not ready: ${view.readiness.issues.length} issue(s)`,
];

const changedFieldLine = (view: ApplicationConfigurationView, key: string): string => {
  const entry = view.fields.find(({ field }) => field.key === key);
  return entry ? fieldLine(view, entry) : key;
};

/**
 * A hidden prompt on a terminal: nothing typed is echoed, and `HiddenLineEditor` keeps every control key out of the
 * value. Enter ends the input; Ctrl-C (or Ctrl-D on an empty line) cancels.
 */
const readHiddenLine = (io: ConfigCommandIo, prompt: string): Promise<string> => new Promise((resolve, reject) => {
  const { stdin } = io;
  io.stderr.write(prompt);
  const editor = new HiddenLineEditor();
  const decoder = new StringDecoder('utf8');
  const finish = () => {
    stdin.off('data', onData);
    stdin.setRawMode(false);
    stdin.pause();
    io.stderr.write('\n');
    if (editor.state === 'cancelled') reject(new ConfigCommandRefusal('Cancelled; nothing changed.'));
    else resolve(editor.value);
  };
  const onData = (chunk: Buffer | string) => {
    const text = typeof chunk === 'string' ? chunk : decoder.write(chunk);
    if (editor.feed(text) !== 'editing') finish();
  };
  stdin.setRawMode(true);
  stdin.resume();
  stdin.on('data', onData);
});

const readPipedInput = async (stdin: NodeJS.ReadStream): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of stdin) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
};

/** The secret: a hidden prompt on a terminal, else the whole piped input less one trailing newline. Never argv. */
const readSecret = async (io: ConfigCommandIo, key: string): Promise<string> => {
  const secret = io.stdin.isTTY ? await readHiddenLine(io, `Secret for ${key}: `) : await readPipedInput(io.stdin);
  if (!secret) throw new ConfigCommandRefusal(`${key}: a secret value is required; nothing changed.`);
  return secret;
};

type ServerModule = typeof import('autobyteus-server-ts');

const refusalOf = (server: ServerModule, error: unknown): Error => {
  if (error instanceof server.ApplicationConfigurationChangeError) {
    return new ConfigCommandRefusal(error.issues.map((issue) => `${issue.fieldKey}: ${issue.message}`).join('\n'));
  }
  return error instanceof Error ? error : new Error(String(error));
};

/**
 * While the command runs, the server modules' informational console lines (`console.log`/`console.info`: lines printed
 * when the server module loads, the app config's data dir lines) go to stderr: stdout carries only the command's own
 * lines. The server module is therefore loaded inside it; the Prisma CLI's lines go to stderr by the opener's choice.
 */
const withServerConsoleOnStderr = async <T>(io: ConfigCommandIo, work: () => Promise<T>): Promise<T> => {
  const { log, info } = console;
  const toStderr = (...args: unknown[]) => { io.stderr.write(`${args.map(String).join(' ')}\n`); };
  console.log = toStderr;
  console.info = toStderr;
  try {
    return await work();
  } finally {
    console.log = log;
    console.info = info;
  }
};

const subcommandOf = (positionals: string[]): { action: 'list' | 'set' | 'set-secret' | 'clear'; key?: string; value?: string } => {
  const [action, key, value, ...extra] = positionals;
  const usage = () => new ConfigCommandRefusal(`Usage: ${CONFIG_USAGE}`);
  if (action === 'list' && key === undefined) return { action };
  if (action === 'set' && key && value !== undefined && extra.length === 0) return { action, key, value };
  if ((action === 'set-secret' || action === 'clear') && key && value === undefined) return { action, key };
  throw usage();
};

/**
 * `autobyteus-app config`: lists and changes one standalone application's configuration in its standalone data dir,
 * whether or not its host runs (autobyteus-39 REQ-008). Validation, storage and the vault are the server's, through
 * `openStandaloneApplicationConfiguration`; this command types values, reads secrets and prints lines.
 */
export const runConfigCommand = async (args: string[], io: ConfigCommandIo = processIo()): Promise<void> => {
  const dev = args.includes('--dev');
  const options = parseCommandOptions(args.filter((arg) => arg !== '--dev'));
  const subcommand = subcommandOf(options.positionals);
  await withServerConsoleOnStderr(io, async () => {
    // Both load the server module (the project state through the package assembler), so both are loaded here.
    const { resolveApplicationDevelopmentProjectState } = await import('../development/application-development-project-state.js');
    const server: ServerModule = await import('autobyteus-server-ts');
    const projectRoot = path.resolve(readStringFlag(options, 'project-root') ?? process.cwd());
    const target = resolveStandaloneApplicationTarget({
      projectRoot,
      state: await resolveApplicationDevelopmentProjectState(projectRoot),
      mode: dev ? 'dev' : 'start',
      packageRoot: readStringFlag(options, 'package-root'),
      dataDir: readStringFlag(options, 'data-dir'),
    });
    // A secret is read before the data dir opens, so a slow typist never holds it open.
    const secret = subcommand.action === 'set-secret' ? await readSecret(io, subcommand.key!) : null;
    let configuration: StandaloneApplicationConfiguration | null = null;
    try {
      configuration = await server.openStandaloneApplicationConfiguration(target);
      const view = await configuration.getView();
      if (subcommand.action === 'list') {
        for (const line of formatConfigList(view)) io.stdout.write(`${line}\n`);
        return;
      }
      const key = subcommand.key!;
      const field = view.fields.find((entry) => entry.field.key === key)?.field;
      const change: ApplicationConfigurationChange = subcommand.action === 'set'
        ? { key, action: 'SET_VALUE', value: typeConfigValue(field, subcommand.value!) }
        : subcommand.action === 'set-secret'
          ? { key, action: 'SET_SECRET', secret: secret! }
          : { key, action: 'CLEAR' };
      const saved = await configuration.saveChanges([change]);
      io.stdout.write(`${changedFieldLine(saved, key)}\n`);
    } catch (error) {
      throw refusalOf(server, error);
    } finally {
      await configuration?.close();
    }
  });
};
