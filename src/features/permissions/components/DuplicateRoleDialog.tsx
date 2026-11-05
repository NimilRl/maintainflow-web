/** Name prompt for duplicating a read-only system role into an editable custom role. */
"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RoleResponseDto } from "@/lib/api/generated/model";
import { ROLE_NAME_MAX_LENGTH, buildDuplicatePayload, defaultDuplicateName } from "../permissionsRules";

export function DuplicateRoleDialog({ role, onClose, onCreate }: {
  role: RoleResponseDto | null;
  onClose: () => void;
  onCreate: (payload: { name: string; permissionKeys: string[] }) => Promise<void>;
}) {
  return <Dialog open={Boolean(role)} onOpenChange={(open) => { if (!open) onClose(); }}>
    {role && <DuplicateRoleForm key={role.id} role={role} onClose={onClose} onCreate={onCreate} />}
  </Dialog>;
}

function DuplicateRoleForm({ role, onClose, onCreate }: {
  role: RoleResponseDto; onClose: () => void; onCreate: (payload: { name: string; permissionKeys: string[] }) => Promise<void>;
}) {
  const t = useTranslations("permissionAccess");
  const [name, setName] = useState(() => defaultDuplicateName(role));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload = buildDuplicatePayload(role, name);
    if (!payload) { setError(t("duplicateNameRequired")); return; }
    setPending(true); setError(null);
    try { await onCreate(payload); onClose(); }
    catch (err) { setError(err instanceof Error && err.message ? err.message : t("duplicateFailed")); }
    finally { setPending(false); }
  };
  return <DialogContent showCloseButton={false} className="sm:max-w-md">
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t("duplicateTitle", { role: role.name })}</DialogTitle>
        <DialogDescription>{t("duplicateDescription", { role: role.name })}</DialogDescription>
      </DialogHeader>
      <label className="flex flex-col gap-1 text-sm font-medium">
        {t("duplicateNameLabel")}
        <Input className="min-h-11" required autoFocus maxLength={ROLE_NAME_MAX_LENGTH} value={name} disabled={pending} onChange={(e) => setName(e.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter>
        <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={onClose}>{t("duplicateCancel")}</Button>
        <Button type="submit" className="min-h-11" disabled={pending}>{t(pending ? "duplicateCreating" : "duplicateConfirm")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>;
}
