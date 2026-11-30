import { Arg, Field, Mutation, ObjectType, Query, Resolver } from "type-graphql";
import { getPersonProfileService } from "../../../person-profile/person-profile-service.js";

/** The person's own profile on this node (autobyteus-674). */
@ObjectType()
export class PersonProfile {
  /** The address of the person's picture (an uploaded `/rest/files/…` file), or null: the default icon. */
  @Field(() => String, { nullable: true })
  avatarUrl!: string | null;
}

@Resolver()
export class PersonProfileResolver {
  @Query(() => PersonProfile)
  personProfile(): PersonProfile {
    return { avatarUrl: getPersonProfileService().getProfile().avatarUrl };
  }

  /** Sets the person's picture; `null` or `''` clears it, and a definition-avatar address is never theirs (clears). */
  @Mutation(() => PersonProfile)
  setPersonAvatar(
    @Arg("avatarUrl", () => String, { nullable: true }) avatarUrl?: string | null,
  ): PersonProfile {
    return { avatarUrl: getPersonProfileService().setAvatar(avatarUrl).avatarUrl };
  }
}
