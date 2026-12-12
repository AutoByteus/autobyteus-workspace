// Untyped default (UC-007, REQ-010): without application declarations every type is today's.
import {
  defineApplication,
  type ApplicationAgentToolHandlerMap,
  type ApplicationConfigurationSnapshot,
  type ApplicationHandlerContext,
  type ApplicationQueryHandler,
} from "@autobyteus/application-backend-sdk";

const backend = defineApplication({
  definitionContractVersion: "7",
  queries: {
    // An undeclared input stays `unknown`.
    status: async (input, context) => {
      const unknownInput: unknown = input;
      void unknownInput;
      return { root: context.storage.rootPath };
    },
    // A declared input is kept (bivariant handler).
    getNote: async (input: { id: string }) => ({ id: input.id }),
  },
  agentToolHandlers: {
    // Any tool name; the input is a record.
    any_tool: async (input) => ({ content: [{ type: "text", text: String(input.title ?? "") }] }),
  },
});

// `typeof backend` keeps the declared input.
declare const context: ApplicationHandlerContext;
const getNote: (input: { id: string }, context: ApplicationHandlerContext) => Promise<{ id: string }> =
  backend.queries.getNote;
void getNote;
// A handler that names only its input is still called with a context (as in a handler test).
void backend.queries.getNote({ id: "n1" }, context);
// @ts-expect-error the declared input is kept
void backend.queries.getNote({ id: 1 }, context);

// Configuration values and secret keys are untyped.
declare const snapshot: ApplicationConfigurationSnapshot;
const value: string | number | boolean | readonly string[] | null | undefined = snapshot.values.anything;
void value;
void context.configuration.resolveSecret("anyKey");

// A plain untyped handler still fits.
const plain: ApplicationQueryHandler = (input: unknown) => input;
const tools: ApplicationAgentToolHandlerMap = { other: async () => ({ content: [] }) };
void plain;
void tools;

// @ts-expect-error a query handler's context is a handler context
const wrongContext: ApplicationQueryHandler = (_input: unknown, context: { nope: true }) => context;
void wrongContext;
