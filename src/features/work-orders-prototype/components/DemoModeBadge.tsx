/**
 * @file DemoModeBadge.tsx
 * @description Prominent, interactive DEMO MODE badge informing the user that
 * this is an isolated prototype running with client-side mock data.
 * Includes a 'Reset Demo Data' button for easy testing.
 */
"use client";

import React, { useState } from "react";
import { Sparkles, RotateCcw, ShieldCheck, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrototypeStore } from "../store/prototypeStore";

export function DemoModeBadge() {
  const { resetToDefaultData } = usePrototypeStore();
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleReset = () => {
    resetToDefaultData();
    setResetSuccess(true);
    setTimeout(() => setResetSuccess(false), 2000);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200">
      <div className="flex items-center gap-2.5">
        <span className="flex h-6 items-center px-2 rounded-full text-xs font-bold tracking-wide uppercase bg-amber-500 text-amber-950 shadow-xs">
          <Sparkles className="w-3.5 h-3.5 mr-1" />
          Demo Mode
        </span>
        <div className="text-xs sm:text-sm">
          <span className="font-semibold">Manufacturing CRUD Prototype</span> —{" "}
          <span className="opacity-90">
            Isolated local mock data. Existing live backend & Work Orders are protected and untouched.
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          variant="outline"
          size="sm"
          onClick={handleReset}
          className="h-7 text-xs border-amber-500/40 hover:bg-amber-500/20 text-amber-900 dark:text-amber-100 cursor-pointer"
        >
          {resetSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 mr-1 text-success" />
              Reset Completed
            </>
          ) : (
            <>
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Reset Demo Data
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

