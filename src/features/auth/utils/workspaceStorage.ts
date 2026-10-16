/**
 * @file workspaceStorage.ts
 * @description LocalStorage helper for tracking known workspaces / company slugs per email.
 * Allows multi-tenant users to disambiguate and select workspaces when encountering 409 TENANT_REQUIRED.
 */

export interface KnownWorkspace {
  slug: string;
  name: string;
}

const STORAGE_KEY_PREFIX = "maintainflow_workspaces_";
export const COMPANY_SLUG_KEY = "maintainflow_last_company_slug";

export function getKnownWorkspaces(email?: string): KnownWorkspace[] {
  if (typeof window === "undefined") return [];
  try {
    const list: KnownWorkspace[] = [];
    if (email) {
      const emailKey = `${STORAGE_KEY_PREFIX}${email.toLowerCase().trim()}`;
      const savedEmailWorkspaces = localStorage.getItem(emailKey);
      if (savedEmailWorkspaces) {
        const parsed = JSON.parse(savedEmailWorkspaces);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item.slug === "string") {
              list.push({
                slug: item.slug.trim(),
                name: item.name ? String(item.name).trim() : item.slug.trim(),
              });
            }
          }
        }
      }
    }
    // Also include last saved slug if not already in list
    const lastSlug = localStorage.getItem(COMPANY_SLUG_KEY)?.trim();
    if (lastSlug && !list.some((w) => w.slug.toLowerCase() === lastSlug.toLowerCase())) {
      list.push({ slug: lastSlug, name: lastSlug });
    }
    return list;
  } catch {
    return [];
  }
}

export function saveKnownWorkspace(email: string, workspace: KnownWorkspace): void {
  if (typeof window === "undefined" || !email || !workspace.slug) return;
  try {
    const cleanEmail = email.toLowerCase().trim();
    const cleanSlug = workspace.slug.trim();
    const cleanName = workspace.name?.trim() || cleanSlug;
    const emailKey = `${STORAGE_KEY_PREFIX}${cleanEmail}`;

    const existing = getKnownWorkspaces(cleanEmail);
    const updated = [
      { slug: cleanSlug, name: cleanName },
      ...existing.filter((w) => w.slug.toLowerCase() !== cleanSlug.toLowerCase()),
    ];

    localStorage.setItem(emailKey, JSON.stringify(updated));
    localStorage.setItem(COMPANY_SLUG_KEY, cleanSlug);
  } catch {
    // ignore quota or permissions issues
  }
}
