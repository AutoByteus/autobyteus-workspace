import path from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { resolveApplicationDevelopmentProjectState } from '../development/application-development-project-state.js';
import { resolveAutoByteusInstallation, type InstallationLookupOptions } from '../engine/autobyteus-installation.js';
import {
  CANNOT_CONFIGURE_MESSAGE,
  openConfigureEngine,
  type ConfigureEngine,
} from '../engine/autobyteus-engine-controller.js';
import type { StandaloneConfigurationChange } from '../engine/engine-protocol.js';
import { resolveStandaloneApplicationTarget } from '../standalone/standalone-application-target.js';
import { HiddenLineEditor } from './hidden-line-editor.js';
import { formatChangedField, formatConfigList, readDeclaredFieldKind, typeConfigValue } from './config-format.js';
import { parseCommandOptions, readStringFlag } from './command-options.js';

export const CONFIG_USAGE = 'autobyteus-app config <list | set <key> <value> | set-secret <key> | clear <key>>'
  + ' [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--dev] [--autobyteus <path>]';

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
 * whether or not its host runs (autobyteus-39 REQ-008). It runs through the AutoByteus engine like `validate`, `start`
 * and `dev` (SR-007): the engine's `configureStandaloneApplication` validates, stores and uses the vault; this command
 * types values, reads secrets and prints lines. stdout carries only its own lines: the engine's output and its
 * announcement go to stderr.
 */
export const runConfigCommand = async (
  args: string[],
  io: ConfigCommandIo = processIo(),
  lookup: InstallationLookupOptions = {},
): Promise<void> => {
  const dev = args.includes('--dev');
  const options = parseCommandOptions(args.filter((arg) => arg !== '--dev'));
  const subcommand = subcommandOf(options.positionals);
  const projectRoot = path.resolve(readStringFlag(options, 'project-root') ?? process.cwd());
  const target = resolveStandaloneApplicationTarget({
    projectRoot,
    state: await resolveApplicationDevelopmentProjectState(projectRoot),
    mode: dev ? 'dev' : 'start',
    packageRoot: readStringFlag(options, 'package-root'),
    dataDir: readStringFlag(options, 'data-dir'),
  });
  const installation = await resolveAutoByteusInstallation({ ...lookup, explicitPath: readStringFlag(options, 'autobyteus') });
  let engine: ConfigureEngine | null = null;
  try {
    engine = await openConfigureEngine(installation, target);
    // Refused before any secret is asked for: an engine that cannot configure never sees one.
    if (!engine.canConfigure) throw new ConfigCommandRefusal(CANNOT_CONFIGURE_MESSAGE);
    const key = subcommand.key;
    const changes: StandaloneConfigurationChange[] = subcommand.action === 'list'
      ? []
      : subcommand.action === 'set'
        ? [{ key: key!, action: 'SET_VALUE', value: typeConfigValue(await readDeclaredFieldKind(target, key!), subcommand.value!) }]
        : subcommand.action === 'set-secret'
          ? [{ key: key!, action: 'SET_SECRET', secret: await readSecret(io, key!) }]
          : [{ key: key!, action: 'CLEAR' }];
    const result = await engine.run(changes);
    const lines = subcommand.action === 'list' ? formatConfigList(result) : [formatChangedField(result, key!)];
    for (const line of lines) io.stdout.write(`${line}\n`);
  } finally {
    await engine?.stop();
  }
};
