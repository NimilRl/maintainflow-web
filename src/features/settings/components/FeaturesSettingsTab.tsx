/**
 * @file FeaturesSettingsTab.tsx
 * @description Organization feature module switches and entity label customization entry.
 * Allows enabling/disabling modular subsystems (PO, Meters, Portals, Templates, etc.).
 */
"use client";

import React, { useState } from "react";
import {
  Boxes,
  FileCheck2,
  Gauge,
  Layers,
  Lock,
  MailQuestion,
  Network,
  Package,
  ShoppingCart,
  Sliders,
  Tag,
  Users2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFeatureFlagsStore, type FeatureFlags } from "@/stores/featureFlagsStore";
import { CustomizeLabelsDialog } from "./CustomizeLabelsDialog";

interface FeatureCardConfig {
  key: keyof FeatureFlags | "core_wo" | "core_assets" | "core_locations";
  icon: React.ElementType;
  name: string;
  description: string;
  isModular: boolean;
  isEnterprise?: boolean;
}

const FEATURE_CONFIGS: FeatureCardConfig[] = [
  {
    key: "core_wo",
    icon: Wrench,
    name: "Work Orders",
    description: "Core work management, priority queues, procedure checklists, and status transitions.",
    isModular: false,
  },
  {
    key: "requestPortals",
    icon: MailQuestion,
    name: "Request Portals",
    description: "Public and authenticated intake forms for work order ticket submissions.",
    isModular: true,
  },
  {
    key: "partsInventory",
    icon: Package,
    name: "Parts & Inventory",
    description: "Spare parts catalog, stock levels, reorder minimums, and parts kitting on jobs.",
    isModular: true,
  },
  {
    key: "purchaseOrders",
    icon: ShoppingCart,
    name: "Purchase Orders",
    description: "Procurement workflows, vendor approvals, PO numbering sequences, and parts receiving.",
    isModular: true,
  },
  {
    key: "meters",
    icon: Gauge,
    name: "Meters & IoT Readings",
    description: "Condition-based thresholds, gauge readings, and meter-triggered maintenance plans.",
    isModular: true,
  },
  {
    key: "vendors",
    icon: Users2,
    name: "Vendors & Contractors",
    description: "External contractor directories, rate cards, and third-party assignment links.",
    isModular: true,
  },
  {
    key: "workOrderTemplates",
    icon: Layers,
    name: "Standard Work Templates",
    description: "Pre-configured work order blueprints with reusable procedure task lists.",
    isModular: true,
  },
  {
    key: "automations",
    icon: Network,
    name: "Workflow Automations",
    description: "Event-triggered rules to auto-escalate, reassign, or notify when thresholds are met.",
    isModular: true,
  },
  {
    key: "workstationMode",
    icon: Boxes,
    name: "Workstation Mode",
    description: "Multi-technician shared terminal interface with quick PIN-switching.",
    isModular: true,
    isEnterprise: true,
  },
];

export function FeaturesSettingsTab() {
  const { flags, toggleFlag } = useFeatureFlagsStore();
  const [labelsModalOpen, setLabelsModalOpen] = useState(false);

  const handleToggle = (key: keyof FeatureFlags, name: string) => {
    toggleFlag(key);
    const nextState = !flags[key];
    if (nextState) {
      toast.success(`${name} enabled for organization`);
    } else {
      toast.info(`${name} disabled`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Label Customization */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">Feature Modules &amp; Subsystems</h3>
            <Badge variant="outline" className="text-[10px] font-semibold tracking-wide border-primary/40 text-primary bg-primary/5">
              ORGANIZATION GATING
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1 max-w-xl">
            Toggle functional modules on or off across your organization. Modules turned off will be hidden from navigation and menus.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setLabelsModalOpen(true)}
          className="h-9 gap-1.5 rounded-full px-4 text-xs shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Tag className="w-3.5 h-3.5 text-primary" />
          Customize Feature Labels
        </Button>
      </div>

      {/* Feature Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FEATURE_CONFIGS.map((feature) => {
          const Icon = feature.icon;
          const isModular = feature.isModular;
          const isEnabled = isModular && feature.key !== "core_wo" && feature.key !== "core_assets" && feature.key !== "core_locations"
            ? flags[feature.key as keyof FeatureFlags]
            : true;

          return (
            <div
              key={feature.key}
              className={`rounded-2xl border bg-card p-5 shadow-xs transition-colors flex flex-col justify-between gap-4 ${
                isEnabled ? "border-border" : "border-border/50 opacity-75"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex items-center justify-center w-10 h-10 rounded-xl shrink-0 border ${
                      isEnabled
                        ? "bg-primary/10 text-primary border-primary/20"
                        : "bg-muted text-muted-foreground border-border"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-semibold text-foreground">{feature.name}</h4>
                      {feature.isEnterprise && (
                        <Badge variant="secondary" className="text-[10px] gap-1 h-4 font-semibold text-amber-600 dark:text-amber-400">
                          <Lock className="w-2.5 h-2.5" />
                          ENTERPRISE
                        </Badge>
                      )}
                      {!isModular && (
                        <Badge variant="outline" className="text-[10px] h-4">
                          Core
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom Actions Row */}
              <div className="flex items-center justify-between pt-3 border-t border-border/50">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {isModular ? (isEnabled ? "Status: Active" : "Status: Disabled") : "Always Active"}
                </span>

                {isModular ? (
                  <Button
                    type="button"
                    variant={isEnabled ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleToggle(feature.key as keyof FeatureFlags, feature.name)}
                    className="h-8 text-xs rounded-full px-3.5 cursor-pointer font-medium"
                  >
                    {isEnabled ? "Enabled" : "Disabled"}
                  </Button>
                ) : (
                  <Badge variant="outline" className="text-[10px] text-muted-foreground">
                    Required
                  </Badge>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Entity Labels Customization Dialog */}
      <CustomizeLabelsDialog
        open={labelsModalOpen}
        onOpenChange={setLabelsModalOpen}
      />
    </div>
  );
}

export default FeaturesSettingsTab;
