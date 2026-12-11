/**
 * Raw-trace type of a failed turn (autobyteus-83, SR-009): a turn that ended with an error and without an answer. The run's
 * memory recorder writes it once the turn's own records are written, and again, with the usage-limit classification, when
 * that is found afterwards (a reader takes the latest record of a turn). The native request builder never reads it: a
 * working-context message comes from inputs and answers, not from raw trace types.
 */
export const TURN_FAILURE_TRACE_TYPE = 'turn_failure';
