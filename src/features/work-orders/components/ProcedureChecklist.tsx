"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertCircle, XCircle, Flag, CheckSquare, Minus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { InspectionResult } from "@/lib/api/generated/model";
import { InspectionResult as InspectionResultEnum } from "@/lib/api/generated/model";

export interface ProcedureItem {
  id: string;
  name?: string;
  order?: number;
  isChecked?: boolean;
  isRequired?: boolean;
  inspectionResult?: string | null;
  notes?: string | null;
}

interface ProcedureChecklistProps {
  items: ProcedureItem[];
  readOnly?: boolean;
  isPending?: boolean;
  onToggle: (itemId: string, checked: boolean) => void;
  onSetResult: (itemId: string, result: InspectionResult) => void;
  onSetNotes: (itemId: string, notes: string) => void;
}

const RESULT_CONFIG: Record<
  InspectionResult,
  { label: string; icon: React.ComponentType<{ className?: string }>; style: string; activeStyle: string }
> = {
  pass: {
    label: "Pass",
    icon: CheckCircle2,
    style: "border-border text-muted-foreground hover:border-success/50 hover:text-success",
    activeStyle: "border-success/30 bg-success/10 text-success font-semibold",
  },
  flag: {
    label: "Flag",
    icon: Flag,
    style: "border-border text-muted-foreground hover:border-warning/50 hover:text-warning",
    activeStyle: "border-warning/30 bg-warning/10 text-warning font-semibold",
  },
  fail: {
    label: "Fail",
    icon: XCircle,
    style: "border-border text-muted-foreground hover:border-danger/50 hover:text-danger",
    activeStyle: "border-danger/30 bg-danger/10 text-danger font-semibold",
  },
};

function InspectionButtons({
  current,
  disabled,
  onSelect,
}: {
  current?: string | null;
  disabled?: boolean;
  onSelect: (r: InspectionResult) => void;
}) {
  return (
    <div className="flex gap-1">
      {(["pass", "flag", "fail"] as InspectionResult[]).map((r) => {
        const cfg = RESULT_CONFIG[r];
        const Icon = cfg.icon;
        const active = current === r;
        return (
          <button
            key={r}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(r)}
            aria-pressed={active}
            aria-label={cfg.label}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
              active ? cfg.activeStyle : cfg.style
            )}
          >
            <Icon className="h-3 w-3" />
            {cfg.label}
          </button>
        );
      })}
    </div>
  );
}

export function ProcedureChecklist({
  items,
  readOnly = false,
  isPending = false,
  onToggle,
  onSetResult,
  onSetNotes,
}: ProcedureChecklistProps) {
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const sorted = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const checkedCount = sorted.filter((i) => i.isChecked).length;

  function toggleNotesPanel(id: string) {
    setExpandedNotes((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  if (items.length === 0) {
    return (
      <div className="py-6 text-center">
        <Minus className="h-6 w-6 text-muted-foreground/40 mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">No procedure items</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {/* Progress summary */}
      <div className="flex items-center justify-between pb-2">
        <span className="text-xs text-muted-foreground">
          {checkedCount} of {sorted.length} complete
        </span>
        {sorted.some((i) => i.isRequired && !i.isChecked) && (
          <span className="inline-flex items-center gap-1 text-xs text-warning">
            <AlertCircle className="h-3 w-3" />
            Required items pending
          </span>
        )}
      </div>

      {sorted.map((item) => {
        const notesOpen = expandedNotes.has(item.id);
        const draft = notesDraft[item.id] ?? item.notes ?? "";
        return (
          <div
            key={item.id}
            className={cn(
              "rounded-lg border bg-card p-3 space-y-2 transition-colors",
              item.isChecked && "border-success/20 bg-success/5"
            )}
          >
            {/* Row: checkbox + name + required badge */}
            <div className="flex items-start gap-3 min-h-[36px]">
              <Checkbox
                id={`proc-${item.id}`}
                checked={!!item.isChecked}
                disabled={readOnly || isPending}
                onCheckedChange={(v) => onToggle(item.id, !!v)}
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-label={item.name}
              />
              <div className="flex-1 min-w-0 space-y-1">
                <label
                  htmlFor={`proc-${item.id}`}
                  className={cn(
                    "text-sm leading-snug cursor-pointer select-none",
                    item.isChecked && "line-through text-muted-foreground"
                  )}
                >
                  {item.name ?? "Unnamed item"}
                </label>
                {item.isRequired && (
                  <Badge variant="outline" className="text-[10px] h-4 py-0 px-1.5 border-warning/40 text-warning">
                    Required
                  </Badge>
                )}
              </div>
              {item.isChecked && (
                <CheckSquare className="h-4 w-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
              )}
            </div>

            {/* Inspection result buttons */}
            <div className="flex items-center gap-2 flex-wrap pl-8">
              <span className="text-[11px] text-muted-foreground">Inspect:</span>
              <InspectionButtons
                current={item.inspectionResult}
                disabled={readOnly || isPending}
                onSelect={(r) => onSetResult(item.id, r)}
              />
              <button
                type="button"
                className="text-[11px] text-muted-foreground hover:text-foreground underline-offset-2 hover:underline transition-colors"
                onClick={() => toggleNotesPanel(item.id)}
              >
                {notesOpen ? "Hide notes" : item.notes ? "View notes" : "Add notes"}
              </button>
            </div>

            {/* Notes panel (expandable) */}
            {notesOpen && (
              <div className="pl-8 space-y-1.5">
                <Textarea
                  value={draft}
                  onChange={(e) => setNotesDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  disabled={readOnly || isPending}
                  rows={2}
                  placeholder="Technician notes…"
                  className="text-sm resize-none"
                />
                {!readOnly && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending || draft === (item.notes ?? "")}
                    onClick={() => {
                      onSetNotes(item.id, draft);
                    }}
                    className="h-7 text-xs"
                  >
                    Save notes
                  </Button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default ProcedureChecklist;
