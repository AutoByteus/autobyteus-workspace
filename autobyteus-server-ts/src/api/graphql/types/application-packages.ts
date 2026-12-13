import {
  Arg,
  Ctx,
  Field,
  InputType,
  Int,
  Mutation,
  ObjectType,
  Query,
  Resolver,
  registerEnumType,
} from "type-graphql";
import { reportingRefusals } from "../application-package-refusals.js";
import type { GraphqlRequestContext } from "../graphql-request-context.js";
import { requireOwner } from "../owner-access.js";
import {
  getStudioApplicationPackageCommands,
  getStudioApplicationPackageQueries,
} from "../studio-application-api-services.js";
import type {
  ApplicationPackageDebugDetails as ApplicationPackageDebugDetailsModel,
  ApplicationPackageImportInput as ApplicationPackageImportInputModel,
  ApplicationPackageListItem as ApplicationPackageListItemModel,
} from "../../../application-packages/types.js";

export enum ApplicationPackageSourceKindEnum {
  BUILT_IN = "BUILT_IN",
  LOCAL_PATH = "LOCAL_PATH",
  LISTING = "LISTING",
  FILE = "FILE",
}

enum ApplicationPackageImportSourceKindEnum {
  LOCAL_PATH = "LOCAL_PATH",
}

registerEnumType(ApplicationPackageSourceKindEnum, {
  name: "ApplicationPackageSourceKind",
});
registerEnumType(ApplicationPackageImportSourceKindEnum, {
  name: "ApplicationPackageImportSourceKind",
});

@ObjectType()
export class ApplicationPackage {
  @Field(() => String)
  packageId!: string;

  @Field(() => String)
  displayName!: string;

  @Field(() => ApplicationPackageSourceKindEnum)
  sourceKind!: ApplicationPackageSourceKindEnum;

  @Field(() => String, { nullable: true })
  sourceSummary!: string | null;

  /** The package file installed last: only for a package installed from a file. */
  @Field(() => String, { nullable: true })
  fileName!: string | null;

  @Field(() => Int)
  applicationCount!: number;

  @Field(() => Boolean)
  isPlatformOwned!: boolean;

  @Field(() => Boolean)
  isRemovable!: boolean;
}

@ObjectType()
export class ApplicationPackageDetails {
  @Field(() => String)
  packageId!: string;

  @Field(() => String)
  displayName!: string;

  @Field(() => ApplicationPackageSourceKindEnum)
  sourceKind!: ApplicationPackageSourceKindEnum;

  @Field(() => String, { nullable: true })
  sourceSummary!: string | null;

  @Field(() => String)
  rootPath!: string;

  @Field(() => String)
  source!: string;

  @Field(() => String, { nullable: true })
  managedInstallPath!: string | null;

  @Field(() => String, { nullable: true })
  bundledSourceRootPath!: string | null;

  @Field(() => Int)
  applicationCount!: number;

  @Field(() => Boolean)
  isPlatformOwned!: boolean;

  @Field(() => Boolean)
  isRemovable!: boolean;
}

@InputType()
export class ImportApplicationPackageInput {
  @Field(() => ApplicationPackageImportSourceKindEnum)
  sourceKind!: ApplicationPackageImportSourceKindEnum;

  @Field(() => String)
  source!: string;
}

const mapApplicationPackage = (pkg: ApplicationPackageListItemModel): ApplicationPackage => ({
  packageId: pkg.packageId,
  displayName: pkg.displayName,
  sourceKind: pkg.sourceKind as ApplicationPackageSourceKindEnum,
  sourceSummary: pkg.sourceSummary ?? null,
  fileName: pkg.fileName,
  applicationCount: pkg.applicationCount,
  isPlatformOwned: pkg.isPlatformOwned,
  isRemovable: pkg.isRemovable,
});

const mapApplicationPackageDetails = (
  pkg: ApplicationPackageDebugDetailsModel,
): ApplicationPackageDetails => ({
  packageId: pkg.packageId,
  displayName: pkg.displayName,
  sourceKind: pkg.sourceKind as ApplicationPackageSourceKindEnum,
  sourceSummary: pkg.sourceSummary ?? null,
  rootPath: pkg.rootPath,
  source: pkg.source,
  managedInstallPath: pkg.managedInstallPath,
  bundledSourceRootPath: pkg.bundledSourceRootPath,
  applicationCount: pkg.applicationCount,
  isPlatformOwned: pkg.isPlatformOwned,
  isRemovable: pkg.isRemovable,
});

const mapImportInput = (
  input: ImportApplicationPackageInput,
): ApplicationPackageImportInputModel => ({
  sourceKind: input.sourceKind,
  source: input.source,
});

/** Installing, reloading and removing applications runs code on the node: every operation here is an owner action (REQ-010). */
@Resolver()
export class ApplicationPackageResolver {
  @Query(() => [ApplicationPackage])
  async applicationPackages(@Ctx() context: GraphqlRequestContext): Promise<ApplicationPackage[]> {
    requireOwner(context);
    const service = getStudioApplicationPackageQueries();
    const packages = await service.listApplicationPackages();
    return packages.map(mapApplicationPackage);
  }

  @Query(() => ApplicationPackageDetails, { nullable: true })
  async applicationPackageDetails(
    @Arg("packageId", () => String) packageId: string,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ApplicationPackageDetails | null> {
    requireOwner(context);
    const service = getStudioApplicationPackageQueries();
    const packageDetails = await service.getApplicationPackageDetails(packageId);
    return packageDetails ? mapApplicationPackageDetails(packageDetails) : null;
  }

  @Mutation(() => [ApplicationPackage])
  async importApplicationPackage(
    @Arg("input", () => ImportApplicationPackageInput)
    input: ImportApplicationPackageInput,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ApplicationPackage[]> {
    requireOwner(context);
    const service = getStudioApplicationPackageCommands();
    const packages = await reportingRefusals(() => service.importApplicationPackage(mapImportInput(input)));
    return packages.map(mapApplicationPackage);
  }

  @Mutation(() => [ApplicationPackage])
  async reloadApplicationPackage(
    @Arg("packageId", () => String) packageId: string,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ApplicationPackage[]> {
    requireOwner(context);
    const service = getStudioApplicationPackageCommands();
    const packages = await reportingRefusals(() => service.reloadApplicationPackage(packageId));
    return packages.map(mapApplicationPackage);
  }

  @Mutation(() => [ApplicationPackage])
  async removeApplicationPackage(
    @Arg("packageId", () => String) packageId: string,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ApplicationPackage[]> {
    requireOwner(context);
    const service = getStudioApplicationPackageCommands();
    const packages = await reportingRefusals(() => service.removeApplicationPackage(packageId));
    return packages.map(mapApplicationPackage);
  }
}
