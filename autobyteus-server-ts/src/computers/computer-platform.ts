import type { ComputerDocker } from "./computer-docker.js";

/** Whether this node can run computers now, or the refusal that says why not (REQ-005). */
export type ComputerPlatformCheck =
  | Readonly<{ supported: true }>
  | Readonly<{ supported: false; code: "COMPUTER_DOCKER_UNAVAILABLE" | "COMPUTER_PLATFORM_NOT_SUPPORTED"; message: string }>;

/**
 * The hosts computers are implemented on (DEC-105): macOS with Docker Desktop, where `host.docker.internal` reaches
 * this node's loopback listener and this node sees the computer as `127.0.0.1` (P-1). Linux and Windows hosts are
 * refused here.
 */
export const checkComputerPlatform = async (
  docker: Pick<ComputerDocker, "info">,
  platform: NodeJS.Platform = process.platform,
): Promise<ComputerPlatformCheck> => {
  if (platform !== "darwin") {
    return { supported: false, code: "COMPUTER_PLATFORM_NOT_SUPPORTED",
      message: "Computers are not supported on this host yet: only macOS with Docker Desktop is." };
  }
  const info = await docker.info();
  if (!info.available) {
    return { supported: false, code: "COMPUTER_DOCKER_UNAVAILABLE",
      message: "Docker is not available on this computer: start Docker Desktop and try again." };
  }
  if (!/docker desktop/i.test(info.operatingSystem ?? "")) {
    return { supported: false, code: "COMPUTER_PLATFORM_NOT_SUPPORTED",
      message: `Computers need Docker Desktop on macOS; this Docker is '${info.operatingSystem ?? "unknown"}'.` };
  }
  return { supported: true };
};
