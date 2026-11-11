"use client";

import React, { useState } from "react";
import {
  Zap,
  Plus,
  Play,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Sliders,
  Filter,
  Check,
  AlertTriangle,
  RotateCcw,
  Layers,
  Settings2,
  ChevronRight,
  ShieldCheck,
  Activity,
  Package,
} from "lucide-react";
import { PageShell, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface AutomationRule {
  id: string;
  name: string;
  category: "meter" | "request" | "inventory" | "downtime" | "procurement";
  enabled: boolean;
  trigger: {
    title: string;
    description: string;
    icon: string;
  };
  condition: {
    description: string;
  };
  action: {
    title: string;
    description: string;
  };
  lastTriggered: string;
  executionCount: number;
}

const INITIAL_RULES: AutomationRule[] = [
  {
    id: "auto-1",
    name: "Meter Threshold Run-Hours → Generate PM Work Order",
    category: "meter",
    enabled: true,
    trigger: {
      title: "Meter Reading Recorded",
      description: "When Chiller 1 Operating Hours ≥ 1,000 hrs",
      icon: "gauge",
    },
    condition: {
      description: "No open work orders currently exist for Asset 'Carrier Chiller #1'",
    },
    action: {
      title: "Generate Preventive Work Order",
      description: "Create 'Quarterly 1,000-Hour Bearing Lubrication & Alignment' with High priority assigned to Mechanical Team",
    },
    lastTriggered: "Today at 08:30 AM",
    executionCount: 24,
  },
  {
    id: "auto-2",
    name: "Emergency High-Priority Request → Instant Supervisor Alert",
    category: "request",
    enabled: true,
    trigger: {
      title: "Work Request Submitted",
      description: "When any user submits a new maintenance request",
      icon: "inbox",
    },
    condition: {
      description: "Request Priority is 'High' or 'Emergency'",
    },
    action: {
      title: "Broadcast Urgent Alert",
      description: "Send push notification & Slack/SMS webhook to On-Call Maintenance Supervisor",
    },
    lastTriggered: "Yesterday at 04:15 PM",
    executionCount: 89,
  },
  {
    id: "auto-3",
    name: "Work Order Completed → Automatic Parts Inventory Depletion",
    category: "inventory",
    enabled: true,
    trigger: {
      title: "Work Order Closed",
      description: "When Work Order status transitions to 'Complete'",
      icon: "check-circle",
    },
    condition: {
      description: "Work Order contains one or more consumed spare parts records",
    },
    action: {
      title: "Decrement Warehouse Stock",
      description: "Deduct consumed quantities from inventory location and log audit transaction",
    },
    lastTriggered: "2 days ago",
    executionCount: 312,
  },
  {
    id: "auto-4",
    name: "Critical Asset Marked Offline → Start Downtime Incident",
    category: "downtime",
    enabled: true,
    trigger: {
      title: "Asset Status Change",
      description: "When equipment status changes from 'Online' to 'Offline'",
      icon: "activity",
    },
    condition: {
      description: "Asset Criticality is 'High' or 'Safety Critical'",
    },
    action: {
      title: "Start Downtime Clock & Create Emergency WO",
      description: "Record downtime start timestamp, calculate MTTR impact, and open breakdown ticket",
    },
    lastTriggered: "Nov 2, 2026",
    executionCount: 14,
  },
  {
    id: "auto-5",
    name: "Purchase Order Received → Inventory Restock & Notice",
    category: "procurement",
    enabled: true,
    trigger: {
      title: "PO Receiving Confirmed",
      description: "When Purchase Order items are received into inventory location",
      icon: "package",
    },
    condition: {
      description: "All line item quantities match packing slip validation",
    },
    action: {
      title: "Increment Stock & Notify Buyer",
      description: "Increase quantity-on-hand and email receiving confirmation to Purchasing Manager",
    },
    lastTriggered: "Oct 28, 2026",
    executionCount: 56,
  },
];

export default function AutomationsPage() {
  const [rules, setRules] = useState<AutomationRule[]>(INITIAL_RULES);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState("");
  const [newRuleTrigger, setNewRuleTrigger] = useState("meter");

  const filteredRules = rules.filter((rule) => {
    if (selectedCategory === "all") return true;
    return rule.category === selectedCategory;
  });

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updated = !r.enabled;
          toast.success(
            updated ? `Automation "${r.name}" enabled.` : `Automation "${r.name}" paused.`
          );
          return { ...r, enabled: updated };
        }
        return r;
      })
    );
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) {
      toast.error("Please enter a rule name.");
      return;
    }

    const newRule: AutomationRule = {
      id: `auto-${Date.now()}`,
      name: newRuleName.trim(),
      category: newRuleTrigger as AutomationRule["category"],
      enabled: true,
      trigger: {
        title: "Custom Event Trigger",
        description: "Configured via visual workflow builder",
        icon: "zap",
      },
      condition: {
        description: "Rule conditions matched (User configured)",
      },
      action: {
        title: "Trigger Configured Pipeline",
        description: "Execute assigned industrial workflow actions",
      },
      lastTriggered: "Never (Just created)",
      executionCount: 0,
    };

    setRules([newRule, ...rules]);
    setCreateModalOpen(false);
    setNewRuleName("");
    toast.success("Automation rule created in preview mode!");
  };

  return (
    <PageShell>
      <PageHeader
        title="Automations"
        subtitle="Industrial event-driven workflows: Trigger condition-action rules across maintenance, equipment, and supply."
        primaryAction={{
          label: "New automation",
          onClick: () => setCreateModalOpen(true),
        }}
      />

      {/* Preview Mode Banner */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-foreground">
                Industrial Automation Engine
              </h4>
              <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                PREVIEW / ROADMAP
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Event-driven automation handles condition-based PM creation, safety checklists, emergency alerts, and inventory sync without manual intervention.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="text-xs gap-1.5 shrink-0"
          onClick={() => {
            toast.info("All 5 core industrial automation recipes are currently active in preview mode.");
          }}
        >
          <Play className="w-3.5 h-3.5 text-primary" />
          Test Pipeline Trigger
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-border bg-card shadow-2xs">
          <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-primary" />
            Active Automations
          </div>
          <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            {rules.filter((r) => r.enabled).length}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            {rules.length} configured rules
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-2xs">
          <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5 text-emerald-500" />
            Executions This Month
          </div>
          <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            495
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-0.5">
            100% success rate
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-2xs">
          <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            Hours Saved
          </div>
          <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            148 hrs
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            Estimated technician time
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-2xs">
          <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
            Safety & Downtime
          </div>
          <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            0 Delays
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            Zero missed inspections
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-border text-xs">
        <button
          onClick={() => setSelectedCategory("all")}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
            selectedCategory === "all"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          All Automations ({rules.length})
        </button>
        <button
          onClick={() => setSelectedCategory("meter")}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
            selectedCategory === "meter"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          Meter Triggers
        </button>
        <button
          onClick={() => setSelectedCategory("request")}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
            selectedCategory === "request"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          Work Requests
        </button>
        <button
          onClick={() => setSelectedCategory("inventory")}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
            selectedCategory === "inventory"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          Inventory Sync
        </button>
        <button
          onClick={() => setSelectedCategory("downtime")}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
            selectedCategory === "downtime"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          Downtime Incidents
        </button>
      </div>

      {/* Automation Rule Cards */}
      <div className="space-y-4">
        {filteredRules.map((rule) => (
          <div
            key={rule.id}
            className={`rounded-xl border transition-all p-5 shadow-xs ${
              rule.enabled
                ? "bg-card border-border hover:border-primary/40"
                : "bg-muted/30 border-dashed border-border opacity-70"
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-sm font-semibold text-foreground">
                    {rule.name}
                  </h3>
                  <Badge
                    variant="outline"
                    className="text-[10px] uppercase font-mono tracking-wider py-0"
                  >
                    {rule.category}
                  </Badge>
                  {rule.enabled ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                      Paused
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-4 pt-0.5">
                  <span>Last run: <strong className="text-foreground">{rule.lastTriggered}</strong></span>
                  <span>•</span>
                  <span>Executions: <strong className="text-foreground">{rule.executionCount}</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <Switch
                  checked={rule.enabled}
                  onCheckedChange={() => toggleRule(rule.id)}
                  aria-label={`Toggle ${rule.name}`}
                />
              </div>
            </div>

            {/* Workflow Pipeline (Trigger -> Condition -> Action) */}
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Trigger */}
              <div className="p-3 rounded-lg bg-muted/40 border border-border/60 text-left">
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1 text-primary">
                    <Zap className="w-3 h-3" />
                    1. When (Trigger)
                  </span>
                </div>
                <p className="text-xs font-medium text-foreground">{rule.trigger.title}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{rule.trigger.description}</p>
              </div>

              {/* Condition */}
              <div className="p-3 rounded-lg bg-muted/40 border border-border/60 text-left">
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1 text-amber-500">
                    <Sliders className="w-3 h-3" />
                    2. If (Condition)
                  </span>
                </div>
                <p className="text-xs font-medium text-foreground">Rule Filter</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{rule.condition.description}</p>
              </div>

              {/* Action */}
              <div className="p-3 rounded-lg bg-muted/40 border border-border/60 text-left">
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1 text-emerald-500">
                    <CheckCircle2 className="w-3 h-3" />
                    3. Then (Action)
                  </span>
                </div>
                <p className="text-xs font-medium text-foreground">{rule.action.title}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{rule.action.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Automation Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New Automation Rule</DialogTitle>
            <DialogDescription>
              Configure an event trigger, conditional logic, and industrial actions.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateRule} className="space-y-4 pt-2">
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-medium text-foreground">
                Automation Name <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="e.g. Pump Vibration Alarm → Auto-Create Maintenance WO"
                value={newRuleName}
                onChange={(e) => setNewRuleName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-1.5 text-left">
              <label className="text-xs font-medium text-foreground">
                Trigger Event
              </label>
              <select
                className="w-full h-9 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground outline-none focus:border-ring"
                value={newRuleTrigger}
                onChange={(e) => setNewRuleTrigger(e.target.value)}
              >
                <option value="meter">Meter Reading Exceeds Threshold</option>
                <option value="request">Work Request Submitted (Priority High/Emergency)</option>
                <option value="downtime">Equipment Status Changed to Offline</option>
                <option value="inventory">Work Order Completed (Deduct Consumed Parts)</option>
                <option value="procurement">Purchase Order Received (Increment Stock)</option>
              </select>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/40 text-xs space-y-2 text-left">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                Pipeline Preview
              </div>
              <p className="text-muted-foreground text-[11px]">
                Upon receiving this event, the MaintainFlow workflow engine evaluates conditions and automatically creates work orders, updates equipment downtime timers, or notifies technician teams.
              </p>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" className="gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                Save Automation Rule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
