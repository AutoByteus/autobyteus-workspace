import { Ctx, Field, ObjectType, Query, Resolver } from "type-graphql";
import type { GraphqlRequestContext } from "../graphql-request-context.js";

/** One file share of this node's computer, as the workspace menu shows it (autobyteus-834). */
@ObjectType("FileShare")
export class FileShareGql {
  /** The name of the computer that stores the folder; null for this computer's own share. */
  @Field(() => String, { nullable: true }) computer!: string | null;
  @Field(() => String) name!: string;
  /** Where the folder is used: the same on every computer. */
  @Field(() => String) path!: string;
  /** The share's state word, as the extension says it (contract 5). */
  @Field(() => String) state!: string;
}

/** Read by every credential that reads workspaces, phones included. The list comes from the node's `FileShares`. */
@Resolver()
export class FileSharesResolver {
  @Query(() => [FileShareGql])
  fileShares(@Ctx() context: GraphqlRequestContext): Promise<FileShareGql[]> {
    return context.fileShares.list();
  }
}
