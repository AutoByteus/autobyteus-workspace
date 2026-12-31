// Stands for the one change in the server: when the channel to the process that started it breaks, it shuts down.
import { pathToFileURL } from "node:url";
if (process.send) process.once("disconnect", () => process.emit("SIGTERM"));
const app = await import(pathToFileURL(process.env.PROBE_APP_ENTRY).href);
delete process.env.PROBE_APP_ENTRY;
await app.startServer();
