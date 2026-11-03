/** CONTRACT v1 bridge. Replace with generated hooks after backend deploy + client regen.
 * All traffic uses the generated client's shared mutator and single-flight refresh.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { customInstance, unwrapData } from "@/lib/api/client";
import { isPermissionOverridesEnabled } from "../flag";

export type OverrideEffect = "allow" | "deny";
export interface OverrideInput { permissionKey: string; effect: OverrideEffect; reason?: string }
export interface UserOverride extends Omit<OverrideInput, "reason"> {
  reason: string | null;
  updatedAt: string;
  updatedBy: { id: string; name: string } | null;
}
export interface UserOverrides { userId: string; overrides: UserOverride[] }
export interface EffectivePermission {
  key: string;
  granted: boolean;
  source: "role" | "override_allow" | "override_deny" | "none";
}
export interface EffectivePermissions {
  userId: string; siteId: string; roleId: string | null; roleName: string | null;
  permissions: EffectivePermission[];
}
const path = (userId: string) => `/api/v1/users/${encodeURIComponent(userId)}`;
export const overrideKeys = {
  user: (id: string) => ["permission-overrides", id] as const,
  effective: (id: string) => ["effective-permissions", id] as const,
};
export async function getUserOverrides(userId: string, signal?: AbortSignal): Promise<UserOverrides> {
  return unwrapData<UserOverrides>(await customInstance({ url: `${path(userId)}/permission-overrides`, signal }));
}
export async function getEffectivePermissions(userId: string, siteId: string, signal?: AbortSignal): Promise<EffectivePermissions> {
  return unwrapData<EffectivePermissions>(await customInstance({ url: `${path(userId)}/effective-permissions`, params: { siteId }, signal }));
}
export async function saveUserOverrides(userId: string, overrides: OverrideInput[]): Promise<UserOverrides> {
  return unwrapData<UserOverrides>(await customInstance({ url: `${path(userId)}/permission-overrides`, method: "PUT", data: { overrides } }));
}
export function useUserOverrides(userId: string, enabled = true) {
  return useQuery({ queryKey: overrideKeys.user(userId), queryFn: ({ signal }) => getUserOverrides(userId, signal), enabled: isPermissionOverridesEnabled() && enabled && Boolean(userId) });
}
export function useEffectivePermissions(userId: string, siteId: string, enabled = true) {
  return useQuery({ queryKey: [...overrideKeys.effective(userId), siteId], queryFn: ({ signal }) => getEffectivePermissions(userId, siteId, signal), enabled: isPermissionOverridesEnabled() && enabled && Boolean(userId && siteId) });
}
export function useSaveUserOverrides(userId: string) {
  const client = useQueryClient();
  return useMutation({
    // The editor owns translated feedback, including network failures.
    meta: { handledStatuses: "all" },
    mutationFn: (overrides: OverrideInput[]) => {
      if (!isPermissionOverridesEnabled()) throw new Error("Permission overrides are disabled");
      return saveUserOverrides(userId, overrides);
    },
    onSuccess: async (data) => {
      client.setQueryData(overrideKeys.user(userId), data);
      // A successful write stays successful even if a subsequent refetch fails.
      await Promise.allSettled([
        client.invalidateQueries({ queryKey: overrideKeys.user(userId) }),
        client.invalidateQueries({ queryKey: overrideKeys.effective(userId) }),
        client.invalidateQueries({ queryKey: ["/api/v1/users"] }),
        client.invalidateQueries({ queryKey: [`/api/v1/users/${userId}`] }),
        client.invalidateQueries({ queryKey: ["permission-history"] }),
      ]);
    },
  });
}
