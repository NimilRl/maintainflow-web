"use client";

import React, { useState } from "react";
import { ChevronRight, Box } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AssetStatusBadge } from "./AssetStatusBadge";
import { CriticalityBadge } from "./CriticalityBadge";
import type { AssetStatus, AssetCriticality } from "../types";
import { ErrorState } from "@/components/states/ErrorState";
import { EmptyState } from "@/components/states/EmptyState";
import { useAssetHierarchy } from "../hooks/useAssets";
import { cn } from "@/lib/utils";

interface HierarchyNode {
  id?: string;
  name?: string;
  assetTag?: string;
  status?: string;
  criticality?: string;
  children?: HierarchyNode[];
}

interface NodeRowProps {
  node: HierarchyNode;
  depth: number;
}

function NodeRow({ node, depth }: NodeRowProps) {
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const [expanded, setExpanded] = useState(depth < 2);

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/50 transition-colors text-xs group",
          depth > 0 && "ml-4"
        )}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="shrink-0 h-4 w-4 flex items-center justify-center rounded hover:bg-muted transition-colors"
            aria-label={expanded ? "Collapse" : "Expand"}
          >
            <ChevronRight
              className={cn(
                "h-3 w-3 text-muted-foreground transition-transform",
                expanded && "rotate-90"
              )}
            />
          </button>
        ) : (
          <span className="shrink-0 h-4 w-4 flex items-center justify-center">
            <Box className="h-3 w-3 text-muted-foreground/40" />
          </span>
        )}

        <span className="flex-1 min-w-0">
          <span className="font-medium truncate block">{node.name ?? "Unnamed"}</span>
          <span className="text-[10px] text-muted-foreground font-mono">{node.assetTag}</span>
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {node.status && (
            <AssetStatusBadge status={node.status as AssetStatus} />
          )}
          {node.criticality && (
            <CriticalityBadge criticality={node.criticality as AssetCriticality} />
          )}
        </div>
      </div>

      {expanded && hasChildren && (
        <div>
          {(node.children as HierarchyNode[]).map((child) => (
            <NodeRow key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AssetHierarchyView() {
  const { hierarchy, isLoading, isError, error, refetch } = useAssetHierarchy();

  const nodes = Array.isArray(hierarchy) ? (hierarchy as HierarchyNode[]) : [];

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} className="h-10 w-full rounded-md" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Failed to load hierarchy"
        message={(error as unknown as Error)?.message ?? "An error occurred"}
        onRetry={() => refetch()}
      />
    );
  }

  if (nodes.length === 0) {
    return (
      <EmptyState
        icon={Box}
        title="No assets in hierarchy"
        description="Assets with parent-child relationships will appear here."
      />
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-2 space-y-0.5">
      {nodes.map((node) => (
        <NodeRow key={node.id} node={node} depth={0} />
      ))}
    </div>
  );
}

export default AssetHierarchyView;
