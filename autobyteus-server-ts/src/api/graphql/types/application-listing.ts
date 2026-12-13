import { Arg, Ctx, Field, Mutation, ObjectType, Query, Resolver, registerEnumType } from "type-graphql";
import { GraphQLJSON } from "graphql-scalars";
import type {
  ApplicationListingItem as ApplicationListingItemModel,
  ApplicationListingView,
} from "../../../application-packages/listing/application-listing-service.js";
import { reportingRefusals } from "../application-package-refusals.js";
import type { GraphqlRequestContext } from "../graphql-request-context.js";
import { requireOwner } from "../owner-access.js";
import { getStudioApplicationListing } from "../studio-application-api-services.js";

enum ApplicationListingStatusEnum {
  VERIFIED = "VERIFIED",
  UNVERIFIED = "UNVERIFIED",
  UNREACHABLE = "UNREACHABLE",
}
registerEnumType(ApplicationListingStatusEnum, { name: "ApplicationListingStatus" });

/** One listed application of the Applications page (design-spec C-4). */
@ObjectType()
export class ApplicationListingItem {
  @Field(() => String) listingId!: string;
  @Field(() => String) name!: string;
  @Field(() => String, { nullable: true }) description!: string | null;
  @Field(() => String, { nullable: true }) publisher!: string | null;
  /** The listing's version: null when the verified listing does not hold the application. */
  @Field(() => String, { nullable: true }) version!: string | null;
  @Field(() => String, { nullable: true }) icon!: string | null;
  /** `{ "<language>": { name?, description? } }`. */
  @Field(() => GraphQLJSON, { nullable: true }) translations!: Record<string, { name?: string; description?: string }> | null;
  @Field(() => String, { nullable: true }) minimumAutoByteus!: string | null;
  @Field(() => Boolean) madeForOlderAutoByteus!: boolean;
  @Field(() => Boolean) needsNewerAutoByteus!: boolean;
  @Field(() => String, { nullable: true }) installedPackageId!: string | null;
  @Field(() => String, { nullable: true }) installedVersion!: string | null;
  @Field(() => Boolean) updateAvailable!: boolean;
  @Field(() => Boolean) busy!: boolean;
}

@ObjectType()
export class ApplicationListing {
  @Field(() => ApplicationListingStatusEnum) status!: ApplicationListingStatusEnum;
  @Field(() => [ApplicationListingItem]) items!: ApplicationListingItem[];
}

const toItem = (item: ApplicationListingItemModel): ApplicationListingItem => ({
  ...item,
  translations: item.translations ? JSON.parse(JSON.stringify(item.translations)) : null,
});

const toListing = (view: ApplicationListingView): ApplicationListing => ({
  status: view.status.toUpperCase() as ApplicationListingStatusEnum,
  items: view.items.map(toItem),
});

/**
 * The application listing on the Applications page: the signed list with what is installed from it, and Install,
 * Update and Reinstall of a listed application. Every operation is an owner action (REQ-010): it installs code on the node. Removing
 * a listed application is `removeApplicationPackage`.
 */
@Resolver()
export class ApplicationListingResolver {
  @Query(() => ApplicationListing)
  async applicationListing(
    @Arg("refresh", () => Boolean) refresh: boolean,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ApplicationListing> {
    requireOwner(context);
    return reportingRefusals(async () => toListing(await getStudioApplicationListing().view(refresh)));
  }

  @Mutation(() => ApplicationListing)
  async installListedApplication(
    @Arg("listingId", () => String) listingId: string,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ApplicationListing> {
    requireOwner(context);
    return reportingRefusals(async () => toListing(await getStudioApplicationListing().install(listingId)));
  }

  @Mutation(() => ApplicationListing)
  async updateListedApplication(
    @Arg("listingId", () => String) listingId: string,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ApplicationListing> {
    requireOwner(context);
    return reportingRefusals(async () => toListing(await getStudioApplicationListing().update(listingId)));
  }

  @Mutation(() => ApplicationListing)
  async reinstallListedApplication(
    @Arg("listingId", () => String) listingId: string,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ApplicationListing> {
    requireOwner(context);
    return reportingRefusals(async () => toListing(await getStudioApplicationListing().reinstall(listingId)));
  }
}
