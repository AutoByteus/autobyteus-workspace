import "reflect-metadata";
import path from "node:path";
import { createRequire } from "node:module";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { graphql as graphqlFn, GraphQLSchema } from "graphql";
import { buildGraphqlSchema } from "../../../../../src/api/graphql/schema.js";

/** autobyteus-834: the workspace menu reads the shares of this node: theirs names, paths and states. */
describe("fileShares GraphQL query", () => {
  let schema: GraphQLSchema;
  let graphql: typeof graphqlFn;

  beforeAll(async () => {
    schema = await buildGraphqlSchema();
    const require = createRequire(import.meta.url);
    const typeGraphqlRoot = path.dirname(require.resolve("type-graphql"));
    graphql = (await import(require.resolve("graphql", { paths: [typeGraphqlRoot] }))).graphql as typeof graphqlFn;
  });

  it("answers each share with its computer (null for this one), name, path and state", async () => {
    const list = vi.fn(async () => [
      { computer: null, name: "media", path: "/Volumes/autobyteus-files/media", state: "ok" },
      { computer: "desktop", name: "projects", path: "/Volumes/autobyteus-files/projects", state: "unreachable" },
    ]);
    const result = await graphql({ schema, source: "{ fileShares { computer name path state } }", contextValue: { fileShares: { list } } });
    expect(result.errors).toBeUndefined();
    expect(JSON.parse(JSON.stringify(result.data))).toEqual({ fileShares: await list() });
  });
});
