import { GraphQLJSON } from "graphql-scalars";
import type { ApplicationTranslations } from "@autobyteus/application-sdk-contracts";
import { Arg, Ctx, Field, ObjectType, Query, Resolver, registerEnumType } from "type-graphql";
import type { GraphqlRequestContext } from "../graphql-request-context.js";
import { isOwner } from "../owner-access.js";
import { getStudioApplicationBundleService } from "../studio-application-api-services.js";
import { ApplicationPackageSourceKindEnum } from "./application-packages.js";

const projectFolderField = {
  nullable: true,
  description: "The source folder the app was built in, not a Project ID. Null when no source folder is known.",
} as const;

@ObjectType()
export class Application {
  @Field(() => String)
  id!: string;

  @Field(() => String)
  localApplicationId!: string;

  @Field(() => String, projectFolderField)
  projectFolder!: string | null;

  @Field(() => String)
  packageId!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  /** The name and description in other languages, by language tag (autobyteus-1001); null when it has none. */
  @Field(() => GraphQLJSON, { nullable: true })
  translations!: ApplicationTranslations | null;

  @Field(() => String, { nullable: true })
  iconAssetPath?: string | null;
}

export enum ApplicationRefusalGraph {
  MADE_FOR_OLDER_AUTOBYTEUS = "MADE_FOR_OLDER_AUTOBYTEUS",
  NEEDS_NEWER_AUTOBYTEUS = "NEEDS_NEWER_AUTOBYTEUS",
  INVALID = "INVALID",
}

registerEnumType(ApplicationRefusalGraph, {
  name: "ApplicationRefusal",
});

/** An installed application the node refused (autobyteus-816): read by the desktop page and the phone. */
@ObjectType()
export class UnavailableApplication {
  @Field(() => String)
  localApplicationId!: string;

  @Field(() => String, projectFolderField)
  projectFolder!: string | null;

  @Field(() => String)
  applicationId!: string;

  @Field(() => String)
  packageId!: string;

  @Field(() => String)
  name!: string;

  /** The manifest's, when valid. */
  @Field(() => GraphQLJSON, { nullable: true })
  translations!: ApplicationTranslations | null;

  @Field(() => String, { nullable: true })
  installedVersion!: string | null;

  @Field(() => ApplicationPackageSourceKindEnum)
  sourceKind!: ApplicationPackageSourceKindEnum;

  @Field(() => Boolean)
  removable!: boolean;

  @Field(() => String, { nullable: true })
  listingId!: string | null;

  @Field(() => String, { nullable: true })
  fileName!: string | null;

  @Field(() => ApplicationRefusalGraph)
  refusal!: ApplicationRefusalGraph;

  /** The node's message: for the owner only, since it may name node paths. */
  @Field(() => String, { nullable: true })
  detail!: string | null;
}

@Resolver()
export class ApplicationResolver {
  private get service() {
    return getStudioApplicationBundleService();
  }

  @Query(() => [Application])
  async listApplications(): Promise<Application[]> {
    return (await this.service.listApplications()).map((application) => ({
      id: application.id,
      localApplicationId: application.localApplicationId,
      projectFolder: application.projectFolder,
      packageId: application.packageId,
      name: application.name,
      description: application.description,
      translations: application.translations,
      iconAssetPath: application.iconAssetPath,
    }));
  }

  @Query(() => [UnavailableApplication])
  async listUnavailableApplications(@Ctx() context: GraphqlRequestContext): Promise<UnavailableApplication[]> {
    const owner = isOwner(context);
    return (await this.service.listUnavailableApplications()).map((application) => ({
      ...application,
      sourceKind: application.sourceKind as ApplicationPackageSourceKindEnum,
      refusal: application.refusal as ApplicationRefusalGraph,
      detail: owner ? application.detail : null,
    }));
  }

  @Query(() => Application, { nullable: true })
  async application(@Arg("id", () => String) id: string): Promise<Application | null> {
    const application = await this.service.getApplicationById(id);
    if (!application) {
      return null;
    }

    return {
      id: application.id,
      localApplicationId: application.localApplicationId,
      projectFolder: application.projectFolder,
      packageId: application.packageId,
      name: application.name,
      description: application.description,
      translations: application.translations,
      iconAssetPath: application.iconAssetPath,
    };
  }
}
