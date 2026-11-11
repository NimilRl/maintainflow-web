"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  title?: string;
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class WidgetErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Dashboard widget render failed:", error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 flex flex-col items-center justify-center text-center space-y-2 min-h-[160px]">
          <AlertCircle className="h-6 w-6 text-destructive" />
          <h4 className="text-xs font-semibold text-foreground">
            {this.props.title || "Widget unavailable"}
          </h4>
          <p className="text-[11px] text-muted-foreground max-w-xs">
            {this.state.error?.message || "An error occurred while loading this metric."}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={this.handleRetry}
            className="h-8 text-xs gap-1.5 min-h-[36px]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry Widget
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

