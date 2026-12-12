import type { ApplicationClient } from "@autobyteus/application-frontend-sdk";
import type { LessonMessageRecord } from "../../backend-src/domain/lesson-message-model.js";
import type { LessonDetail, LessonSummary } from "../../backend-src/domain/lesson-model.js";

/** What `LessonsQuery` selects for each lesson. */
export type SocraticLessonSummary = Omit<LessonSummary, "artifactCatchupCompletedAt">;

/** What `LessonQuery` and the lesson mutations select: the lesson with its tutor address and messages. */
export type SocraticLesson = Omit<LessonDetail, "artifactCatchupCompletedAt"> & {
  messages: LessonMessageRecord[];
};

/** The parts of the application client this GraphQL client reads. */
export type SocraticGraphqlApplicationClient = Pick<ApplicationClient, "getApplicationInfo" | "notifications"> & {
  backend: Pick<ApplicationClient["backend"], "graphql">;
};

const LESSONS_QUERY = `query LessonsQuery {
  lessons {
    lessonId
    prompt
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
  }
}`;

const LESSON_QUERY = `query LessonQuery($lessonId: ID!) {
  lesson(lessonId: $lessonId) {
    lessonId
    prompt
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
    createdAt
    closedAt
    tutorTargetAddress
    messages {
      messageId
      lessonId
      role
      kind
      body
      createdAt
    }
  }
}`;

const START_LESSON_MUTATION = `mutation StartLessonMutation($input: StartLessonInput!) {
  startLesson(input: $input) {
    lessonId
    prompt
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
    createdAt
    closedAt
    tutorTargetAddress
    messages {
      messageId
      lessonId
      role
      kind
      body
      createdAt
    }
  }
}`;

const ASK_FOLLOW_UP_MUTATION = `mutation AskFollowUpMutation($input: AskFollowUpInput!) {
  askFollowUp(input: $input) {
    lessonId
    prompt
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
    createdAt
    closedAt
    tutorTargetAddress
    messages {
      messageId
      lessonId
      role
      kind
      body
      createdAt
    }
  }
}`;

const REQUEST_HINT_MUTATION = `mutation RequestHintMutation($input: RequestHintInput!) {
  requestHint(input: $input) {
    lessonId
    prompt
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
    createdAt
    closedAt
    tutorTargetAddress
    messages {
      messageId
      lessonId
      role
      kind
      body
      createdAt
    }
  }
}`;

const CLOSE_LESSON_MUTATION = `mutation CloseLessonMutation($input: CloseLessonInput!) {
  closeLesson(input: $input) {
    lessonId
    prompt
    status
    latestBindingId
    latestRunId
    latestBindingStatus
    lastErrorMessage
    updatedAt
    createdAt
    closedAt
    tutorTargetAddress
    messages {
      messageId
      lessonId
      role
      kind
      body
      createdAt
    }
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

export const createSocraticMathGraphqlClient = (applicationClient: SocraticGraphqlApplicationClient) => {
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
    lessons: () => execute<SocraticLessonSummary[]>(LESSONS_QUERY, "LessonsQuery", null, "lessons"),
    lesson: (lessonId: string) => execute<SocraticLesson | null>(LESSON_QUERY, "LessonQuery", { lessonId }, "lesson"),
    startLesson: (input: { prompt: string }) =>
      execute<SocraticLesson>(START_LESSON_MUTATION, "StartLessonMutation", { input }, "startLesson"),
    askFollowUp: (input: { lessonId: string; text: string }) =>
      execute<SocraticLesson>(ASK_FOLLOW_UP_MUTATION, "AskFollowUpMutation", { input }, "askFollowUp"),
    requestHint: (input: { lessonId: string; text: string | null }) =>
      execute<SocraticLesson>(REQUEST_HINT_MUTATION, "RequestHintMutation", { input }, "requestHint"),
    closeLesson: (input: { lessonId: string }) =>
      execute<SocraticLesson>(CLOSE_LESSON_MUTATION, "CloseLessonMutation", { input }, "closeLesson"),
  };
};

export type SocraticMathGraphqlClient = ReturnType<typeof createSocraticMathGraphqlClient>;
