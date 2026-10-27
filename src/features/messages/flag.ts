/**
 * @file flag.ts
 * @description Feature flag for Messages. The backend Messages API (feat/messages-module) is not live yet,
 * so the nav item, the routes and every /conversations or /messages call stay off unless
 * NEXT_PUBLIC_MESSAGES_ENABLED is exactly "true". Default: off. The mock adapter
 * (NEXT_PUBLIC_MESSAGES_MOCK) is a separate switch and does not enable the feature by itself.
 */

/** Read at call time (not module load) so tests and the nav filter always see the current value. */
export function isMessagesEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MESSAGES_ENABLED === "true";
}
