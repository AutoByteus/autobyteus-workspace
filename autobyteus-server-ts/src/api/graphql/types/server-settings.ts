import { Arg, Field, Int, Mutation, ObjectType, Query, Resolver } from "type-graphql";
import { getServerSettingsService } from "../../../services/server-settings-service.js";
import { getSearchProvisioningService } from "../../../agent-tools/search/search-provisioning-service.js";

@ObjectType()
export class ServerSetting {
  @Field(() => String)
  key!: string;

  @Field(() => String)
  value!: string;

  @Field(() => String)
  description!: string;

  @Field(() => Boolean)
  isEditable!: boolean;

  @Field(() => Boolean)
  isDeletable!: boolean;
}

@Resolver()
export class ServerSettingsResolver {
  private get serverSettingsService() {
    return getServerSettingsService();
  }

  @Query(() => [ServerSetting])
  getServerSettings(): ServerSetting[] {
    const settings = this.serverSettingsService.getAvailableSettings();
    return settings.map((setting) => ({
      key: setting.key,
      value: setting.value,
      description: setting.description,
      isEditable: setting.isEditable,
      isDeletable: setting.isDeletable,
    }));
  }

  @Query(() => Int)
  getEffectiveStreamingContentFlushIntervalMs(): number {
    return this.serverSettingsService.getEffectiveStreamingContentFlushIntervalMs();
  }

  @Query(() => String, { nullable: true })
  activeSearchProvider(): string | null {
    return getSearchProvisioningService().activeService();
  }

  @Mutation(() => String)
  updateServerSetting(
    @Arg("key", () => String) key: string,
    @Arg("value", () => String) value: string,
  ): string {
    const [, message] = this.serverSettingsService.updateSetting(key, value);
    return message;
  }

  @Mutation(() => String)
  deleteServerSetting(@Arg("key", () => String) key: string): string {
    const [, message] = this.serverSettingsService.deleteSetting(key);
    return message;
  }

  @Mutation(() => String)
  useSearchProvider(@Arg("provider", () => String) provider: string): Promise<string> {
    return getSearchProvisioningService().use(provider);
  }
}
