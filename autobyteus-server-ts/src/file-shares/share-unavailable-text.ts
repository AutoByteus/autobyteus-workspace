import type { FileShareState } from "./file-share.js";

/** Why a share cannot be used now: its state, or the extension on this computer. */
export type ShareBlock = Exclude<FileShareState, "ok" | "connected"> | "extensionOff" | "updating" | "noAnswer";

/**
 * The sentence the chat shows when a run cannot start in a share (autobyteus-834 REQ-011). `computer` is the storage
 * computer, or null for this computer's own share.
 */
export const shareUnavailableText = (block: ShareBlock, share: Readonly<{ name: string; computer: string | null }>): string => {
  const name = `“${share.name}”`;
  const computer = share.computer ?? "this computer";
  switch (block) {
    case "connecting":
    case "starting":
      return `${name} on ${computer} isn’t connected yet. Try again in a moment.`;
    case "unreachable":
      return `${name} on ${computer} can’t be reached. Check that it is on and connected, then try again.`;
    case "off":
      return `Shared File System is off on ${computer}. Turn it on there to use ${name}, then try again.`;
    case "extensionOff":
      return `Shared File System is off on this computer. Turn it on to use ${name}, then try again.`;
    case "updating":
      return "Shared File System is being updated on this computer. Try again in a moment.";
    case "noAnswer":
      return `Shared File System doesn’t work on this computer, so ${name} can’t be used. See Settings → Extensions.`;
    case "diskAway":
      return `The disk of ${name} isn’t connected to ${computer}. Connect it, then try again.`;
    case "notAllowedThere":
      return `${computer} isn’t allowed to use the disk of ${name}. Open Shared File System there to allow it, then try again.`;
    case "notAllowed":
      return `This computer isn’t allowed to use the disk of ${name}. Open Shared File System to allow it, then try again.`;
    case "notAllowedHere":
      return `This computer isn’t allowed to use ${name}. Open Shared File System to allow it, then try again.`;
    case "ended":
      return `${name} is no longer shared by ${computer}.`;
    case "folderGone":
      return `The folder of ${name} isn’t there any more. Put it back, then try again.`;
  }
};
