/**
 * @file EquipmentSection.tsx
 * @description Section B: Complete industrial asset details, location hierarchy,
 * criticality level, operating status, and OEM engineering specs.
 */
import React from "react";
import { AlertOctagon, Cog } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PrototypeWorkOrder } from "../../types";
import { MOCK_ASSETS } from "../../mock-data";

export interface EquipmentSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function EquipmentSection({ workOrder }: EquipmentSectionProps) {
  const asset =
    MOCK_ASSETS.find((a) => a.id === workOrder.assetId) ||
    MOCK_ASSETS.find((a) => a.name === workOrder.assetName) ||
    MOCK_ASSETS[0];

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <CardTitle className="text-sm font-semibold flex items-center justify-between text-foreground">
          <div className="flex items-center gap-2">
            <Cog className="w-4 h-4 text-primary" />
            <span>Section B: Equipment & Machinery Profile</span>
          </div>
          <Badge
            variant="outline"
            className="text-[11px] font-mono uppercase border-primary/30 text-primary bg-primary/10"
          >
            {workOrder.assetNumber}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="p-4 space-y-3.5">
        {/* Core Asset Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="space-y-0.5">
            <span className="text-muted-foreground block text-[11px]">Asset Name</span>
            <span className="font-semibold text-foreground text-sm">{workOrder.assetName}</span>
          </div>

          <div className="space-y-0.5">
            <span className="text-muted-foreground block text-[11px]">Manufacturer</span>
            <span className="font-medium text-foreground">{asset.manufacturer}</span>
          </div>

          <div className="space-y-0.5">
            <span className="text-muted-foreground block text-[11px]">Model Number</span>
            <span className="font-mono text-foreground">{asset.model}</span>
          </div>

          <div className="space-y-0.5">
            <span className="text-muted-foreground block text-[11px]">Serial Number</span>
            <span className="font-mono text-foreground">{asset.serialNumber}</span>
          </div>
        </div>

        {/* Location & Criticality */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-muted/40 border border-border text-xs">
          <div>
            <span className="text-muted-foreground block text-[11px]">Facility Location</span>
            <strong className="text-foreground">{workOrder.location}</strong>
          </div>

          <div>
            <span className="text-muted-foreground block text-[11px]">Production Line</span>
            <strong className="text-foreground">{workOrder.productionLine}</strong>
          </div>

          <div>
            <span className="text-muted-foreground block text-[11px]">Asset Criticality</span>
            <span className="inline-flex items-center gap-1 font-bold text-danger text-xs uppercase">
              <AlertOctagon className="w-3.5 h-3.5" />
              {workOrder.assetCriticality} Priority Asset
            </span>
          </div>
        </div>

        {/* Technical OEM Specifications */}
        {asset.specifications && Object.keys(asset.specifications).length > 0 && (
          <div className="space-y-1.5 pt-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              OEM Engineering Specifications
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Object.entries(asset.specifications).map(([key, val]) => (
                <div
                  key={key}
                  className="p-2 rounded border border-border/80 bg-card text-xs"
                >
                  <span className="text-[10px] text-muted-foreground block uppercase font-medium">
                    {key}
                  </span>
                  <span className="font-mono font-medium text-foreground">{val}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
