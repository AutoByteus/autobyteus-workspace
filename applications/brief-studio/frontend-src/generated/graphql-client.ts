import type { ApplicationClient } from "@autobyteus/application-frontend-sdk";
import type { BriefArtifactRecord } from "../../backend-src/domain/artifact-model.js";
import type { BriefExecutionRecord } from "../../backend-src/domain/brief-execution-model.js";
import type { BriefDetail, BriefSummary } from "../../backend-src/domain/brief-model.js";
import type { ReviewNoteRecord } from "../../backend-src/domain/review-note-model.js";

/** What `BriefQuery` selects: the brief with its artifacts and review notes. */
export type BriefWithRecords = BriefDetail & {
  artifacts: BriefArtifactRecord[];
  reviewNotes: ReviewNoteRecord[];
};

export type LaunchedDraftRun = { briefId: string; bindingId: string; runId: string; status: string };

const BRIEFS_QUERY = `query BriefsQuery {
  briefs {
    briefId
    title
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
  }
}`;

const BRIEF_QUERY = `query BriefQuery($briefId: ID!) {
  brief(briefId: $briefId) {
    briefId
    title
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
    createdAt
    approvedAt
    rejectedAt
    artifacts {
      briefId
      artifactKind
      publicationKind
      revisionId
      path
      description
      body
      producerMemberAddress
      updatedAt
    }
    reviewNotes {
      noteId
      briefId
      body
      createdAt
    }
  }
}`;

const BRIEF_EXECUTIONS_QUERY = `query BriefExecutionsQuery($briefId: ID!) {
  briefExecutions(briefId: $briefId) {
    bindingId
    status
    runId
    definitionId
    createdAt
    updatedAt
    terminatedAt
    lastErrorMessage
  }
}`;

const CREATE_BRIEF_MUTATION = `mutation CreateBriefMutation($input: CreateBriefInput!) {
  createBrief(input: $input) {
    briefId
    title
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
  }
}`;

const LAUNCH_DRAFT_RUN_MUTATION = `mutation LaunchDraftRunMutation($input: LaunchDraftRunInput!) {
  launchDraftRun(input: $input) {
    briefId
    bindingId
    runId
    status
  }
}`;

const APPROVE_BRIEF_MUTATION = `mutation ApproveBriefMutation($input: ApproveBriefInput!) {
  approveBrief(input: $input) {
    briefId
    status
  }
}`;

const REJECT_BRIEF_MUTATION = `mutation RejectBriefMutation($input: RejectBriefInput!) {
  rejectBrief(input: $input) {
    briefId
    status
  }
}`;

const ADD_REVIEW_NOTE_MUTATION = `mutation AddReviewNoteMutation($input: AddReviewNoteInput!) {
  addReviewNote(input: $input) {
    briefId
    noteId
  }
}`;

type GraphqlResult = {
  data?: Record<string, unknown> | null;
  errors?: unknown[];
};

const readGraphqlField = async <T>(promise: Promise<unknown>, fieldName: string): Promise<T> => {
  const result = (await promise) as GraphqlResult | null | undefined;
  if (Array.isArray(result?.errors) && result.errors.length > 0) {
    throw new Error(
      result.errors.map((error) => (error as { message?: string }).message || String(error)).join("\n"),
    );
  }
  if (!result?.data || !(fieldName in result.data)) {
    throw new Error(`Missing GraphQL field '${fieldName}'.`);
  }
  return result.data[fieldName] as T;
};

export const createBriefStudioGraphqlClient = (applicationClient: ApplicationClient) => {
  const execute = <T>(
    query: string,
    operationName: string,
    variables: Record<string, unknown> | null,
    fieldName: string,
  ): Promise<T> =>
    readGraphqlField<T>(
      applicationClient.backend.graphql({ query, operationName, variables }),
      fieldName,
    );

  return {
    getApplicationInfo: applicationClient.getApplicationInfo,
    subscribeNotifications: applicationClient.notifications.subscribe,
    briefs: () => execute<BriefSummary[]>(BRIEFS_QUERY, "BriefsQuery", null, "briefs"),
    brief: (briefId: string) =>
      execute<BriefWithRecords | null>(BRIEF_QUERY, "BriefQuery", { briefId }, "brief"),
    briefExecutions: (briefId: string) =>
      execute<BriefExecutionRecord[]>(BRIEF_EXECUTIONS_QUERY, "BriefExecutionsQuery", { briefId }, "briefExecutions"),
    createBrief: (input: { title: string }) =>
      execute<BriefSummary>(CREATE_BRIEF_MUTATION, "CreateBriefMutation", { input }, "createBrief"),
    launchDraftRun: (input: { briefId: string }) =>
      execute<LaunchedDraftRun>(LAUNCH_DRAFT_RUN_MUTATION, "LaunchDraftRunMutation", { input }, "launchDraftRun"),
    approveBrief: (input: { briefId: string }) =>
      execute<{ briefId: string; status: "approved" }>(
        APPROVE_BRIEF_MUTATION, "ApproveBriefMutation", { input }, "approveBrief"),
    rejectBrief: (input: { briefId: string; reason: string | null }) =>
      execute<{ briefId: string; status: "rejected" }>(
        REJECT_BRIEF_MUTATION, "RejectBriefMutation", { input }, "rejectBrief"),
    addReviewNote: (input: { briefId: string; body: string }) =>
      execute<{ briefId: string; noteId: string }>(
        ADD_REVIEW_NOTE_MUTATION, "AddReviewNoteMutation", { input }, "addReviewNote"),
  };
};

export type BriefStudioGraphqlClient = ReturnType<typeof createBriefStudioGraphqlClient>;
