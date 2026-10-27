/**
 * @file sessionReady.ts
 * @description "Auth ready" rule for gating data queries: the storage restore has finished AND an access
 * token exists. `isAuthenticated` alone is not enough: after a reload it is true while the in-memory
 * access token is still null.
 */
export function isSessionReady(state: {
  isLoading: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
}): boolean {
  return !state.isLoading && state.isAuthenticated && Boolean(state.accessToken);
}
