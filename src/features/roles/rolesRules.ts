/**
 * @file rolesRules.ts
 * @description Pure helpers for the roles list. The API answers `GET /roles` with `{ data: Role[], request_id }`
 * (see unwrap.ts); the fetch wrapper returns that body as-is, so there is NO `status` field to test. Roles are
 * read through the shared `unwrapArray` so both system and custom roles come through.
 */
import { unwrapArray } from "@/lib/api/unwrap";
import type { RoleResponseDto } from "@/lib/api/generated/model";

export function extractRoles(raw: unknown): RoleResponseDto[] {
  return unwrapArray<RoleResponseDto>(raw);
}

export function splitRoles(roles: readonly RoleResponseDto[]): {
  systemRoles: RoleResponseDto[];
  customRoles: RoleResponseDto[];
} {
  return {
    systemRoles: roles.filter((r) => r.isSystemRole),
    customRoles: roles.filter((r) => !r.isSystemRole),
  };
}
