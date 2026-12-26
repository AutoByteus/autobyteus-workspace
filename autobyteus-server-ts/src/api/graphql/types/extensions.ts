import { Arg, Ctx, Field, Float, Mutation, ObjectType, Query, Resolver } from "type-graphql";
import { GraphQLError } from "graphql";
import { GraphQLJSON } from "graphql-scalars";
import { ExtensionError, errorMessage } from "../../../extensions/domain/extension-error.js";
import type { ExtensionItem, ExtensionList } from "../../../extensions/domain/extension-item.js";
import type { GraphqlRequestContext } from "../graphql-request-context.js";

@ObjectType()
export class ExtensionProgressGql {
  @Field(() => String) message!: string;
  @Field(() => Float, { nullable: true }) percent!: number | null;
}

/** An extension's last failed Update (autobyteus-808 C-J). */
@ObjectType()
export class ExtensionUpdateFailureGql {
  @Field(() => String) version!: string;
  @Field(() => String) message!: string;
}

/** A desktop an extension says it needs (autobyteus-94); `session` and `minVersion` are `null` for "any". */
@ObjectType()
export class ExtensionDesktopGql {
  @Field(() => String) name!: string;
  @Field(() => String, { nullable: true }) session!: string | null;
  @Field(() => String, { nullable: true }) minVersion!: string | null;
}

/** The desktop of the user signed in on the node's computer, in which the node was started (autobyteus-94). */
@ObjectType()
export class UserDesktopGql {
  @Field(() => String) name!: string;
  /** Read for GNOME only; `null` otherwise. */
  @Field(() => String, { nullable: true }) version!: string | null;
  /** `XDG_SESSION_TYPE`: `wayland`, `x11`, or what else the system says. */
  @Field(() => String, { nullable: true }) session!: string | null;
}

/** One extension of this node: the ExtensionItem of design-spec.md (Data Contract), field for field. */
@ObjectType()
export class ExtensionItemGql {
  @Field(() => String) id!: string;
  @Field(() => String) name!: string;
  @Field(() => String) description!: string;
  /** The contract's optional `translations` map: `{ "<locale>": { name, description } }`. */
  @Field(() => GraphQLJSON, { nullable: true }) translations!: Record<string, { name: string; description: string }> | null;
  @Field(() => [String]) platforms!: string[];
  /** The role this extension fills on a node (`private-network`), from the installed package, else the catalog entry. */
  @Field(() => String, { nullable: true }) provides!: string | null;
  /** autobyteus-736: `routed` for a network provider that uses the computer's own VPN; `null` otherwise. */
  @Field(() => String, { nullable: true }) networkKind!: string | null;
  /** The names of the tools an agent gets when this extension is ticked for it (contract 8). */
  @Field(() => [String]) agentTools!: string[];
  /** The names of the skills it gets; known once the extension is installed. */
  @Field(() => [String]) agentSkills!: string[];
  /** The desktops it says it needs; empty when it names none. */
  @Field(() => [ExtensionDesktopGql]) requiredDesktops!: ExtensionDesktopGql[];
  /** `notAvailableHere` · `notInstalled` · `installing` · `updating` · `installed` · `failed`. */
  @Field(() => String) state!: string;
  @Field(() => String, { nullable: true }) catalogVersion!: string | null;
  /** `platform` · `newerAutoByteus` · `container` (autobyteus-736: needs the computer's own network) · `desktop`. */
  @Field(() => String, { nullable: true }) notAvailableReason!: string | null;
  @Field(() => ExtensionProgressGql, { nullable: true }) progress!: ExtensionProgressGql | null;
  @Field(() => String, { nullable: true }) installedVersion!: string | null;
  @Field(() => Boolean, { nullable: true }) enabled!: boolean | null;
  @Field(() => Boolean, { nullable: true }) ready!: boolean | null;
  @Field(() => String, { nullable: true }) message!: string | null;
  /** `message` in other languages: `{ "<locale>": text }` (contract 5). */
  @Field(() => GraphQLJSON, { nullable: true }) messageTranslations!: Record<string, string> | null;
  /** What stops when it is turned off: `{ text, translations }`; `{node}` stands for the node's name (contract 5). */
  @Field(() => GraphQLJSON, { nullable: true }) turnOffWarning!: { text: string; translations: Record<string, string> | null } | null;
  @Field(() => ExtensionUpdateFailureGql, { nullable: true }) updateFailure!: ExtensionUpdateFailureGql | null;
  @Field(() => Boolean) starting!: boolean;
  /** `available` · `needsNewerAutoByteus` · `none`. */
  @Field(() => String, { nullable: true }) update!: string | null;
  @Field(() => String, { nullable: true }) failureMessage!: string | null;
  /** The owner runs its network himself (contract 6): each computer is its server or joins one. */
  @Field(() => Boolean) ownerRun!: boolean;
  /** It is on and its network is not set up yet (contract 6). */
  @Field(() => Boolean) needsSetup!: boolean;
  /** What stops when it is removed: `{ text, translations }`, as `turnOffWarning` (contract 6). */
  @Field(() => GraphQLJSON, { nullable: true }) removeWarning!: { text: string; translations: Record<string, string> | null } | null;
}

@ObjectType()
export class ExtensionListGql {
  /** `verified` · `unverified` · `unreachable`: the result of the latest catalog fetch. */
  @Field(() => String) catalog!: string;
  /** This node's `<os>-<cpu>`. */
  @Field(() => String) platform!: string;
  /** The user's desktop this node sees; `null` when it sees none. */
  @Field(() => UserDesktopGql, { nullable: true }) userDesktop!: UserDesktopGql | null;
  @Field(() => [ExtensionItemGql]) extensions!: ExtensionItemGql[];
}

const toItem = (item: ExtensionItem): ExtensionItemGql => ({
  ...item,
  translations: item.translations ? JSON.parse(JSON.stringify(item.translations)) : null,
  platforms: [...item.platforms],
  agentTools: [...item.agentTools],
  agentSkills: [...item.agentSkills],
  requiredDesktops: item.requiredDesktops.map((desktop) => ({ ...desktop })),
  messageTranslations: item.messageTranslations ? { ...item.messageTranslations } : null,
  turnOffWarning: item.turnOffWarning ? JSON.parse(JSON.stringify(item.turnOffWarning)) : null,
  removeWarning: item.removeWarning ? JSON.parse(JSON.stringify(item.removeWarning)) : null,
  progress: item.progress ? { ...item.progress } : null,
  updateFailure: item.updateFailure ? { ...item.updateFailure } : null,
});
const toList = (list: ExtensionList): ExtensionListGql => ({
  catalog: list.catalog, platform: list.platform, userDesktop: list.userDesktop ? { ...list.userDesktop } : null,
  extensions: list.extensions.map(toItem),
});

const refused = async <T>(operation: () => Promise<T>): Promise<T> => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof ExtensionError) throw new GraphQLError(error.message, { extensions: { code: error.code } });
    throw new GraphQLError(errorMessage(error), { extensions: { code: "EXTENSION_REQUEST_FAILED" } });
  }
};

/**
 * The extensions of this node (extension-contract.md §6): the list, the log, and Install, Update, Remove and the switch.
 * Install and Update return at once with `installing` / `updating`; the page polls the list.
 */
@Resolver()
export class ExtensionsResolver {
  @Query(() => ExtensionListGql)
  async extensions(
    @Arg("refreshCatalog", () => Boolean, { defaultValue: false }) refreshCatalog: boolean,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ExtensionListGql> {
    return toList(await context.extensions.list({ refreshCatalog }));
  }

  @Query(() => [String])
  async extensionLog(@Arg("id", () => String) id: string, @Ctx() context: GraphqlRequestContext): Promise<string[]> {
    return context.extensions.readLog(id);
  }

  @Mutation(() => ExtensionItemGql, { nullable: true })
  async installExtension(@Arg("id", () => String) id: string, @Ctx() context: GraphqlRequestContext): Promise<ExtensionItemGql | null> {
    return refused(async () => {
      const item = await context.extensions.install(id);
      return item ? toItem(item) : null;
    });
  }

  @Mutation(() => ExtensionItemGql, { nullable: true })
  async updateExtension(@Arg("id", () => String) id: string, @Ctx() context: GraphqlRequestContext): Promise<ExtensionItemGql | null> {
    return refused(async () => {
      const item = await context.extensions.update(id);
      return item ? toItem(item) : null;
    });
  }

  @Mutation(() => ExtensionItemGql, { nullable: true })
  async removeExtension(@Arg("id", () => String) id: string, @Ctx() context: GraphqlRequestContext): Promise<ExtensionItemGql | null> {
    return refused(async () => {
      const item = await context.extensions.remove(id);
      return item ? toItem(item) : null;
    });
  }

  @Mutation(() => ExtensionItemGql, { nullable: true })
  async setExtensionEnabled(
    @Arg("id", () => String) id: string,
    @Arg("enabled", () => Boolean) enabled: boolean,
    @Ctx() context: GraphqlRequestContext,
  ): Promise<ExtensionItemGql | null> {
    return refused(async () => {
      const item = await context.extensions.setEnabled(id, enabled);
      return item ? toItem(item) : null;
    });
  }
}
