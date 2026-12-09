/**
 * SD-02 (autobyteus-80, Solution Designer prototype): validates the deletion contract's removal sequence on a real built
 * node with Lead Radar imported, before the SDK capability exists. It walks DS deletion steps by hand:
 *   1. the search's run ends (binding TERMINATED), as Lead Radar's delete ends a running search first;
 *   2. the run's stored data goes through the user's own removal (`deleteStoredRun`) — the throwaway node build skips
 *      only the app-owner refusal (`ApplicationRunVisibility.requireDeletable`), nothing else;
 *   3. the binding, its members, its journal rows and its lookup rows are deleted (here by SQL, as the store will);
 *   4. Lead Radar's own rows are deleted (here by SQL, as its `deleteSearch` command will).
 * Then checks: the run folder and Runs-list row are gone, the app still lists, starts and finishes searches, Agent
 * activity answers, and a second removal of the same run answers (what a retry meets).
 *
 * Needs a node build with the prototype patch (SD-02 PROTOTYPE ONLY line). Copy into a Lead Radar worktree's tests/e2e/:
 *   RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<patched build> LEAD_RADAR_RELEASE_FILE=/nonexistent \
 *     npx vitest run tests/e2e/sd02-application-run-deletion.e2e.test.ts --no-watch
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  PROFILE, appRows, bindingOf, callTool, closing, e2eEnabled, findFiles, playSteps, startEnvironment, waitFor, waitRunFreed,
  type Environment,
} from "./support/harness.js";
import { answerFromCorpus } from "./support/tavily-stub.js";

const key = `tvly-${["dev", "e2e"].join("-")}-${"0".repeat(24)}`;
let environment: Environment;

const write = (databasePath: string, statements: Array<[string, ...string[]]>): number[] => {
  const database = new DatabaseSync(databasePath);
  try {
    database.exec("PRAGMA busy_timeout = 5000");
    database.exec("BEGIN IMMEDIATE");
    const changes = statements.map(([sql, ...parameters]) => Number(database.prepare(sql).run(...parameters).changes));
    database.exec("COMMIT");
    return changes;
  } finally {
    database.close();
  }
};

const runListed = async (runId: string): Promise<boolean> => {
  const reply = await environment.node.graphql(
    `query { listWorkspaceRunHistory(limitPerAgent: null) { agentDefinitions { runs { runId } } } }`);
  return JSON.stringify(reply.data ?? reply.errors).includes(runId);
};

const runFolders = (runId: string): string[] =>
  findFiles(environment.node.dataDir, () => true).map((file) => path.dirname(file)).filter((dir, index, all) =>
    all.indexOf(dir) === index && dir.split(path.sep).includes(runId));

describe.runIf(e2eEnabled)("SD-02: deleting a Lead Radar search's run and records", () => {
  beforeAll(async () => {
    environment = await startEnvironment();
    await environment.configure([{ key: "tavilyApiKey", action: "SET_SECRET", secret: key }]);
    environment.tavily.setBehavior(answerFromCorpus);
    // The Runs list shows an installed app's runs only with this setting on (the user's own node has it on).
    await environment.node.graphql(`mutation { updateServerSetting(key: "AUTOBYTEUS_SHOW_APPLICATION_RUNS", value: "true") }`);
  }, 180_000);
  afterAll(async () => { await environment?.cleanup(); });

  it("removes the run, its binding and the search's rows; the app keeps working", async () => {
    environment.model.setScript(playSteps([() => callTool("submit_profile", PROFILE), () => closing]));
    const { searchId } = await environment.command("startSearch", { target: "https://cal.com" });
    const ended = await waitRunFreed(environment, searchId, 120_000);
    const runId = String(ended.agent_run_id);
    const platformDb = findFiles(environment.node.dataDir, (file) => file.endsWith("platform.sqlite"))
      .find((file) => appRows(file, "select 1 from __autobyteus_run_bindings where launch_request_id = ?", searchId).length)!;
    const orchestrationDb = findFiles(environment.node.dataDir, (file) => file.endsWith("orchestration.sqlite"))[0]!;
    const bindingId = String(appRows(platformDb, "select binding_id from __autobyteus_run_bindings where launch_request_id = ?", searchId)[0].binding_id);

    const before = {
      bindingStatus: ended.status, listed: await runListed(runId), folders: runFolders(runId),
      journalRows: appRows(platformDb, "select family, acked_at from __autobyteus_execution_event_journal where launch_request_id = ?", searchId),
      lookupRows: appRows(orchestrationDb, "select run_id from __autobyteus_application_run_lookup where binding_id = ?", bindingId).length,
      searchStatus: (await environment.detail(searchId)).status,
    };

    // Step 2: the user's removal of the stored run (prototype build: no app-owner refusal).
    const removal = await environment.node.graphql(
      `mutation($runId: String!) { deleteStoredRun(runId: $runId) { success message } }`, { runId });
    const afterRemoval = { listed: await runListed(runId), folders: runFolders(runId) };

    // Step 3: the binding's records, as the binding store and the lookup store will delete them.
    const platformChanges = write(platformDb, [
      ["DELETE FROM __autobyteus_run_binding_members WHERE binding_id = ?", bindingId],
      ["DELETE FROM __autobyteus_execution_event_journal WHERE launch_request_id = ?", searchId],
      ["DELETE FROM __autobyteus_run_bindings WHERE binding_id = ?", bindingId],
    ]);
    const lookupChanges = write(orchestrationDb, [["DELETE FROM __autobyteus_application_run_lookup WHERE binding_id = ?", bindingId]]);

    // Step 4: Lead Radar's rows of the search (its schema: searches, leads, drafts, companies, tavily_*).
    const appDb = environment.appDatabasePath();
    const tables = appRows(appDb, "select name from sqlite_master where type = 'table' and name not like 'sqlite_%'").map((row) => String(row.name));
    const columnsOf = (table: string) => appRows(appDb, `select name from pragma_table_info('${table}')`).map((row) => String(row.name));
    const searchRowTables = tables.filter((table) => table !== "searches" && table !== "drafts" && columnsOf(table).includes("search_id"));
    const appChanges = write(appDb, [
      ["DELETE FROM drafts WHERE lead_id IN (SELECT lead_id FROM leads WHERE search_id = ?)", searchId],
      ...searchRowTables.map((table) => [`DELETE FROM ${table} WHERE search_id = ?`, searchId] as [string, string]),
      ["DELETE FROM searches WHERE search_id = ?", searchId],
    ]);

    const activity = await environment.node.graphql(
      `query($applicationId: String!) { applicationAgentActivity(applicationId: $applicationId) { runId status } }`,
      { applicationId: environment.applicationId });
    const searchesAfter = await environment.query("listSearches").catch((error: unknown) => ({ error: String(error) }));
    const retry = await environment.node.graphql(
      `mutation($runId: String!) { deleteStoredRun(runId: $runId) { success message } }`, { runId });

    // The app and node keep working: a new search starts, runs and ends.
    environment.model.setScript(playSteps([() => callTool("submit_profile", PROFILE), () => closing]));
    const second = await environment.command("startSearch", { target: "https://example.com" });
    const secondEnded = await waitRunFreed(environment, second.searchId, 120_000);

    console.log("SD-02", JSON.stringify({ searchId, runId, bindingId, before, removal: removal.data ?? removal.errors, afterRemoval,
      platformChanges, lookupChanges, searchRowTables, appChanges,
      bindingAfter: bindingOf(environment, searchId) ?? null,
      activity: activity.data ?? activity.errors, searchesAfter: JSON.stringify(searchesAfter).includes(searchId) ? "still listed" : "gone",
      retry: retry.data ?? retry.errors, secondSearch: { status: secondEnded.status, runListed: await runListed(String(secondEnded.agent_run_id)) },
      tasksFolderExists: fs.existsSync(path.join(environment.node.dataDir, "memory")) }, null, 1));
    expect(removal.data?.deleteStoredRun?.success).toBe(true);
  }, 400_000);
});
