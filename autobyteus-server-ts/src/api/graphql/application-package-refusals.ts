import { GraphQLError } from "graphql";
import { ApplicationPackageError, errorMessage } from "../../application-packages/application-package-error.js";

/**
 * Runs an application package operation and reports its refusal with the code the client acts on (design-spec C-4):
 * an `ApplicationPackageError` keeps its code and, when it names one, its `application`; anything else is a refused
 * package with its message as the reason.
 */
export const reportingRefusals = async <T>(operation: () => Promise<T>): Promise<T> => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof GraphQLError) throw error;
    const code = error instanceof ApplicationPackageError ? error.code : "APPLICATION_PACKAGE_REFUSED";
    const application = error instanceof ApplicationPackageError ? error.application : null;
    throw new GraphQLError(errorMessage(error), { extensions: { code, ...(application ? { application } : {}) } });
  }
};
