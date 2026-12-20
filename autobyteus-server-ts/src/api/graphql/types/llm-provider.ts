import {
  Arg,
  Field,
  InputType,
  Mutation,
  ObjectType,
  Query,
  Resolver,
} from 'type-graphql';
import { GraphQLError } from 'graphql';
import { OpenAICompatibleEndpointProbeError } from 'autobyteus-ts';
import { runtimeKindFromString } from '../../../runtime-management/runtime-kind-enum.js';
import {
  getLlmProviderService,
  type LlmProviderService,
  type GeminiConfigurationCommandResult,
} from '../../../llm-management/llm-providers/services/llm-provider-service.js';
import type { ProviderCredentialSetting } from '../../../llm-management/llm-providers/domain/models.js';
import type {
  GeminiConfigurationOption,
  GeminiConfigurationState,
  GeminiSetupStatus,
} from '../../../llm-management/services/gemini-configuration-service.js';
import {
  getModelCatalogService,
  type ModelCatalogService,
} from '../../../llm-management/services/model-catalog-service.js';
import {
  GeminiSetupModeGraphql,
  GeminiSetupStateObject,
} from './gemini-configuration.js';
import {
  CatalogProviderObject,
  ProviderModelCatalogSnapshotObject,
  ModelDetail,
  mapLlm,
  mapProviderDescriptor,
  mapProviderModelCatalogSnapshot,
} from './llm-provider-model-catalog.js';

@ObjectType()
class RuntimeCurrentModelDescriptorObject {
  @Field(() => String) identifier!: string;
  @Field(() => ModelDetail, { nullable: true }) model!: ModelDetail | null;
}

@ObjectType()
class ProviderCredentialSettingObject {
  @Field(() => CatalogProviderObject) provider!: CatalogProviderObject;
  @Field(() => Boolean) apiKeyConfigured!: boolean;
}

@ObjectType()
class CustomProviderProbeModelObject {
  @Field(() => String) id!: string;
  @Field(() => String) name!: string;
}

@ObjectType()
class CustomProviderProbeResultObject {
  @Field(() => [CustomProviderProbeModelObject]) discoveredModels!: CustomProviderProbeModelObject[];
}

@InputType()
class CustomProviderInputObject {
  @Field(() => String) name!: string;
  @Field(() => String) baseUrl!: string;
  @Field(() => String) apiKey!: string;
}

@ObjectType('GeminiConfigurationCommandResult')
class GeminiConfigurationCommandResultObject {
  @Field(() => GeminiSetupStateObject) setup!: GeminiSetupStateObject;
  @Field(() => ProviderCredentialSettingObject) credentialSetting!: ProviderCredentialSettingObject;
}

@ObjectType('DeleteCustomProviderResult')
class DeleteCustomProviderResultObject {
  @Field(() => String) providerId!: string;
  @Field(() => Boolean) deleted!: boolean;
}

const configuredBoolean = (state: GeminiConfigurationState): boolean | null =>
  state === 'UNAVAILABLE' ? null : state === 'CONFIGURED';
const mapGeminiSetup = (setup: GeminiSetupStatus): GeminiSetupStateObject => ({
  activeMode: setup.activeMode,
  aiStudioConfigured: configuredBoolean(setup.aiStudioStatus),
  vertexExpressConfigured: configuredBoolean(setup.vertexExpressStatus),
  vertexProject: setup.vertexProjectStatus === 'CONFIGURED' && setup.project && setup.location
    ? { project: setup.project, location: setup.location }
    : null,
});
const mapCredentialSetting = (
  setting: ProviderCredentialSetting,
): ProviderCredentialSettingObject => ({
  provider: mapProviderDescriptor(setting.provider),
  apiKeyConfigured: setting.apiKeyConfigured,
});
const mapGeminiCommandResult = (
  result: GeminiConfigurationCommandResult,
): GeminiConfigurationCommandResultObject => ({
  setup: mapGeminiSetup(result.setup),
  credentialSetting: mapCredentialSetting(result.credentialSetting),
});
/** The page has its own text for each reason. */
const refusedCustomProviderKey = (error: unknown): unknown => error instanceof OpenAICompatibleEndpointProbeError
  ? new GraphQLError(error.message, { extensions: { code: `CUSTOM_PROVIDER_${error.reason}` } })
  : error;

@Resolver()
export class LlmProviderResolver {
  private get modelCatalogService(): ModelCatalogService { return getModelCatalogService(); }
  private get llmProviderService(): LlmProviderService { return getLlmProviderService(); }

  @Query(() => [RuntimeCurrentModelDescriptorObject])
  async runtimeCurrentModelDescriptors(
    @Arg('runtimeKind', () => String) runtimeKind: string,
    @Arg('identifiers', () => [String]) identifiers: string[],
  ): Promise<RuntimeCurrentModelDescriptorObject[]> {
    const runtime = runtimeKindFromString(runtimeKind);
    if (!runtime) throw new GraphQLError(`Unsupported runtime: ${runtimeKind}`);
    const catalog = await this.modelCatalogService.runtimeModelSelectionCatalog(runtime);
    return [...new Set(identifiers)].map((identifier) => ({
      identifier,
      model: catalog.findExactCurrent(identifier) ? mapLlm(catalog.findExactCurrent(identifier)!) : null,
    }));
  }

  @Query(() => [ProviderCredentialSettingObject])
  async providerCredentialSettings(
    @Arg('runtimeKind', () => String, { nullable: true }) runtimeKind?: string | null,
  ): Promise<ProviderCredentialSettingObject[]> {
    return (await this.llmProviderService.listProviderCredentialSettings(runtimeKind))
      .map(mapCredentialSetting);
  }

  @Query(() => [ProviderModelCatalogSnapshotObject])
  async providerModelCatalogSnapshots(
    @Arg('runtimeKind', () => String, { nullable: true }) runtimeKind?: string | null,
  ): Promise<ProviderModelCatalogSnapshotObject[]> {
    return (await this.modelCatalogService.listProviderModelCatalogSnapshots(runtimeKind))
      .map(mapProviderModelCatalogSnapshot);
  }

  @Query(() => GeminiSetupStateObject)
  async getGeminiSetupConfig(): Promise<GeminiSetupStateObject> {
    return mapGeminiSetup(await this.llmProviderService.getGeminiConfigurationStatus());
  }

  @Mutation(() => ProviderModelCatalogSnapshotObject)
  async ensureProviderModelCatalog(
    @Arg('providerId', () => String) providerId: string,
    @Arg('runtimeKind', () => String, { nullable: true }) runtimeKind?: string | null,
  ): Promise<ProviderModelCatalogSnapshotObject> {
    return mapProviderModelCatalogSnapshot(
      await this.modelCatalogService.ensureProviderModelCatalog(providerId, runtimeKind),
    );
  }

  @Mutation(() => ProviderModelCatalogSnapshotObject)
  async reloadProviderModelCatalog(
    @Arg('providerId', () => String) providerId: string,
    @Arg('runtimeKind', () => String, { nullable: true }) runtimeKind?: string | null,
  ): Promise<ProviderModelCatalogSnapshotObject> {
    return mapProviderModelCatalogSnapshot(
      await this.modelCatalogService.reloadProviderModelCatalog(providerId, runtimeKind),
    );
  }

  @Mutation(() => CustomProviderProbeResultObject)
  async probeCustomProvider(
    @Arg('input', () => CustomProviderInputObject) input: CustomProviderInputObject,
  ): Promise<CustomProviderProbeResultObject> {
    return this.llmProviderService.probeCustomProvider(input);
  }

  @Mutation(() => ProviderCredentialSettingObject)
  async createCustomProvider(
    @Arg('input', () => CustomProviderInputObject) input: CustomProviderInputObject,
  ): Promise<ProviderCredentialSettingObject> {
    return mapCredentialSetting(await this.llmProviderService.createCustomProvider(input));
  }

  /** Asks the provider with the new key first; a refused key changes nothing. */
  @Mutation(() => ProviderCredentialSettingObject)
  async replaceCustomProviderKey(
    @Arg('providerId', () => String) providerId: string,
    @Arg('apiKey', () => String) apiKey: string,
  ): Promise<ProviderCredentialSettingObject> {
    try {
      return mapCredentialSetting(await this.llmProviderService.replaceCustomProviderKey(providerId, apiKey));
    } catch (error) {
      throw refusedCustomProviderKey(error);
    }
  }

  @Mutation(() => DeleteCustomProviderResultObject)
  async deleteCustomProvider(
    @Arg('providerId', () => String) providerId: string,
  ): Promise<DeleteCustomProviderResultObject> {
    return this.llmProviderService.deleteCustomProvider(providerId);
  }

  @Mutation(() => GeminiConfigurationCommandResultObject)
  async saveGeminiVertexProject(
    @Arg('project', () => String) project: string,
    @Arg('location', () => String) location: string,
    @Arg('activateAfterSave', () => Boolean) activateAfterSave: boolean,
  ): Promise<GeminiConfigurationCommandResultObject> {
    return mapGeminiCommandResult(await this.llmProviderService.saveGeminiVertexProject(
      { project, location }, activateAfterSave,
    ));
  }

  @Mutation(() => GeminiConfigurationCommandResultObject)
  async useGeminiMode(
    @Arg('mode', () => GeminiSetupModeGraphql) mode: GeminiSetupModeGraphql,
  ): Promise<GeminiConfigurationCommandResultObject> {
    return mapGeminiCommandResult(await this.llmProviderService.activateGeminiOption(
      mode as GeminiConfigurationOption,
    ));
  }
}
