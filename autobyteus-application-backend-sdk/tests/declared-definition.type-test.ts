// Declared types (AC-009, REQ-011): with the generated declarations, tool inputs and settings are typed.
import {
  defineApplication,
  type ApplicationAgentToolHandler,
  type ApplicationHandlerContext,
} from "@autobyteus/application-backend-sdk";

defineApplication({
  definitionContractVersion: "7",
  agentToolHandlers: {
    save_note: async (input, context) => {
      const title: string = input.title;
      const count: number | undefined = input.count;
      const mood: "calm" | "busy" | undefined = input.mood;
      const tags: string[] | undefined = input.tags;
      // @ts-expect-error count is optional
      const required: number = input.count;
      // @ts-expect-error not a declared property
      void input.other;
      const { values } = await context.configuration.read();
      const region: "eu" | "us" | null = values.region;
      // @ts-expect-error the choice is not a number
      const regionNumber: number | null = values.region;
      // @ts-expect-error an undeclared setting key
      void values.undeclared;
      return { content: [{ type: "text", text: [title, count, mood, tags, required, region, regionNumber].join() }] };
    },
  },
});

defineApplication({
  definitionContractVersion: "7",
  agentToolHandlers: {
    save_note: async () => ({ content: [] }),
    // @ts-expect-error a handler for a tool application.json does not declare
    other_tool: async () => ({ content: [] }),
  },
});

// A named handler for one tool.
const saveNote: ApplicationAgentToolHandler<"save_note"> = async (input) => ({
  content: [{ type: "text", text: input.title }],
});
void saveNote;

declare const context: ApplicationHandlerContext;
const snapshot = await context.configuration.read();
// Every value may be null, also with a default: a saved value the declaration no longer accepts is read as null.
const maxLeads: number | null = snapshot.values.maxLeads;
// @ts-expect-error a field with a default may be null too
const maxLeadsSet: number = snapshot.values.maxLeads;
// @ts-expect-error a multiChoice with a default may be null too
const sourcesSet: readonly ("reddit" | "hn")[] = snapshot.values.sources;
const sources: readonly ("reddit" | "hn")[] = snapshot.values.sources ?? [];
// @ts-expect-error a field without a default may be null
const regionSet: "eu" | "us" = snapshot.values.region;
// @ts-expect-error a secret is not a value
void snapshot.values.apiKey;
void context.configuration.resolveSecret("apiKey");
// @ts-expect-error only declared secret keys
void context.configuration.resolveSecret("region");
void [maxLeads, maxLeadsSet, sourcesSet, sources, regionSet];
