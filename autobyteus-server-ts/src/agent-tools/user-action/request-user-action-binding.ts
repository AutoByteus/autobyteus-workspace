import type { ComputerManager } from "../../computers/computer-manager.js";
import type { UserActionRequests } from "../../user-action-requests/user-action-requests.js";

type Services = Readonly<{
  requests: Pick<UserActionRequests, "ask">;
  computers: Pick<ComputerManager, "listUsable">;
}>;
let configured: Services | null = null;

export const configureRequestUserAction = (services: Services) => {
  if (configured) throw new Error("User action requests are already configured.");
  configured = services;
  return () => { if (configured === services) configured = null; };
};

export const requireRequestUserAction = (): Services => {
  if (!configured) throw new Error("request_user_action is not available on this server.");
  return configured;
};
