/**
 * autobyteus-739 data-contract §2: GET /rest/computers?runId= lists the run's computers for Studio; exactly one runId.
 */
import fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerComputerRoutes } from "../../../../src/api/rest/computers.js";

let app: FastifyInstance | null = null;
afterEach(async () => { await app?.close(); app = null; });

const serve = async () => {
  const listForRun = vi.fn(async (runId: string) => (runId === "run-1"
    ? [{ computerId: "cmp_0a1b2c3d4e", state: "ready" as const }, { computerId: "cmp_1111111111", state: "starting" as const }]
    : []));
  app = fastify();
  await app.register(async (rest) => registerComputerRoutes(rest, { listForRun }), { prefix: "/rest" });
  return listForRun;
};

describe("GET /rest/computers", () => {
  it("lists the run's computers in the manager's order; an unknown run has none", async () => {
    const listForRun = await serve();
    const listed = await app!.inject({ method: "GET", url: "/rest/computers?runId=run-1" });
    expect(listed.statusCode).toBe(200);
    expect(listed.json()).toEqual({ computers: [{ computerId: "cmp_0a1b2c3d4e", state: "ready" }, { computerId: "cmp_1111111111", state: "starting" }] });
    expect(listForRun).toHaveBeenCalledWith("run-1");
    expect((await app!.inject({ method: "GET", url: "/rest/computers?runId=run-unknown" })).json()).toEqual({ computers: [] });
  });

  it("refuses 400 without exactly one runId", async () => {
    const listForRun = await serve();
    for (const query of ["", "?runId=", "?runId=a&runId=b"]) {
      const response = await app!.inject({ method: "GET", url: `/rest/computers${query}` });
      expect(response.statusCode, query).toBe(400);
      expect(response.json()).toMatchObject({ code: "COMPUTERS_INVALID_REQUEST" });
    }
    expect(listForRun).not.toHaveBeenCalled();
  });
});
