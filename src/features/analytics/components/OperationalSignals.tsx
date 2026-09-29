/**
 * @file OperationalSignals.tsx
 * @description Layer B: Operational signals panel for items needing immediate attention.
 * Generates deterministic, fact-based signals based strictly on live analytics data.
 * Zero fabricated risk; every signal directly links to verifiable records.
 * Per design.md: calm semantic alerts, hairline borders, no unnecessary motion.
 */
import React from "react";
import Link from "next/link";
import { AlertTriangle, PauseCircle, TrendingUp, CheckCircle, ExternalLink } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { OperationalSignal } from "../types";

interface OperationalSignalsProps {
  signals: OperationalSignal[];
}

export function OperationalSignals({ signals }: OperationalSignalsProps) {
  if (signals.length === 0) {
    return (
      <Card className="border border-border/80 bg-card rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-success/10 text-success flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-foreground">
              All Operational Signals Nominal
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Backlog, asset readiness, and spending trends are within standard baseline parameters.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border border-border/80 bg-card rounded-lg overflow-hidden">
      <CardHeader className="py-3 px-4 border-b border-border/60 bg-muted/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-warning" aria-hidden="true" />
            <CardTitle className="text-xs font-semibold text-foreground">
              Operational signals
            </CardTitle>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium">
              {signals.length}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">
            Fact-based signals requiring supervisor awareness
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-0 divide-y divide-border/60">
        {signals.map((signal) => {
          const isWarning = signal.level === "warning";
          const Icon =
            signal.id === "on-hold"
              ? PauseCircle
              : signal.id === "spend-spike"
              ? TrendingUp
              : AlertTriangle;

          return (
            <div
              key={signal.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    isWarning
                      ? "bg-warning/10 text-warning"
                      : "bg-info/10 text-info"
                  }`}
                  aria-hidden="true"
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-foreground">
                    {signal.headline}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    {signal.detail}
                  </p>
                </div>
              </div>

              {signal.ctaHref && signal.ctaLabel && (
                <div className="shrink-0 self-start sm:self-center">
                  <Link
                    href={signal.ctaHref}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-border bg-background hover:bg-muted text-foreground transition-colors"
                  >
                    <span>{signal.ctaLabel}</span>
                    <ExternalLink className="w-3 h-3 text-muted-foreground" />
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
