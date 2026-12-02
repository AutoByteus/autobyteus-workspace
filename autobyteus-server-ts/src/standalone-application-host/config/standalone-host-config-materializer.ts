import fs from "node:fs/promises";
import path from "node:path";
import type { StandaloneApplicationHostConfig } from "./standalone-application-host-config.js";

export const materializeStandaloneHostConfig = async (
  config: StandaloneApplicationHostConfig,
): Promise<{ envPath: string; serverPublicUrl: string }> => {
  await fs.mkdir(config.appDataDir, { recursive: true });
  const envPath = path.join(config.appDataDir, ".env");
  try {
    const handle = await fs.open(envPath, "wx", 0o600);
    await handle.close();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
      throw error;
    }
  }

  const serverPublicUrl = config.publicBaseUrl
    ?? `http://${config.host.includes(":") ? `[${config.host}]` : config.host}:${config.port}`;
  // The database is the data folder's own; AppConfig derives it (autobyteus-623).
  process.env.AUTOBYTEUS_SERVER_HOST = serverPublicUrl;
  return { envPath, serverPublicUrl };
};
