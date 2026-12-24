import { formatAccessCode, readAccessCode } from "./domain/access-code.js";
import { requestAccessCodeParts } from "./services/local-control-socket.js";

const NODE_ACCESS_CLI_USAGE = "Usage: node dist/node-access-cli.js access-code --data-dir <dir> [--address <host:port>]";

type CliOutput = Readonly<{ log(line: string): void; error(line: string): void }>;

const optionOf = (args: readonly string[], name: string): string | null => {
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]!;
    if (arg === name) return args[index + 1] ?? null;
    if (arg.startsWith(`${name}=`)) return arg.slice(name.length + 1) || null;
  }
  return null;
};

/**
 * The node-access CLI's command (design M-2; autobyteus-661 pairing-contract §6): asks the running node, through its
 * local control socket, for an access code's parts and prints the code. The address is `--address`, or the node's own
 * (its private-network address, or an address it listens on that another computer reaches). Exit codes: 0 printed,
 * 1 failed, 2 usage. `setup-code` is gone (a clean cut): it prints where it went.
 */
export const runNodeAccessCli = async (args: readonly string[], out: CliOutput = console): Promise<number> => {
  const dataDir = optionOf(args, "--data-dir");
  if (args[0] === "setup-code") {
    out.error(`setup-code is now access-code. ${NODE_ACCESS_CLI_USAGE}`);
    return 2;
  }
  if (args[0] !== "access-code" || !dataDir) {
    out.error(NODE_ACCESS_CLI_USAGE);
    return 2;
  }
  const addressOption = optionOf(args, "--address");
  try {
    const parts = await requestAccessCodeParts(dataDir);
    const address = addressOption ?? parts.address;
    if (!address) {
      out.error("This node has no address another computer can reach. Pass --address <host:port> (where the other computer reaches it).");
      return 1;
    }
    // The node's other addresses go with whichever is the default; the one `--address` names is not repeated.
    const code = formatAccessCode({ nodeId: parts.nodeId, address, otherAddresses: parts.otherAddresses, setupCode: parts.setupCode, expiresAt: parts.expiresAt });
    if (!readAccessCode(code)) {
      out.error(`--address must be <host>:<port>, not "${address}". ${NODE_ACCESS_CLI_USAGE}`);
      return 2;
    }
    out.log(`Access code: ${code}`);
    out.log(`Valid once, until ${parts.expiresAt}. Paste it in AutoByteus: Manage Nodes → Add node → Access code.`);
    return 0;
  } catch (error) {
    out.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
};
