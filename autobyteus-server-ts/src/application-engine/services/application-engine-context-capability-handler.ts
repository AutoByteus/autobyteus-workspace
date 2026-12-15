import type { ApplicationOrchestrationHostService } from "../../application-orchestration/services/application-orchestration-host-service.js";
import type { ApplicationConfigurationSnapshot } from "@autobyteus/application-sdk-contracts";
import type { ApplicationAgentStreamingService } from "../../application-agent-streaming/services/application-agent-streaming-service.js";
import {
  ApplicationEngineClient,
  ApplicationEngineResponseAfterWrite,
} from "../runtime/application-engine-client.js";
import type { ApplicationWorkerContextCapabilityInput } from "../runtime/protocol.js";
import type { ApplicationComputerService } from "../../application-computers/application-computer-service.js";
import { createApplicationAgentStreamObserverActivationBarrier } from "./application-agent-stream-observer-activation-barrier.js";

/** What the engine reads of an application's configuration to answer its backend's `configuration` capability (the platform's configuration service supplies it). */
export type ApplicationBackendConfiguration = Readonly<{
  readForBackend(applicationId: string): Promise<ApplicationConfigurationSnapshot>;
  resolveSecretForBackend(applicationId: string, key: string): Promise<string>;
}>;

export class ApplicationEngineContextCapabilityHandler {
  constructor(private readonly dependencies: {
    orchestrationHostService: ApplicationOrchestrationHostService;
    agentStreamingService: ApplicationAgentStreamingService;
    applicationConfiguration: ApplicationBackendConfiguration;
    /** autobyteus-752: `context.computers`, bound to the calling application. */
    computers: Pick<ApplicationComputerService, "list" | "remove">;
  }) {}

  async handle(
    applicationId: string,
    input: ApplicationWorkerContextCapabilityInput,
    client: ApplicationEngineClient,
  ): Promise<unknown> {
    const orchestration = this.dependencies.orchestrationHostService;
    if (input.capability === "agentExecution") {
      switch (input.operation) {
        case "startAgent": return orchestration.startAgent(applicationId, input.input);
        case "startAgentTeam": return orchestration.startAgentTeam(applicationId, input.input);
        case "get": return orchestration.getRunBinding(applicationId, input.input.bindingId);
        case "findByLaunchRequestId":
          return orchestration.findRunBindingByLaunchRequestId(
            applicationId,
            input.input.launchRequestId,
          );
        case "list": return orchestration.listRunBindings(applicationId, input.input);
        case "sendInput": return orchestration.sendRunInput(applicationId, input.input);
        case "subscribeEventStream":
          return this.subscribeToEventStream(applicationId, input, client);
        case "unsubscribeEventStream":
          await this.dependencies.agentStreamingService.unsubscribe(
            applicationId,
            input.input.subscriptionId,
            input.input.reason,
          );
          return { unsubscribed: true };
        case "terminate":
          return orchestration.terminateRunBinding(
            applicationId,
            input.input.bindingId,
          );
        case "delete":
          await orchestration.deleteRunBinding(applicationId, input.input.bindingId);
          return null;
        case "reopen": return orchestration.reopenRunBinding(applicationId, input.input.bindingId);
        case "shutDownIfIdle": return orchestration.shutDownRunBindingIfIdle(applicationId, input.input.bindingId);
        case "switchModel": return orchestration.switchConversationModel(applicationId, input.input);
        case "continueTurn": return orchestration.continueConversationTurn(applicationId, input.input);
      }
    }
    if (input.capability === "agentResources") {
      switch (input.operation) {
        case "listAvailable":
          return orchestration.listAvailableExecutionResources(
            applicationId,
            input.input,
          );
        case "requireRunnable":
          return orchestration.requireRunnableExecutionResource(
            applicationId,
            input.input.slotKey,
          );
      }
    }
    if (input.capability === "configuration") {
      switch (input.operation) {
        case "read":
          return this.dependencies.applicationConfiguration.readForBackend(applicationId);
        case "resolveSecret":
          return {
            value: await this.dependencies.applicationConfiguration.resolveSecretForBackend(
              applicationId,
              input.input.key,
            ),
          };
      }
    }
    if (input.capability === "publishedArtifacts") {
      switch (input.operation) {
        case "list":
          return orchestration.listRunPublishedArtifacts(
            applicationId,
            input.input.runId,
          );
        case "readRevision":
          return orchestration.readPublishedArtifactRevision(
            applicationId,
            input.input,
          );
      }
    }
    if (input.capability === "computers") {
      switch (input.operation) {
        case "list": return this.dependencies.computers.list(applicationId);
        case "remove":
          await this.dependencies.computers.remove(applicationId, input.input.computerId);
          return null;
      }
    }
    throw new Error("Unsupported application context capability request.");
  }

  private async subscribeToEventStream(
    applicationId: string,
    input: Extract<
      ApplicationWorkerContextCapabilityInput,
      { capability: "agentExecution"; operation: "subscribeEventStream" }
    >,
    client: ApplicationEngineClient,
  ): Promise<ApplicationEngineResponseAfterWrite> {
    const barrier = createApplicationAgentStreamObserverActivationBarrier(
      client,
      input.input.subscriptionId,
      () => {
        void this.dependencies.agentStreamingService.unsubscribe(
          applicationId,
          input.input.subscriptionId,
          "UNSUBSCRIBED",
        );
      },
    );
    const result = await this.dependencies.agentStreamingService.subscribe({
      applicationId,
      subscriptionId: input.input.subscriptionId,
      address: input.input.address,
      emitter: barrier.emitter,
    });
    return new ApplicationEngineResponseAfterWrite(result, barrier.activate);
  }
}
