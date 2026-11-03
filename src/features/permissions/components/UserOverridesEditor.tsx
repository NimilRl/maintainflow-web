/** Loads both server views before editing; guards drafts and reviews an atomic replacement. */
"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/stores/authStore";
import { useUserOverrides, useEffectivePermissions, useSaveUserOverrides } from "../api/overridesApi";
import { buildOverridesPayload, countCustomOverrides, diffOverrides, groupOverridesByModule, mapOverrideError, type OverrideDraft } from "../permissionsOverridesRules";
import { canEditOwnRow } from "../permissionsPeopleRules";
import { OverridePermissionRow } from "./OverridePermissionRow";
import { OverridesReviewDialog } from "./OverridesReviewDialog";
import { usePermissionLabel } from "../hooks/usePermissionLabel";
import type { UserOverridesDialogProps } from "./UserOverridesDialog";

export function UserOverridesEditor({ open, onOpenChange, user, siteId, onCount }: UserOverridesDialogProps) {
  const t = useTranslations("permissionAccess");
  const { moduleLabel, permissionLabel } = usePermissionLabel();
  const currentId = useAuthStore((state) => state.userId);
  const own = currentId === user.id;
  const rowRule = canEditOwnRow(currentId, user.id, siteId, siteId, user.status, "overrides");
  const overrides = useUserOverrides(user.id);
  const effective = useEffectivePermissions(user.id, siteId);
  const save = useSaveUserOverrides(user.id);
  // null means no draft yet; background refetches never erase edits.
  const [draft, setDraft] = useState<OverrideDraft[] | null>(null);
  const [search, setSearch] = useState("");
  const [customOnly, setCustomOnly] = useState(false);
  const [review, setReview] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const server = overrides.data?.overrides ?? [];
  const current = draft ?? server;
  const diff = diffOverrides(server, current);
  const dirty = diff.hasChanges;
  useEffect(() => {
    if (overrides.data) onCount(user.id, countCustomOverrides(overrides.data.overrides));
  }, [overrides.data, onCount, user.id]);
  useEffect(() => {
    if (!dirty) return;
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  const close = () => { if (save.isPending) return; if (dirty) setDiscard(true); else onOpenChange(false); };
  const name = `${user.firstName} ${user.lastName}`.trim() || user.email;
  const loading = overrides.isLoading || effective.isLoading;
  const failed = overrides.isError || effective.isError;
  const permissions = effective.data?.permissions ?? [];
  const visible = permissions.filter((item) => (!customOnly || current.some((entry) => entry.permissionKey === item.key && entry.effect !== "inherit")) && `${item.key} ${permissionLabel(item.key)}`.toLowerCase().includes(search.toLowerCase()));
  const update = (item: OverrideDraft) => {
    setDraft([...current.filter((entry) => entry.permissionKey !== item.permissionKey), item]);
    setSaved(false); setError(null);
  };
  const confirm = async () => {
    if (!rowRule.allowed || loading || failed || !dirty) return;
    try {
      const result = await save.mutateAsync(buildOverridesPayload(current).overrides);
      setDraft(null); setSaved(true); setReview(false); setError(null);
      onCount(user.id, result.overrides.length);
    } catch (err) { setError(mapOverrideError(err, undefined, (key) => t(`errors.${key}`))); }
  };
  return <Dialog open={open} onOpenChange={(value) => { if (!value) close(); }}>
    <DialogContent showCloseButton={false} className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
      <DialogHeader><DialogTitle>{t("customAccess")}</DialogTitle><DialogDescription>{t("editingFor", { name })}</DialogDescription></DialogHeader>
      <div className="scroll-thin flex min-h-0 flex-col gap-4 overflow-y-auto">
        <p className="text-muted-foreground">{t("scope")}</p>
        {!rowRule.allowed && <p role="status">{t(own ? "ownDisabled" : "suspendedDisabled")}</p>}
        {!siteId && <p role="alert">{t("chooseFacility")}</p>}
        {saved && <p role="status" className="text-success">{t("saved")}</p>}
        {loading ? <div role="status"><span>{t("loading")}</span><Skeleton className="h-24 w-full" /></div> : failed ? <div role="alert"><p>{t("loadFailed")}</p><Button className="min-h-11" variant="outline" onClick={() => { void overrides.refetch(); void effective.refetch(); }}>{t("retry")}</Button></div> : siteId && <>
          <p className="text-muted-foreground">{t("currentFacility", { role: effective.data?.roleName ?? t("noRole") })}</p>
          <label className="flex flex-col gap-1">{t("search")}<Input className="min-h-11" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={customOnly} onChange={(event) => setCustomOnly(event.target.checked)} />{t("customOnly")}</label>
          <p>{t("customCount", { count: countCustomOverrides(current) })}</p>
          {visible.length === 0 && <p role="status">{t(permissions.length ? "noMatches" : "noPermissions")}</p>}
          {groupOverridesByModule(visible.map((item) => item.key)).map((group) => <section key={group.module}>
            <h3 className="font-semibold">{moduleLabel(group.module)} ({countCustomOverrides(current.filter((entry) => entry.permissionKey.startsWith(`${group.module}.`)))}/{permissions.filter((item) => item.key.startsWith(`${group.module}.`)).length})</h3>
            {group.permissions.map((item) => <OverridePermissionRow key={item.key} permission={permissions.find((permission) => permission.key === item.key)!} draft={current.find((entry) => entry.permissionKey === item.key) ?? { permissionKey: item.key, effect: "inherit" }} onChange={update} disabled={!rowRule.allowed || save.isPending} />)}
          </section>)}
        </>}
        {discard && <div role="alert" className="flex flex-col gap-2"><p>{t("discardPrompt")}</p><Button className="min-h-11" variant="destructive" onClick={() => onOpenChange(false)}>{t("discard")}</Button><Button className="min-h-11" variant="outline" onClick={() => setDiscard(false)}>{t("keepEditing")}</Button></div>}
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button className="min-h-11" variant="outline" disabled={save.isPending} onClick={close}>{t("close")}</Button>
        <Button className="min-h-11" disabled={!dirty || !rowRule.allowed || loading || failed || !siteId || save.isPending} onClick={() => setReview(true)}>{t("review")}</Button>
      </div>
      <OverridesReviewDialog open={review} onOpenChange={setReview} diff={diff} userName={name} onConfirm={() => void confirm()} pending={save.isPending} error={error} />
    </DialogContent>
  </Dialog>;
}
