// The whole surface of a node as a paired phone meets it (autobyteus-782, node access model NA-7): every GraphQL root field
// of the served schema, every route the running studio server registered, and every WebSocket route. What the phone list
// does not name is refused; what it names exists. The list of routes is read from the server itself, so a route added later
// is swept without a change here. Scenarios are named by their ID in docs/design/node_access_model.md.
import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  buildClientSchema,
  getIntrospectionQuery,
  getNamedType,
  isEnumType,
  isInputObjectType,
  isLeafType,
  isListType,
  isNonNullType,
  type GraphQLField,
  type GraphQLInputType,
  type GraphQLSchema,
} from "graphql";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import { PHONE_MUTATIONS, PHONE_QUERIES, PHONE_REST_ROUTES, PHONE_WEBSOCKET_ROUTES } from "../../../src/api/security/phone-permissions.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { configureMemorySyncCapability } from "../../../src/memory-sync/shared/memory-sync-capability.js";
import { configureNodeIdentityCapability } from "../../../src/remote-access/services/node-identity-service.js";
import { startStudioE2eRuntimeServer, type StartedStudioE2eRuntimeServer } from "../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../helpers/test-keyrings.js";

type RegisteredRoute = { app: object; method: string; url: string; websocket: boolean };

/** Every route each fastify instance of this process registers. */
const registeredRoutes = vi.hoisted(() => [] as RegisteredRoute[]);

vi.mock("fastify", async (importOriginal) => {
  const actual = await importOriginal<typeof import("fastify")>();
  const recording = ((...args: unknown[]) => {
    const app = (actual.default as (...parameters: unknown[]) => any)(...args);
    app.addHook("onRoute", (route: { method: string | string[]; url: string; websocket?: boolean }) => {
      for (const method of [route.method].flat()) {
        registeredRoutes.push({ app, method, url: route.url, websocket: route.websocket === true });
      }
    });
    return app;
  }) as unknown as typeof actual.default;
  return { ...actual, default: recording, fastify: recording };
});

const REFUSED = "NODE_ROUTE_NOT_PERMITTED";

/** What a client reaches before it holds a credential (NA-6), and the endpoint that has its own token (NA-12). */
const REACHED_WITHOUT_A_ROUTE_PERMISSION = new Set([
  "/rest/health",
  "/rest/remote-access/status",
  "/rest/remote-access/pairing-exchanges",
  // autobyteus-945 C-6: the phone just added to the owner's VPN asks before it holds a credential; everyone else, a
  // paired phone included, is answered as by a server without the route (private-network/added-phone-routes).
  "/rest/remote-access/added-phone",
  "/rest/node-access/setup-exchanges",
  "/rest/remote/pair",
  "/rest/remote/pair-accepted",
  "/rest/remote/pair-rejected",
  "/rest/remote/info",
  "/mobile",
  "/mobile/",
  "/mobile/*",
  "/mcp/gateway",
]);

/** The owner's settings operations, refused to a phone since before the list (NAS-08, NAS-61, NAS-67). */
const OWNER_SETTINGS_OPERATIONS = [
  "applicationPackages", "applicationPackageDetails", "importApplicationPackage", "reloadApplicationPackage", "removeApplicationPackage",
  "applicationListing", "installListedApplication", "updateListedApplication", "reinstallListedApplication",
  "nodeVisibility", "setNodeVisibility", "privateNetwork", "foundOnPrivateNetwork", "foundOnLocalNetwork", "useVpnNetwork", "stopUsingVpnNetwork",
  "createPairingGrant", "pairWithNode", "acceptPairRequest", "rejectPairRequest", "cancelPairRequest", "unpairPeerNode", "markPeerNodeOwn",
  "pendingPairRequests", "outstandingPairRequests",
];

const concreteUrl = (route: string) => route.replace(/:[A-Za-z0-9_]+/g, "x").replace(/\*/g, "x");

/** The smallest value an argument of this type accepts, so the request passes validation and reaches the field. */
const minimalValue = (type: GraphQLInputType): unknown => {
  if (isNonNullType(type)) return minimalValue(type.ofType);
  if (isListType(type)) return [];
  if (isEnumType(type)) return type.getValues()[0]!.name;
  if (isInputObjectType(type)) {
    return Object.fromEntries(Object.values(type.getFields())
      .filter((field) => isNonNullType(field.type) && field.defaultValue === undefined)
      .map((field) => [field.name, minimalValue(field.type)]));
  }
  if (type.name === "Int" || type.name === "Float") return 1;
  if (type.name === "Boolean") return false;
  if (type.name === "DateTime") return "2026-01-01T00:00:00.000Z";
  return type.name === "String" || type.name === "ID" ? "x" : {};
};

const operationFor = (kind: "query" | "mutation", field: GraphQLField<unknown, unknown>) => {
  const required = field.args.filter((argument) => isNonNullType(argument.type) && argument.defaultValue === undefined);
  const declarations = required.map((argument) => `$${argument.name}: ${String(argument.type)}`).join(", ");
  const passed = required.map((argument) => `${argument.name}: $${argument.name}`).join(", ");
  const selection = isLeafType(getNamedType(field.type)) ? "" : " { __typename }";
  return {
    query: `${kind}${declarations ? `(${declarations})` : ""} { ${field.name}${passed ? `(${passed})` : ""}${selection} }`,
    variables: Object.fromEntries(required.map((argument) => [argument.name, minimalValue(argument.type)])),
  };
};

type GraphqlAnswer = {
  data?: Record<string, unknown> | null;
  errors?: Array<{ path?: string[]; extensions?: { code?: string } }>;
};

describe("A node's surface for a paired phone (autobyteus-782)", () => {
  let root: string;
  let started: StartedStudioE2eRuntimeServer;
  let closeKeyrings: (() => Promise<void>) | undefined;
  let phone: string;
  let schema: GraphQLSchema;
  const savedEnvironment: Record<string, string | undefined> = {};

  const request = async (as: "owner" | "phone", method: string, route: string, body?: unknown) => {
    const response = await fetch(new URL(route, started.mainUrl), {
      method,
      redirect: "manual",
      headers: {
        authorization: `Bearer ${as === "phone" ? phone : started.ownerCredential}`,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch { json = null; }
    return { status: response.status, json };
  };

  const graphql = async (as: "owner" | "phone", query: string, variables: Record<string, unknown> = {}): Promise<GraphqlAnswer> =>
    (await request(as, "POST", "/graphql", { query, variables })).json as GraphqlAnswer;

  /** The routes of the node's own server, the one that answers `/rest/health`. */
  const nodeRoutes = (): RegisteredRoute[] => {
    const node = registeredRoutes.find((route) => route.url === "/rest/health")!.app;
    return registeredRoutes.filter((route) => route.app === node);
  };

  const socketOutcome = (route: string) => new Promise<string>((resolve) => {
    const url = new URL(concreteUrl(route), started.mainUrl);
    url.protocol = "ws:";
    const socket = new WebSocket(url, { headers: { authorization: `Bearer ${phone}` } });
    const timer = setTimeout(() => { socket.terminate(); resolve("stayed open"); }, 10_000);
    const settle = (outcome: string) => { clearTimeout(timer); resolve(outcome); };
    socket.on("unexpected-response", (_request, response) => { settle(`status ${response.statusCode}`); socket.terminate(); });
    socket.on("close", (code) => settle(`closed ${code}`));
    socket.on("error", () => undefined);
  });

  beforeAll(async () => {
    for (const name of ["OLLAMA_HOSTS", "LMSTUDIO_HOSTS"]) savedEnvironment[name] = process.env[name];
    process.env.OLLAMA_HOSTS = "http://127.0.0.1:9";
    process.env.LMSTUDIO_HOSTS = "http://127.0.0.1:9";
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "pls-")));
    await fs.writeFile(path.join(root, ".env"), "AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(root);
    configureNodeIdentityCapability(true);
    configureMemorySyncCapability(true);
    closeKeyrings = await openFixtureKeyrings();
    started = await startStudioE2eRuntimeServer("127.0.0.1");

    expect((await request("owner", "PUT", "/rest/remote-access/settings", { phoneAccessEnabled: true })).status).toBe(200);
    const session = await request("owner", "POST", "/rest/remote-access/pairing-sessions",
      { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "782 Node" });
    expect(session.status).toBe(201);
    const exchange = await request("owner", "POST", "/rest/remote-access/pairing-exchanges", {
      pairingCode: session.json.payload.pairingCode,
      serverBaseUrl: String(session.json.mobileUrl).split("?", 1)[0],
      deviceName: "782 Phone",
    });
    expect(exchange.status).toBe(201);
    phone = exchange.json.credential as string;

    const introspection = await graphql("owner", getIntrospectionQuery());
    expect(introspection.errors).toBeUndefined();
    schema = buildClientSchema(introspection.data as never);
  }, 120_000);

  afterAll(async () => {
    await started?.fastify.close();
    await closeKeyrings?.();
    for (const [name, value] of Object.entries(savedEnvironment)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await fs.rm(root, { recursive: true, force: true });
  });

  it("NAS-94 NAS-08 NAS-61 NAS-67 every query and mutation the list does not name is refused to a phone, the owner's settings among them", async () => {
    expect(schema.getSubscriptionType() ?? null, "a subscription type would be outside the field check").toBeNull();
    const unlisted = [
      ...Object.values(schema.getQueryType()!.getFields()).filter((field) => !PHONE_QUERIES.has(field.name)).map((field) => ["query", field] as const),
      ...Object.values(schema.getMutationType()!.getFields()).filter((field) => !PHONE_MUTATIONS.has(field.name)).map((field) => ["mutation", field] as const),
    ];
    const names = unlisted.map(([, field]) => field.name);
    expect(names).toEqual(expect.arrayContaining(OWNER_SETTINGS_OPERATIONS));

    const answered: Array<{ field: string; codes: unknown; value: unknown }> = [];
    for (const [kind, field] of unlisted) {
      const { query, variables } = operationFor(kind, field);
      const answer = await graphql("phone", query, variables);
      answered.push({ field: field.name, codes: answer.errors?.map((error) => error.extensions?.code), value: answer.data?.[field.name] ?? null });
    }
    expect(answered).toEqual(names.map((field) => ({ field, codes: [REFUSED], value: null })));
  }, 180_000);

  it("NAS-94 NAS-29 an alias, a fragment or a listed field beside it does not reach a refused operation, and each refusal is logged once", async () => {
    for (const [query, refusedAt, field] of [
      ["query { workspaces: privateNetwork { state } }", "workspaces", "Query.privateNetwork"],
      ["query { ...Refused } fragment Refused on Query { nodeVisibility { privateNetwork } }", "nodeVisibility", "Query.nodeVisibility"],
      ["query { ... on Query { applicationPackages { __typename } } }", "applicationPackages", "Query.applicationPackages"],
      ["query { workspaces { __typename } applicationPackages { __typename } }", "applicationPackages", "Query.applicationPackages"],
    ] as const) {
      const logged = vi.spyOn(console, "warn");
      const answer = await graphql("phone", query);
      expect(answer.errors?.map((error) => ({ path: error.path, code: error.extensions?.code })), query)
        .toEqual([{ path: [refusedAt], code: REFUSED }]);
      expect(logged.mock.calls.map((call) => call[0]).filter((line) => String(line).startsWith("Node request refused ")), query)
        .toEqual([`Node request refused ${REFUSED} /graphql from 127.0.0.1 ${field}`]);
      logged.mockRestore();
    }
    // The same fields answer the owner.
    const owner = await graphql("owner", "query { nodeVisibility { privateNetwork localNetwork } applicationPackages { __typename } }");
    expect(owner.errors).toBeUndefined();
  });

  it("NAS-95 every registered REST route the list does not name, and a path that matches none, answers a phone 403", async () => {
    const unlisted = nodeRoutes().filter(({ method, url, websocket }) => !websocket && method !== "OPTIONS"
      && !REACHED_WITHOUT_A_ROUTE_PERMISSION.has(url) && !PHONE_REST_ROUTES.has(`${method === "HEAD" ? "GET" : method} ${url}`));
    expect(unlisted.length).toBeGreaterThan(50);
    const answered: Array<{ route: string; status: number; code: unknown }> = [];
    const expected: typeof answered = [];
    for (const { method, url } of [...unlisted, { method: "GET", url: "/rest/no-such-route" }, { method: "POST", url: "/no-such-route" }]) {
      const route = `${method} ${url}`;
      const body = ["POST", "PUT", "PATCH"].includes(method) ? {} : undefined;
      const answer = await request("phone", method, concreteUrl(url), body);
      answered.push({ route, status: answer.status, code: answer.json?.code ?? null });
      // A HEAD answer has no body to carry the code.
      expected.push({ route, status: 403, code: method === "HEAD" ? null : REFUSED });
    }
    expect(answered).toEqual(expected);
  }, 180_000);

  it("every registered WebSocket route the list does not name refuses a phone", async () => {
    // `/graphql`'s subscription socket is registered by the GraphQL server itself, not as a WebSocket route.
    const unlisted = [...new Set(["/graphql", ...nodeRoutes().filter((route) => route.websocket && !PHONE_WEBSOCKET_ROUTES.has(route.url))
      .map((route) => route.url)])];
    expect(unlisted).toContain("/ws/terminal/:sessionId");
    const answered: Array<{ route: string; refused: boolean; outcome: string }> = [];
    for (const route of unlisted) {
      const outcome = await socketOutcome(route);
      answered.push({ route, refused: outcome === "closed 4403" || outcome === "status 403", outcome });
    }
    expect(answered.filter((answer) => !answer.refused)).toEqual([]);
  }, 180_000);

  it("the phone list names only operations and routes this node serves", () => {
    const queries = new Set(Object.keys(schema.getQueryType()!.getFields()));
    const mutations = new Set(Object.keys(schema.getMutationType()!.getFields()));
    expect([...PHONE_QUERIES].filter((name) => !queries.has(name))).toEqual([]);
    expect([...PHONE_MUTATIONS].filter((name) => !mutations.has(name))).toEqual([]);
    const http = new Set(nodeRoutes().filter((route) => !route.websocket).map((route) => `${route.method} ${route.url}`));
    const sockets = new Set(nodeRoutes().filter((route) => route.websocket).map((route) => route.url));
    expect([...PHONE_REST_ROUTES].filter((route) => !http.has(route))).toEqual([]);
    expect([...PHONE_WEBSOCKET_ROUTES].filter((route) => !sockets.has(route))).toEqual([]);
  });
});
