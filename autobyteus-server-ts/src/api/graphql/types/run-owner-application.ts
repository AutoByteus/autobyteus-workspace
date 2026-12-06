import { Field, ObjectType } from "type-graphql";

/** The installed application that started a run or owns a folder (records G and H, autobyteus-732). */
@ObjectType()
export class RunOwnerApplication {
  @Field(() => String)
  applicationId!: string;

  @Field(() => String)
  name!: string;
}
