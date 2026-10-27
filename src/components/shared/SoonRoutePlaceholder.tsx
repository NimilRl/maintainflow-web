"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell } from "./PageShell";

export interface SoonRoutePlaceholderProps {
  icon: LucideIcon;
  title: string;
  description: string;
  roadmapQuarter?: string;
  category?: string;
}

export function SoonRoutePlaceholder({
  icon: Icon,
  title,
  description,
  roadmapQuarter = "Q2 2026",
  category = "Coming soon",
}: SoonRoutePlaceholderProps) {
  const router = useRouter();

  return (
    <PageShell className="items-center justify-center min-h-[60vh] py-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/60 border border-border/80 shadow-xs mb-6 text-primary">
        <Icon className="h-8 w-8" aria-hidden="true" />
      </div>

      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20 mb-3">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{category} &bull; Roadmap {roadmapQuarter}</span>
      </div>

      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-3">
        {title}
      </h1>

      <p className="text-sm text-muted-foreground leading-relaxed max-w-md mb-8">
        {description}
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
        <Button
          variant="default"
          size="sm"
          onClick={() => router.push("/work-orders")}
          className="gap-2 w-full sm:w-auto font-medium shadow-xs cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return to Work orders</span>
        </Button>
      </div>
    </PageShell>
  );
}

export default SoonRoutePlaceholder;
