import type { NewestVersionReading } from "../agent-runtimes/agent-runtime-types.js";
import { runRuntimeCommand, SHORT_COMMAND_TIMEOUT_MS } from "../agent-runtimes/runtime-command-runner.js";
import { extractRuntimeVersion } from "../agent-runtimes/runtime-version.js";
import { antigravityManifestUrl } from "../agent-runtimes/strategies/antigravity-agent-runtime-strategy.js";
import type { AgentRuntimeInstallEntry } from "./agent-runtime-install-catalog.js";

export type VersionSource = Readonly<{
  fetchText: (url: string) => Promise<string>;
  agyManifestUrl?: string | null;
}>;

/** A missing program gets the first channel. Never guess a channel when the active program fails. */
export const readNewest = async (
  { source, command }: AgentRuntimeInstallEntry, sources: VersionSource, launcher: string | null, includeOffer = false,
): Promise<NewestVersionReading> => {
  const { fetchText } = sources;
  if (source.kind === "homeScript") {
    let channel = source.firstChannel;
    if (launcher !== null) {
      const result = await runRuntimeCommand(launcher, ["--version"], SHORT_COMMAND_TIMEOUT_MS);
      const text = result.stdout + "\n" + result.stderr;
      if (result.exitCode !== 0 || !extractRuntimeVersion(text)) throw new Error("Could not read the installed " + command + " version.");
      channel = source.channelOf(text);
    }
    const feed = source.channels[channel];
    if (!feed) throw new Error("No installer for channel " + channel + ".");
    const version = extractRuntimeVersion(await fetchText(feed.latest));
    if (!version) throw new Error("The " + command + " version source names no version.");
    const offer = includeOffer ? await source.readNewerChannel(channel, version, fetchText) : null;
    return { version, channel, newerChannel: offer && { ...offer, switchArgv: null } };
  }
  const url = source.kind === "npm"
    ? `https://registry.npmjs.org/${source.packageName}/latest`
    : sources.agyManifestUrl !== undefined ? sources.agyManifestUrl : antigravityManifestUrl(process.platform, process.arch);
  if (!url) throw new Error(`No ${command} version source for this platform.`);
  const document = JSON.parse(await fetchText(url)) as { version?: unknown };
  const version = typeof document.version === "string" ? extractRuntimeVersion(document.version) : null;
  if (!version) throw new Error(`The ${command} version source names no version.`);
  return { version, channel: null, newerChannel: null };
};
