import { registerEnumType } from "type-graphql";
import { BuilderPage } from "../../../run-history/domain/builder-page-runs.js";

registerEnumType(BuilderPage, { name: "BuilderPage" });

export { BuilderPage };
export const builderPageField = {
  nullable: true,
  description: "The builder page where the run was started, or null for a run started elsewhere.",
} as const;
