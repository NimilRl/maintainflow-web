/** Accessible three-state override control with saved effective access and optional reason. */
"use client";
import { useTranslations } from "next-intl";
import { Ban, Check, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from "@/components/ui/select";
import type { EffectivePermission } from "../api/overridesApi";
import type { OverrideDraft, OverrideState } from "../permissionsOverridesRules";
import { usePermissionLabel } from "../hooks/usePermissionLabel";

export function OverridePermissionRow({ permission, draft, onChange, disabled }: {
  permission: EffectivePermission; draft: OverrideDraft; onChange: (value: OverrideDraft) => void; disabled: boolean;
}) {
  const t = useTranslations("permissionAccess");
  const { permissionLabel } = usePermissionLabel();
  const label = permissionLabel(permission.key);
  const source = permission.source === "override_allow" ? "allowed" : permission.source === "override_deny" ? "blocked" : permission.source === "role" ? "fromRole" : "noGrant";
  const Icon = permission.source === "override_allow" ? Check : permission.source === "override_deny" ? Ban : Shield;
  return <div className="flex min-w-0 flex-col gap-3 border-b border-border py-4 last:border-0">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-medium break-words">{label}</span>
      <Badge variant="outline" className={permission.source === "override_allow" ? "text-success" : permission.source === "override_deny" ? "text-destructive" : "text-muted-foreground"}>
        <Icon aria-hidden="true" />{t(source)} · {t(permission.granted ? "granted" : "notGranted")}
      </Badge>
    </div>
    <Select value={draft.effect} disabled={disabled} onValueChange={(value) => { if (value) onChange({ ...draft, effect: value as OverrideState }); }}>
      <SelectTrigger aria-label={t("stateFor", { permission: label })} className="min-h-11 w-full">
        <SelectValue>{(value) => t(value as OverrideState)}</SelectValue>
      </SelectTrigger>
      <SelectContent><SelectGroup>{(["inherit", "allow", "deny"] as const).map((state) => <SelectItem key={state} value={state} className="min-h-11">{t(state)}</SelectItem>)}</SelectGroup></SelectContent>
    </Select>
    {draft.effect !== "inherit" && <label className="flex flex-col gap-1 text-muted-foreground">
      {t("reasonFor", { permission: label })}
      <Input className="min-h-11" maxLength={200} value={draft.reason ?? ""} disabled={disabled} onChange={(event) => onChange({ ...draft, reason: event.target.value })} />
      <span className="text-xs">{t("reasonLimit", { count: (draft.reason ?? "").length })}</span>
    </label>}
  </div>;
}
