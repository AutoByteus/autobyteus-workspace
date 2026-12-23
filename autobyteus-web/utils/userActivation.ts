/**
 * Whether the user has just clicked, tapped or pressed a key in this window (transient user activation). A tap inside an
 * application's page counts for its host window too. Read by the outside-link rules and by app chat dictation.
 */
export const hasRecentUserAction = (): boolean =>
  (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation?.isActive === true
