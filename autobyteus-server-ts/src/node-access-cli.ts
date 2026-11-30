/**
 * The node-access CLI (design M-2; autobyteus-661 pairing-contract §6), built to `dist/node-access-cli.js`. Run it on
 * the node's own computer, as the user whose data folder the node uses:
 *
 *   node dist/node-access-cli.js access-code --data-dir <dir> [--address <host:port>]
 *
 * It prints an **access code**: paste it in AutoByteus under Manage Nodes → Add node → Access code within 30 minutes; it works once.
 * The command itself: `src/node-access/node-access-cli-command.ts`.
 */
import { runNodeAccessCli } from "./node-access/node-access-cli-command.js";

process.exitCode = await runNodeAccessCli(process.argv.slice(2));
