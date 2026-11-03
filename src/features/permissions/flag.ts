/** Default-off rollout gate, read at call time like the Messages flag. */
export function isPermissionOverridesEnabled(): boolean {
  return process.env.NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED === "true";
}
