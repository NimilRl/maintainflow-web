/** Review full-replace changes in plain language before submitting the single atomic PUT. */
"use client";
import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { OverrideDiff } from "../permissionsOverridesRules";
import { usePermissionLabel } from "../hooks/usePermissionLabel";

export function OverridesReviewDialog({ open, onOpenChange, diff, userName, onConfirm, pending, error }: {
  open: boolean; onOpenChange: (value: boolean) => void; diff: OverrideDiff; userName: string;
  onConfirm: () => void; pending: boolean; error: string | null;
}) {
  const t = useTranslations("permissionAccess");
  const { permissionLabel } = usePermissionLabel();
  return <Dialog open={open} onOpenChange={(value) => { if (!pending) onOpenChange(value); }}>
    <DialogContent showCloseButton={false} className="max-h-[85dvh] sm:max-w-lg">
      <DialogHeader><DialogTitle>{t("review")}</DialogTitle><DialogDescription>{t("reviewFor", { name: userName })}</DialogDescription></DialogHeader>
      <div className="scroll-thin flex max-h-[45dvh] flex-col gap-3 overflow-y-auto">
        {diff.added.length > 0 && <section><h3 className="font-semibold">{t("added")}</h3><ul>{diff.added.map((item) => <li key={item.permissionKey}>{t("addChange", { permission: permissionLabel(item.permissionKey), effect: t(item.effect) })}{item.reason && <p className="break-words text-muted-foreground">{item.reason}</p>}</li>)}</ul></section>}
        {diff.changed.length > 0 && <section><h3 className="font-semibold">{t("changed")}</h3><ul>{diff.changed.map(({ before, after }) => <li key={after.permissionKey}>{t("changeChange", { permission: permissionLabel(after.permissionKey), before: t(before.effect), after: t(after.effect) })}<p className="break-words text-muted-foreground">{t("reasonChange", { before: before.reason || t("noReason"), after: after.reason || t("noReason") })}</p></li>)}</ul></section>}
        {diff.removed.length > 0 && <section><h3 className="font-semibold">{t("removed")}</h3><ul>{diff.removed.map((item) => <li key={item.permissionKey}>{t("removeChange", { permission: permissionLabel(item.permissionKey) })}</li>)}</ul></section>}
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <DialogFooter><Button className="min-h-11" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>{t("back")}</Button><Button className="min-h-11" disabled={pending} onClick={onConfirm}>{t(pending ? "saving" : "save")}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
