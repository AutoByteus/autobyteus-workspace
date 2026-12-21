import { compareRuntimeVersions, extractRuntimeVersion } from "../agent-runtimes/runtime-version.js";

export const GROK_RELEASE_CHANNELS = {
  stable: {
    latest: "https://x.ai/cli/stable",
    installer: "https://x.ai/cli/install.sh",
    program: ".grok/bin/grok",
  },
  unified: {
    latest: "https://x.ai/cli/unified/latest",
    installer: "https://x.ai/cli/unified/install.sh",
    program: ".grok/bin/agent-host",
  },
} as const;

// 1.x may print [alpha] based on the user's version cache. Only [unified] distinguishes the two installers.
export const grokChannelOf = (text: string): string => text.trimEnd().endsWith("[unified]") ? "unified" : "stable";

/** An optional offer, never an update and never a prerequisite for the installed channel's check. */
export const readNewerGrokChannel = async (
  channel: string | null, ownLatest: string, fetchText: (url: string) => Promise<string>,
) => {
  if (channel !== "stable" && channel !== "alpha") return null;
  try {
    const version = extractRuntimeVersion(await fetchText(GROK_RELEASE_CHANNELS.unified.latest));
    return version && compareRuntimeVersions(version, ownLatest) > 0 ? { channel: "unified", version } : null;
  } catch {
    return null;
  }
};
