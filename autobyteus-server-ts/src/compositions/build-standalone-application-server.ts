import fastify, { LogController, type FastifyInstance } from "fastify";
import { installClientConnectionClose } from "../shutdown/client-connection-close.js";
import websocket from "@fastify/websocket";
import type { LoggingConfig } from "../config/logging-config.js";
import { getFastifyLoggerOptions } from "../logging/runtime-logger-bootstrap.js";
import { registerHttpAccessLogPolicy } from "../logging/http-access-log-policy.js";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../config/fastify-runtime-config.js";
import type { ApplicationPlatformRuntime } from "../application-platform/runtime/application-platform-runtime.js";
import type { StandaloneApplicationSelection } from "../standalone-application-host/domain/standalone-application-selection.js";
import { registerStandaloneApplicationRest } from "../standalone-application-host/api/register-standalone-application-rest.js";
import { registerStandaloneApplicationWebSockets } from "../standalone-application-host/api/register-standalone-application-websockets.js";
import { registerStandaloneApplicationStaticRoutes } from "../standalone-application-host/api/standalone-application-static-routes.js";

export const buildStandaloneApplicationServer = async (input: {
  selection: StandaloneApplicationSelection;
  applicationRuntime: ApplicationPlatformRuntime;
  loggingConfig: LoggingConfig;
}): Promise<FastifyInstance> => {
  const app = fastify({
    logger: getFastifyLoggerOptions(input.loggingConfig),
    logController: new LogController({ disableRequestLogging: true }),
    routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH },
  });
  app.addHook("onClose", async () => input.applicationRuntime.lifecycle.stop());
  try {
    registerHttpAccessLogPolicy(app, {
      mode: input.loggingConfig.httpAccessLogMode,
      includeNoisyRoutes: input.loggingConfig.includeNoisyHttpAccessRoutes,
    });
    await app.register(websocket);
    await registerStandaloneApplicationRest(app, {
      selection: input.selection,
      lifecycle: input.applicationRuntime.lifecycle,
      gateway: input.applicationRuntime.rest.backend,
      computers: input.applicationRuntime.rest.computers,
      requiredExtensions: input.applicationRuntime.rest.requiredExtensions,
      agentConversations: input.applicationRuntime.rest.agentConversations,
    });
    await registerStandaloneApplicationWebSockets(app, {
      selection: input.selection,
      lifecycle: input.applicationRuntime.lifecycle,
      gateway: input.applicationRuntime.realtime.backend,
      notificationHub: input.applicationRuntime.realtime.notifications,
      agentCommunicationService:
        input.applicationRuntime.realtime.agentCommunication,
    });
    await registerStandaloneApplicationStaticRoutes(app, input.selection);
    // Last preClose hook: after the WebSocket plugin's client close.
    installClientConnectionClose(app);
    return app;
  } catch (error) {
    await app.close();
    throw error;
  }
};
