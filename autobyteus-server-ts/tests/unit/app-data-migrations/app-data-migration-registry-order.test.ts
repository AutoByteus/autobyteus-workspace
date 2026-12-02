import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";

/**
 * The registry's order is the order migrations run in on data that has not run them yet (CR-461-048). A released
 * migration keeps its place, and no new migration runs ahead of one: data that has not yet run a released migration
 * would otherwise meet the new one in a shape no released build left it in.
 *
 * The released order is recorded by each release (`tests/release/record-released-migration-order.test.ts`, run by
 * `scripts/desktop-release.sh` before its release commit; autobyteus-500 G-1): nobody keeps a list by hand.
 */
const RELEASED = JSON.parse(fs.readFileSync(new URL("../../../src/app-data-migrations/released-migration-order.json", import.meta.url), "utf8")) as string[];

const dateOf = (id: string) => id.slice(0, 8);

/** A `YYYYMMDD` date moved by whole days (UTC). */
const shiftedDate = (date: string, days: number): string => {
  const day = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(4, 6)) - 1, Number(date.slice(6, 8)) + days));
  return day.toISOString().slice(0, 10).replaceAll("-", "");
};

/** The order rule (D-1): the registry starts with the released order; later entries are dated after it, in date order. */
const orderProblems = (released: readonly string[], ids: readonly string[]): string[] => {
  const problems: string[] = [];
  if (JSON.stringify(ids.slice(0, released.length)) !== JSON.stringify(released)) problems.push("a released entry moved");
  const later = ids.slice(released.length);
  const newestReleased = released.map(dateOf).sort().at(-1)!;
  if (later.some((id) => dateOf(id) < newestReleased)) problems.push("a new entry is dated before the newest released one");
  if (JSON.stringify(later.map(dateOf)) !== JSON.stringify([...later.map(dateOf)].sort())) problems.push("new entries are not in date order");
  return problems;
};

describe("app-data migration registry order (CR-461-048)", () => {
  const ids = new AppDataMigrationRegistry().listDefinitions().map((definition) => definition.id);

  it("the released order is recorded (a release writes it) and is not empty", () => {
    expect(RELEASED.length).toBeGreaterThanOrEqual(46); // v1.5.14-beta.1
    expect(new Set(RELEASED).size).toBe(RELEASED.length);
  });

  it("the released migrations come first, in their released order", () => {
    expect(ids.slice(0, RELEASED.length)).toEqual(RELEASED);
  });

  it("every later migration runs after them, in date order, none dated before the newest released one", () => {
    const later = ids.slice(RELEASED.length);
    const newestReleased = RELEASED.map(dateOf).sort().at(-1)!;
    expect(later.filter((id) => dateOf(id) < newestReleased)).toEqual([]);
    expect(later.map(dateOf)).toEqual([...later.map(dateOf)].sort());
  });

  it("the registry meets the rule", () => {
    expect(orderProblems(RELEASED, ids)).toEqual([]);
  });

  it("AC-009: moving a released entry, inserting one before it, or appending one dated earlier breaks the rule", () => {
    // The synthetic entries are dated from the newest released one, so a later release cannot make them stale
    // (autobyteus-685 E2-5: beta.7's `20261201_…` overtook the hard-coded `20261130_a`).
    const newestReleased = RELEASED.map(dateOf).sort().at(-1)!;
    const dayBefore = shiftedDate(newestReleased, -1);
    const dayAfter = shiftedDate(newestReleased, 1);
    const twoDaysAfter = shiftedDate(newestReleased, 2);
    const moved = [...RELEASED]; [moved[3], moved[4]] = [moved[4]!, moved[3]!];
    expect(orderProblems(RELEASED, moved)).toContain("a released entry moved");
    expect(orderProblems(RELEASED, [`${dayAfter}_inserted`, ...RELEASED])).toContain("a released entry moved");
    expect(orderProblems(RELEASED, [...RELEASED, `${dayBefore}_dated_earlier`])).toContain("a new entry is dated before the newest released one");
    expect(orderProblems(RELEASED, [...RELEASED, `${twoDaysAfter}_b`, `${dayAfter}_a`])).toContain("new entries are not in date order");
    expect(orderProblems(RELEASED, [...RELEASED, `${dayAfter}_a`, `${twoDaysAfter}_b`])).toEqual([]);
  });

  it("dates move by whole days across a month and a year", () => {
    expect([shiftedDate("20261201", -1), shiftedDate("20261231", 1), shiftedDate("20240228", 1)]).toEqual(["20261130", "20270101", "20240229"]);
  });

  it("autobyteus-461's migration runs after the Skill Improvement removal, which deletes the improver's helper runs first", () => {
    expect(ids.indexOf("20261111_delegated_runs_own_runs_v1")).toBeGreaterThan(ids.indexOf("20261020_remove_skill_improvement_data"));
  });
});
